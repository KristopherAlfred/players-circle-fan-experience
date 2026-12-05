/**
 * Company-owned backend connection state for the Players Circle fan app.
 *
 * This app has NO database of its own (Architecture v3 §3). Until the controlled
 * company backend migration connects staging/production, every data read and write
 * resolves to an explicit "awaiting connection" result instead of demo rows.
 */
export const BACKEND_CONNECTED = false;

export const BACKEND_PENDING_MESSAGE =
  "Awaiting connection to the company-owned Players Circle backend.";

export const backendPendingError = {
  message: BACKEND_PENDING_MESSAGE,
  code: "BACKEND_PENDING",
  details: "",
  hint: "Connected only through the controlled company backend migration.",
  name: "BackendPendingError",
};
