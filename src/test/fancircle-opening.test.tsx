import type { ReactNode } from 'react';
import { act, cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FanCircleShell } from '@/components/fancircle/FanCircleShell';
import { hasSeenVideoIntro } from '@/lib/fancircle/videoIntroSession';

vi.mock('@/components/fancircle/onboarding/OnboardingGlass', () => ({ default: () => null }));

vi.mock('@/lib/fancircle/videoIntroSession', () => ({ hasSeenVideoIntro: vi.fn(), markVideoIntroSeen: vi.fn() }));
const setPicks = vi.hoisted(() => vi.fn());
vi.mock('@/components/fancircle/PreviewContext', () => ({ useFanCirclePreview: () => ({ notice: '', setNotice: vi.fn(), profile: { avatar: '' }, followedTeams: [], joined: [], watchPartyCity: 'Chicago', setWatchPartyCity: vi.fn(), setPicks }) }));
vi.mock('@tanstack/react-router', () => ({
  useRouterState: () => false,
  useRouter: () => ({ preloadRoute: () => Promise.resolve() }),
  useNavigate: () => vi.fn(),
  Link: ({ children, to }: { children: ReactNode; to: string }) => <a href={to}>{children}</a>,
}));
beforeEach(() => {
  localStorage.clear(); localStorage.setItem('fancircle-interests', JSON.stringify({ sports: ['nba'], events: [], city: '', done: true })); localStorage.setItem('fancircle-setup-seen', 'yes');
  vi.mocked(hasSeenVideoIntro).mockReturnValue(false);
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.clearAllMocks(); vi.unstubAllGlobals(); });
describe('FanCircle automatic opening', () => {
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
  it('shows the setup after the logo intro on a first visit only, and saves what the fan picked', () => {
    localStorage.clear();
    const { container, getByRole, getByText, getAllByRole, queryByRole } = render(<FanCircleShell><p>Fan page</p></FanCircleShell>);
    expect(queryByRole('dialog')).toBeNull();
    fireEvent.ended(container.querySelector('video')!);
    expect(getByRole('dialog', { name: 'Set up FanCircle' })).toBeTruthy(); expect(container.querySelector('.fc-app')!.hasAttribute('inert')).toBe(true);
    fireEvent.click(getByText('Swipe up to enter')); fireEvent.click(getByText('Make it yours'));
    const next = () => getAllByRole('button').find(b => b.classList.contains('fc-ob-main'))!;
    expect((next() as HTMLButtonElement).disabled).toBe(true); fireEvent.click(getByText('NBA')); fireEvent.click(next());
    fireEvent.click(getByRole('button', { name: 'Chicago Bulls' })); fireEvent.click(getByRole('button', { name: 'Boston Celtics' })); expect(getByRole('button', { name: 'Chicago Bulls, your number one' })).toBeTruthy(); fireEvent.click(next());
    expect(next().textContent).toBe('Join 2 circles'); fireEvent.click(within(getByRole('dialog')).getByText('Chicago Hoops Collective')); expect(next().textContent).toBe('Join 3 circles'); fireEvent.click(next());
    fireEvent.click(getByText('Watch parties')); fireEvent.click(next());
    expect(getByText('Let’s go, Bulls.')).toBeTruthy(); expect(setPicks).toHaveBeenLastCalledWith(['team-chicago-bulls', 'team-boston-celtics'], ['preview-chicago-hoops']);
    vi.useFakeTimers(); fireEvent.click(getByText('Enter FanCircle')); act(() => { vi.advanceTimersByTime(700); }); vi.useRealTimers();
    expect(JSON.parse(localStorage.getItem('fancircle-interests')!)).toMatchObject({ sports: ['nba'], events: ['watch-parties'], done: true }); expect(queryByRole('dialog')).toBeNull(); expect(container.querySelector('.fc-app')!.hasAttribute('inert')).toBe(false);
  });
  it('opens on a swipe up, springs back on a small one, and lets a fan look around first', () => {
    localStorage.clear(); vi.mocked(hasSeenVideoIntro).mockReturnValue(true);
    const { getByRole, getByText, queryByText } = render(<FanCircleShell><p>Fan page</p></FanCircleShell>); const stage = getByRole('dialog'); Object.defineProperty(stage, 'clientHeight', { value: 760 });
    // jsdom has no PointerEvent, so mouse events carry the position.
    const point = (type: string, clientY: number) => { fireEvent(stage, new MouseEvent(type, { clientY, bubbles: true })); }, swipe = (to: number) => { point('pointerdown', 600); point('pointermove', to); point('pointerup', to); };
    swipe(594); expect(queryByText('Meet FanCircle.')).toBeNull(); swipe(380); expect(getByText('Meet FanCircle.')).toBeTruthy();
    vi.useFakeTimers(); fireEvent.click(getByText('Look around first')); act(() => { vi.advanceTimersByTime(700); }); vi.useRealTimers(); expect(JSON.parse(localStorage.getItem('fancircle-interests')!).done).toBe(true);
  });
  it('shows the new setup once to a fan who answered the earlier questions', () => {
    localStorage.removeItem('fancircle-setup-seen'); vi.mocked(hasSeenVideoIntro).mockReturnValue(true);
    const { getByRole, getByText, queryByRole } = render(<FanCircleShell><p>Fan page</p></FanCircleShell>);
    expect(getByRole('dialog', { name: 'Set up FanCircle' })).toBeTruthy();
    fireEvent.click(getByText('Swipe up to enter')); vi.useFakeTimers(); fireEvent.click(getByText('Look around first')); act(() => { vi.advanceTimersByTime(700); }); vi.useRealTimers();
    expect(queryByRole('dialog')).toBeNull(); expect(localStorage.getItem('fancircle-setup-seen')).toBe('yes');
  });
});
