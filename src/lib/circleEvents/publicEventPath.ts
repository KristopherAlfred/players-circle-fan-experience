/** Only published-event URL shapes may bypass the separate account page. */
export function publicEventId(path: string): string | null {
  return /^\/e\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/?$/i.exec(path)?.[1] ?? null;
}