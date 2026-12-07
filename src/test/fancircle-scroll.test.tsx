import type { ReactNode } from 'react';
import { act, cleanup, render } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { FanCircleShell } from '@/components/fancircle/FanCircleShell';

const route = vi.hoisted(() => ({ pathname: '/teams/team-atlanta-hawks', isLoading: false }));
vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => vi.fn(),
  useRouterState: ({ select }: { select: (state: unknown) => unknown }) => select({ location: { pathname: route.pathname }, isLoading: route.isLoading }),
  Link: ({ children, to }: { children: ReactNode; to: string }) => <a href={to}>{children}</a>,
}));
vi.mock('@/components/fancircle/PreviewContext', () => ({ useFanCirclePreview: () => ({ notice: '', profile: { avatar: '' } }) }));
vi.mock('@/components/fancircle/cinematic/VideoIntroSplash', () => ({ VideoIntroSplash: () => null }));
vi.mock('@/components/fancircle/LandingVideoBackground', () => ({ LandingVideoBackground: () => null }));
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it('keeps profile scroll through tab loading, but resets when opening another page', () => {
  const frames: FrameRequestCallback[] = [];
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => { frames.push(callback); return frames.length; });
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
  const flush = () => act(() => { frames.splice(0).forEach(callback => callback(0)); });
  const { container, rerender } = render(<FanCircleShell>Events</FanCircleShell>);
  flush();
  const scroller = container.querySelector('.fc-layout');
  if (!(scroller instanceof HTMLElement)) throw new Error('Phone scroll area missing');
  scroller.scrollTop = 640;
  route.isLoading = true;
  rerender(<FanCircleShell>Events</FanCircleShell>);
  route.isLoading = false;
  rerender(<FanCircleShell>Posts</FanCircleShell>);
  flush();
  expect(scroller.scrollTop).toBe(640);
  route.pathname = '/feed';
  rerender(<FanCircleShell>Feed</FanCircleShell>);
  flush();
  expect(scroller.scrollTop).toBe(0);
});