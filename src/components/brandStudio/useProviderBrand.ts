import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { ProviderBrand } from "@/lib/brandStudio/brandfetch";
/** Public brand assets only, with database expiry policies; no private organization records. */
export function useProviderBrand(domain: string | null | undefined) {
  return useQuery({ queryKey: ["brandfetch-artwork", domain], enabled: !!domain,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.from("brand_provider_assets").select("provider, expires_at").eq("domain", domain ?? "").gt("expires_at", new Date().toISOString()).maybeSingle();
      if (error || !data) return null;
      const p = data.provider as unknown as ProviderBrand;
      return p.domain === domain ? p : null;
    },
  });
}