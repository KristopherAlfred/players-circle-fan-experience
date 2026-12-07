import type { EventRsvpStatus } from "@/components/fancircle/PreviewContext";

/** A non-authenticated, session-only visual pass payload. Contains no identity or entitlement. */
export function previewPassPayload(eventId: string) {
  return `fancircle://preview-pass/v1/${encodeURIComponent(eventId)}`;
}

export function canHavePreviewPass(status: EventRsvpStatus | "none") {
  return status === "going";
}
