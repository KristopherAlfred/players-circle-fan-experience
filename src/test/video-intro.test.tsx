import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { VideoIntroSplash, VIDEO_START_TIMEOUT_MS, VIDEO_STALL_TIMEOUT_MS } from '@/components/fancircle/cinematic/VideoIntroSplash';
import { hasSeenVideoIntro, markVideoIntroSeen } from '@/lib/fancircle/videoIntroSession';
import { endIntroEntry, getIntroVideo, primeIntroVideo, warmIntroVideo } from '@/lib/fancircle/introVideoPlayer';

vi.mock('@/lib/fancircle/videoIntroSession', () => ({ hasSeenVideoIntro: vi.fn(), markVideoIntroSeen: vi.fn() }));
beforeEach(() => {
  vi.useFakeTimers();
  vi.mocked(hasSeenVideoIntro).mockReturnValue(false);
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.clearAllMocks(); vi.unstubAllGlobals(); vi.useRealTimers(); });
function getVideo(container: HTMLElement) {
  const video = container.querySelector('video');
  if (!video) throw new Error('Expected playable intro');
  return video;
}
describe('final FanCircle video splash', () => {
  it('plays the downloaded copy once ready, without restarting an entry already playing', async () => {
    const video = getIntroVideo('/intro.mp4');
    video.removeAttribute('src');
    primeIntroVideo('/intro.mp4');
    expect(video.getAttribute('src')).toBe('/intro.mp4');
    Object.defineProperty(video, 'readyState', { configurable: true, value: 4 });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, blob: () => Promise.resolve(new Blob(['x'], { type: 'video/mp4' })) }));
    const createObjectURL = vi.fn(() => 'blob:intro');
    Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: createObjectURL });
    vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
    warmIntroVideo('/intro.mp4');
    await act(async () => { await Promise.resolve(); await Promise.resolve(); await Promise.resolve(); });
    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(video.getAttribute('src')).toBe('/intro.mp4');
    endIntroEntry();
    Object.defineProperty(video, 'paused', { configurable: true, value: true });
    primeIntroVideo('/intro.mp4');
    expect(video.getAttribute('src')).toBe('blob:intro');
    endIntroEntry();
    delete (video as unknown as { paused?: boolean; readyState?: number }).paused;
    delete (video as unknown as { readyState?: number }).readyState;
  });
  it('connects the video to its visible phone splash before gesture playback', () => {
    const frame = document.createElement('div');
    frame.className = 'fc-device-screen';
    document.body.appendChild(frame);
    const view = render(<VideoIntroSplash enabled={false} onComplete={vi.fn()} />, { container: frame });
    const play = vi.mocked(HTMLMediaElement.prototype.play);
    play.mockImplementation(function (this: HTMLMediaElement) {
      expect(this.isConnected).toBe(true);
      expect(this.parentElement?.hidden).toBe(false);
      expect(this.parentElement?.parentElement).toBe(frame);
      return Promise.resolve();
    });
    primeIntroVideo('/intro.mp4');
    const video = getVideo(view.container);
    const host = video.parentElement;
    view.rerender(<VideoIntroSplash enabled onComplete={vi.fn()} />);
    expect(getVideo(view.container)).toBe(video);
    expect(video.parentElement).toBe(host);
    endIntroEntry();
    view.unmount();
    frame.remove();
  });
  it('resumes primed playback interrupted by a mobile navigation', async () => {
    primeIntroVideo('/intro.mp4');
    const view = render(<VideoIntroSplash onComplete={vi.fn()} />);
    const video = getVideo(view.container);
    Object.defineProperty(video, 'paused', { configurable: true, value: true });
    await act(async () => {});
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledTimes(2);
    endIntroEntry();
    delete (video as unknown as { paused?: boolean }).paused;
  });
  it('plays the original intro with sound at full volume', () => {
    const { container } = render(<VideoIntroSplash onComplete={vi.fn()} />);
    const video = getVideo(container);
    expect(video.muted).toBe(false);
    expect(video.volume).toBe(1);
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledTimes(1);
  });
  it('keeps playback moving if browser policy blocks sound', async () => {
    vi.mocked(HTMLMediaElement.prototype.play).mockRejectedValueOnce(new Error('Sound blocked'));
    const complete = vi.fn();
    const view = render(<VideoIntroSplash onComplete={complete} />);
    await act(async () => {});
    const video = getVideo(view.container);
    expect(video.muted).toBe(true);
    expect(complete).not.toHaveBeenCalled();
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledTimes(2);
  });
  it('claims the session and completes exactly once when playback ends', () => {
    const complete = vi.fn();
    const { container } = render(<VideoIntroSplash onComplete={complete} />);
    expect(markVideoIntroSeen).not.toHaveBeenCalled();
    const video = getVideo(container);
    fireEvent.playing(video);
    expect(markVideoIntroSeen).toHaveBeenCalledTimes(1);
    fireEvent.ended(video); fireEvent.error(video);
    expect(complete).toHaveBeenCalledTimes(1);
  });
  it('does not replay in an already claimed session', () => {
    vi.mocked(hasSeenVideoIntro).mockReturnValue(true);
    const complete = vi.fn();
    render(<VideoIntroSplash onComplete={complete} />);
    expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled();
    expect(complete).toHaveBeenCalledTimes(1);
  });
  it('bypasses animation for reduced motion', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const complete = vi.fn();
    render(<VideoIntroSplash onComplete={complete} />);
    expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled();
    expect(complete).toHaveBeenCalledTimes(1);
  });
  it('still plays after an Enter tap when the phone has Reduce Motion on', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    primeIntroVideo('/intro.mp4');
    const complete = vi.fn();
    const { container } = render(<VideoIntroSplash onComplete={complete} />);
    expect(container.querySelector('video')).not.toBeNull();
    expect(complete).not.toHaveBeenCalled();
    endIntroEntry();
  });
  it('exits immediately on a media load failure', () => {
    const complete = vi.fn();
    const { container } = render(<VideoIntroSplash onComplete={complete} />);
    fireEvent.error(getVideo(container));
    expect(complete).toHaveBeenCalledTimes(1);
  });
  it('waits for a tap when all autoplay is blocked, then still bounds loading', async () => {
    vi.mocked(HTMLMediaElement.prototype.play).mockRejectedValue(new Error('Autoplay blocked'));
    const complete = vi.fn();
    await act(async () => { render(<VideoIntroSplash onComplete={complete} />); });
    expect(complete).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(VIDEO_START_TIMEOUT_MS));
    expect(complete).toHaveBeenCalledTimes(1);
  });
  it('bounds loading time', () => {
    const complete = vi.fn();
    render(<VideoIntroSplash onComplete={complete} />);
    act(() => vi.advanceTimersByTime(VIDEO_START_TIMEOUT_MS - 1));
    expect(complete).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(complete).toHaveBeenCalledTimes(1);
  });
  it('exits after five seconds without playback progress', () => {
    const complete = vi.fn();
    const { container } = render(<VideoIntroSplash onComplete={complete} />);
    fireEvent.playing(getVideo(container));
    act(() => vi.advanceTimersByTime(VIDEO_STALL_TIMEOUT_MS - 1));
    expect(complete).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(complete).toHaveBeenCalledTimes(1);
  });
  it('does not let repeated Safari timeupdate events hide a stalled intro', () => {
    const complete = vi.fn();
    const { container } = render(<VideoIntroSplash onComplete={complete} />);
    const video = getVideo(container);
    fireEvent.playing(video);
    for (let second = 0; second < 5; second++) {
      fireEvent.timeUpdate(video);
      act(() => vi.advanceTimersByTime(1000));
    }
    expect(complete).toHaveBeenCalledTimes(1);
  });
  it('always releases entry within twenty seconds even with misleading progress', () => {
    const complete = vi.fn();
    const { container } = render(<VideoIntroSplash onComplete={complete} />);
    const video = getVideo(container);
    fireEvent.playing(video);
    for (let second = 1; second <= 20; second++) {
      video.currentTime = second / 10;
      fireEvent.timeUpdate(video);
      act(() => vi.advanceTimersByTime(1000));
    }
    expect(complete).toHaveBeenCalledTimes(1);
  });
});