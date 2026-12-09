import { beforeEach, describe, expect, it, vi } from 'vitest';

const session = vi.hoisted(() => ({ data: {} as { unlocked?: boolean; passwordVersion?: string }, update: vi.fn() }));
vi.mock('@tanstack/react-start/server', () => ({
  getRequestUrl: () => new URL('https://fancircle.example'),
  useSession: vi.fn(async () => session),
}));
import { isSiteUnlocked, passwordMatches, passwordVersion, verifySitePassword } from '@/lib/site-gate.server';

describe('shared website password', () => {
  beforeEach(() => {
    vi.stubEnv('SITE_PASSWORD', 'test-only-shared-password');
    vi.stubEnv('SESSION_SECRET', 'test-only-encryption-key-at-least-32-chars');
    session.data = {};
    session.update.mockReset();
  });
  it('keeps visitors locked before they enter the password', async () => {
    expect(await isSiteUnlocked()).toBe(false);
  });
  it('rejects incorrect passwords and never unlocks the session', async () => {
    expect(await verifySitePassword('wrong')).toEqual({ ok: false });
    expect(session.update).not.toHaveBeenCalled();
  });
  it('unlocks only after a matching server-checked password', async () => {
    expect(await verifySitePassword('test-only-shared-password')).toEqual({ ok: true });
    expect(session.update).toHaveBeenCalledWith({ unlocked: true, passwordVersion: passwordVersion() });
  });
  it('retains access through the verified encrypted session', async () => {
    session.data = { unlocked: true, passwordVersion: passwordVersion() };
    expect(await isSiteUnlocked()).toBe(true);
  });
  it('locks old sessions when the shared password changes', async () => {
    session.data = { unlocked: true, passwordVersion: passwordVersion() };
    vi.stubEnv('SITE_PASSWORD', 'new-test-only-password');
    expect(await isSiteUnlocked()).toBe(false);
  });
  it('fails closed when the website password is not configured', async () => {
    vi.stubEnv('SITE_PASSWORD', '');
    expect(await isSiteUnlocked()).toBe(false);
    expect(await verifySitePassword('anything')).toEqual({ ok: false });
  });
  it('handles unequal lengths and preserves case sensitivity', () => {
    expect(passwordMatches('short', 'a-longer-password')).toBe(false);
    expect(passwordMatches('Case', 'case')).toBe(false);
  });
});