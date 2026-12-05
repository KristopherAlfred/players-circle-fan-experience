import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

/** Public: signs a sponsor logo only when it belongs to an approved sponsor_assets row. */
export const getSponsorLogoUrl = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ path: z.string().min(1).max(300) }).parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: rows } = await supabaseAdmin.from("sponsor_assets").select("variants").eq("status", "approved");
    const ok = (rows ?? []).some((r: any) => ["original", "on_dark", "on_light"].some((k) => r.variants?.[k]?.path === data.path));
    if (!ok) return { url: null as string | null };
    const { data: s, error } = await supabaseAdmin.storage.from("sponsor-logos").createSignedUrl(data.path, 3600);
    if (error) return { url: null as string | null };
    return { url: s.signedUrl as string | null };
  });
