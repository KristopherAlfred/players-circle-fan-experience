import { createMiddleware } from '@tanstack/react-start';
import { getSiteGateStatus, unlockSite } from './site-gate.functions';

export const siteGateMiddleware = createMiddleware().server(async ({ next, request, handlerType }) => {
  const path = new URL(request.url).pathname;
  const publicFunction = handlerType === 'serverFn' && (
    path === new URL(getSiteGateStatus.url, request.url).pathname || path === new URL(unlockSite.url, request.url).pathname
  );
  if ((handlerType === 'router' && path === '/unlock') || publicFunction) return next();
  const { isSiteUnlocked } = await import('./site-gate.server');
  if (!await isSiteUnlocked()) {
    return handlerType === 'serverFn'
      ? new Response('Website locked', { status: 401, headers: { 'cache-control': 'no-store' } })
      : new Response(null, { status: 302, headers: { location: '/unlock', 'cache-control': 'no-store' } });
  }
  const result = await next();
  if (result.response) result.response.headers.set('cache-control', 'private, no-store');
  return result;
});