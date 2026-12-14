import type { ReactNode } from 'react';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FanCircleShell } from '@/components/fancircle/FanCircleShell';
import { hasSeenVideoIntro } from '@/lib/fancircle/videoIntroSession';

const routeState = vi.hoisted(() => ({ landing: false }));
vi.mock('@/components/fancircle/LandingVideoBackground', () => ({ LandingVideoBackground: () => null }));

vi.mock('@/lib/fancircle/videoIntroSession', () => ({ hasSeenVideoIntro: vi.fn(), markVideoIntroSeen: vi.fn() }));
vi.mock('@/components/fancircle/PreviewContext', () => ({ useFanCirclePreview: () => ({ notice: '', setNotice: vi.fn(), profile: { avatar: '' } }) }));
vi.mock('@tanstack/react-router', () => ({
  useRouterState: () => routeState.landing,
  useRouter: () => ({ preloadRoute: () => Promise.resolve() }),
  useNavigate: () => vi.fn(),
  Link: ({ children, to }: { children: ReactNode; to: string }) => <a href={to}>{children}</a>,
}));
beforeEach(() => {
  routeState.landing = false;
  vi.mocked(hasSeenVideoIntro).mockReturnValue(false);
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.clearAllMocks(); vi.unstubAllGlobals(); });
describe('FanCircle automatic opening', () => {
  it('re-arms playback after returning to the landing page and entering again', () => {
    const { container, rerender } = render(<FanCircleShell><p>Feed</p></FanCircleShell>);
    const first = container.querySelector('video');
    if (!first) throw new Error('First intro missing');
    fireEvent.ended(first);
    routeState.landing = true;
    rerender(<FanCircleShell><p>Landing</p></FanCircleShell>);
    routeState.landing = false;
    rerender(<FanCircleShell><p>Feed</p></FanCircleShell>);
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledTimes(2);
    const second = container.querySelector('video');
    if (!second) throw new Error('Repeated entry intro missing');
    fireEvent.ended(second);
    rerender(<FanCircleShell><p>Discover</p></FanCircleShell>);
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledTimes(2);
  });
  it('waits on the landing page and starts the video when Enter FanCircle opens the feed', () => {
    routeState.landing = true;
    const { container, rerender } = render(<FanCircleShell><p>Landing page</p></FanCircleShell>);
    expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled();
    expect(hasSeenVideoIntro).not.toHaveBeenCalled();
    routeState.landing = false;
    rerender(<FanCircleShell><p>Fan feed</p></FanCircleShell>);
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledTimes(1);
    const video = container.querySelector('video');
    if (!video) throw new Error('Enter FanCircle did not start the intro');
    fireEvent.ended(video);
    expect(container.querySelector('video')).toBeNull();
  });
  it('plays the supplied video on initial app entry and does not replay when page content changes', () => {
    const { container, rerender, getByText } = render(<FanCircleShell><p>Fan page</p></FanCircleShell>);
    const video = container.querySelector('video');
    if (!video) throw new Error('Opening video did not mount');
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledTimes(1);
    fireEvent.ended(video);
    expect(getByText('Fan page')).toBeTruthy();
    rerender(<FanCircleShell><p>Discover page</p></FanCircleShell>);
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledTimes(1);
    expect(container.querySelector('video')).toBeNull();
  });
  it('enters the app directly in an existing session', () => {
    vi.mocked(hasSeenVideoIntro).mockReturnValue(true);
    const { getByText } = render(<FanCircleShell><p>Fan page</p></FanCircleShell>);
    expect(getByText('Fan page')).toBeTruthy();
    expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled();
  });
});