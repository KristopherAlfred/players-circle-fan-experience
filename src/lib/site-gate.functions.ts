import { createServerFn } from '@tanstack/react-start';
import { redirect } from '@tanstack/react-router';
import { z } from 'zod';

export const getSiteGateStatus = createServerFn({ method: 'GET' }).handler(async () => {
  const { isSiteUnlocked } = await import('./site-gate.server');
  return { unlocked: await isSiteUnlocked() };
});

export const unlockSite = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ password: z.string().max(512) }))
  .handler(async ({ data }) => {
    const { verifySitePassword } = await import('./site-gate.server');
    return verifySitePassword(data.password);
  });

export const getLandingAccess = createServerFn({ method: 'GET' }).handler(async () => {
  const { isSiteUnlocked } = await import('./site-gate.server');
  if (!await isSiteUnlocked()) throw redirect({ to: '/unlock' });
  return { tagline: 'THE FANS. THE GAME. THE CONNECTION.' };
});