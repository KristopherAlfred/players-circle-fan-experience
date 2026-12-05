// AWAITING COMPANY BACKEND CONNECTION: sign-in is provided by the company backend.
import { backendPendingError } from "@/lib/backend/connection";
type SignInOptions = { redirect_uri?: string; extraParams?: Record<string, string> };
export const lovable = {
  auth: {
    signInWithOAuth: async (_provider: string, _opts?: SignInOptions) => ({ error: backendPendingError, redirected: false }),
  },
};
