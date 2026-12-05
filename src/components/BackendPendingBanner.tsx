import { BACKEND_CONNECTED, BACKEND_PENDING_MESSAGE } from "@/lib/backend/connection";

/** Visible marker on every screen until the company-owned backend is connected. */
export function BackendPendingBanner() {
  if (BACKEND_CONNECTED) return null;
  return (
    <div
      role="status"
      data-testid="backend-pending-banner"
      className="sticky top-0 z-[100] w-full bg-amber-400 px-3 py-1.5 text-center text-[11px] font-semibold tracking-wide text-black"
    >
      {BACKEND_PENDING_MESSAGE} Events, RSVPs, tickets and sign-in are not live yet.
    </div>
  );
}
