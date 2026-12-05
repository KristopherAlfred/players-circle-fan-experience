/**
 * Calls one of the app's background services (served from /api/public/fn/<name>).
 * Mirrors the { data, error } shape the app used before so call sites stay the same.
 */
export type ServiceError = Error & { context?: Response };

export async function invokeService<T = any>(
  name: string,
  options: { body?: unknown } = {},
): Promise<{ data: T | null; error: ServiceError | null }> {
  try {
    const res = await fetch(`/api/public/fn/${name}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(options.body ?? {}),
    });
    const copy = res.clone();
    const text = await res.text();
    let parsed: unknown = null;
    try {
      parsed = text ? JSON.parse(text) : null;
    } catch {
      parsed = text;
    }
    if (!res.ok) {
      const msg =
        (parsed && typeof parsed === "object" && ((parsed as any).message || (parsed as any).error)) ||
        `Request failed (${res.status})`;
      const err = new Error(String(msg)) as ServiceError;
      err.context = copy;
      return { data: parsed as T, error: err };
    }
    return { data: parsed as T, error: null };
  } catch (e) {
    return { data: null, error: (e instanceof Error ? e : new Error(String(e))) as ServiceError };
  }
}
