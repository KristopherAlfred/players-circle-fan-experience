import { createHash, timingSafeEqual } from 'node:crypto';
import { getRequestUrl, useSession } from '@tanstack/react-start/server';

export function passwordMatches(input: string, expected: string) {
  return timingSafeEqual(createHash('sha256').update(input).digest(), createHash('sha256').update(expected).digest());
}

export async function siteSession() {
  const password = process.env['SESSION_SECRET'];
  if (!password || password.length < 32) throw new Error('Site session is not configured');
  return useSession<{ unlocked?: boolean; passwordVersion?: string }>({
    password,
    name: 'fancircle-site-gate',
    maxAge: 60 * 60 * 24 * 7,
    cookie: { httpOnly: true, secure: getRequestUrl().protocol === 'https:', sameSite: 'lax', path: '/' },
  });
}

// Tie existing sessions to the current password so rotating it locks old sessions.
export function passwordVersion() {
  const expected = process.env['SITE_PASSWORD'];
  if (!expected) return undefined;
  return createHash('sha256').update(expected).digest('hex');
}

export async function isSiteUnlocked() {
  const version = passwordVersion();
  if (!version) return false;
  const session = await siteSession();
  return session.data.unlocked === true && typeof session.data.passwordVersion === 'string' && passwordMatches(session.data.passwordVersion, version);
}

export async function verifySitePassword(input: string) {
  const expected = process.env['SITE_PASSWORD'];
  if (!expected || !input || input.length > 512 || !passwordMatches(input, expected)) return { ok: false as const };
  const session = await siteSession();
  await session.update({ unlocked: true, passwordVersion: passwordVersion() });
  return { ok: true as const };
}