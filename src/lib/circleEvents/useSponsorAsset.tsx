import { createContext, useContext } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { getSponsorLogoUrl } from "./sponsorLogoUrl.functions";
import { resolveSponsor, type SponsorIdentity } from "./sponsorAssets";

/** Overrides are only for the explicit Admin review preview, never fan runtime. */
export const SponsorReviewContext = createContext<SponsorIdentity | null>(null);
export function useSponsorAsset(name: string) {
  const review = useContext(SponsorReviewContext);
  const query = useQuery({ queryKey: ["approved-sponsor-assets"], staleTime: 30_000, refetchInterval: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.from("sponsor_assets").select("*").eq("status", "approved");
      if (error) throw error;
      return data as SponsorIdentity[];
    },
  });
  return review ?? resolveSponsor(name, query.data ?? []);
}
/** Short-lived signed URL for a stored logo file, cached so every card reuses one request. */
export function useLogoUrl(path?: string | null) {
  const query = useQuery({ queryKey: ["sponsor-logo-url", path], enabled: !!path, staleTime: 50 * 60_000, gcTime: 55 * 60_000,
    queryFn: async () => {
      const { url } = await getSponsorLogoUrl({ data: { path: path ?? "" } });
      return url;
    },
  });
  return query.data ?? null;
}
