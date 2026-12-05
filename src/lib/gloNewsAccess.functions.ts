import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export const gloPhoneSchema = z.object({
  countryCode: z.string().regex(/^\+[1-9][0-9]{0,3}$/),
  phone: z.string().trim().regex(/^[0-9 ()-]{8,22}$/),
  consent: z.literal(true),
});

const submissionSchema = gloPhoneSchema.extend({
  appSlug: z.string().regex(/^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/),
});

export const submitGloNewsPhone = createServerFn({ method: "POST" })
  .validator((input: unknown) => submissionSchema.parse(input))
  .handler(async ({ data }) => {
    const digits = data.phone.replace(/\D/g, "");
    const fullNumber = `${data.countryCode}${digits}`;
    if (!/^\+[1-9][0-9]{7,14}$/.test(fullNumber)) {
      throw new Error("Enter a valid phone number.");
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: app, error: appError } = await supabaseAdmin
      .from("athlete_fan_apps")
      .select("id, config")
      .eq("slug", data.appSlug)
      .eq("is_published", true)
      .maybeSingle();
    if (appError || !app || (app.config as { templateId?: string } | null)?.templateId !== "sloane-glo") {
      throw new Error("This fan app is not available.");
    }
    const { error } = await supabaseAdmin.from("fan_news_access").upsert(
      { app_slug: data.appSlug, country_code: data.countryCode, phone: fullNumber, consented_at: new Date().toISOString() },
      { onConflict: "app_slug,phone" },
    );
    if (error) throw new Error("Could not unlock News. Please try again.");
    return { ok: true };
  });