import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";

const packageRoot = "docs/migration/staging-package";
const canonical = readFileSync(
  `${packageRoot}/20261207000000_fancircle_source_schema_baseline.sql`,
  "utf8",
);
const manifest = JSON.parse(readFileSync(`${packageRoot}/manifest.json`, "utf8")) as {
  source_commit: string;
  source_live_verified: boolean;
  destination: { project_ref: string; migrations_applied: boolean };
  historical_migrations: { supabase: unknown[]; drizzle: unknown[] };
};

const matches = (pattern: RegExp) => canonical.match(pattern)?.length ?? 0;

describe("FanCircle staging migration package", () => {
  it("preserves every archived source file byte-for-byte without making it an active migration", () => {
    const lines = readFileSync(`${packageRoot}/source-history.sha256`, "utf8").trim().split("\n");
    expect(lines).toHaveLength(31);
    for (const line of lines) {
      const [expected, path] = line.split("  ");
      if (!expected || !path) throw new Error("Invalid source checksum entry");
      const contents = readFileSync(`docs/migration/audit-only/source/${path}`);
      expect(createHash("sha256").update(contents).digest("hex")).toBe(expected);
    }
  });

  it("preserves all 38 tables and enables RLS on every one", () => {
    expect(matches(/^CREATE TABLE public\./gm)).toBe(38);
    expect(matches(/^ALTER TABLE public\..* ENABLE ROW LEVEL SECURITY;/gm)).toBe(38);
  });

  it("preserves the complete source function, trigger, and policy structure", () => {
    expect(matches(/^CREATE FUNCTION public\./gm)).toBe(22);
    expect(matches(/^CREATE TRIGGER .* ON public\./gm)).toBe(18);
    expect(matches(/^CREATE POLICY .* ON public\./gm)).toBe(94);
    expect(matches(/^CREATE TRIGGER .* ON auth\.users /gm)).toBe(2);
    expect(matches(/^CREATE POLICY .* ON storage\.objects /gm)).toBe(6);
  });

  it("creates exactly two private buckets and no application records", () => {
    expect(matches(/^INSERT INTO storage\.buckets /gm)).toBe(1);
    expect(canonical).toContain("('circle-event-media', 'circle-event-media', false)");
    expect(canonical).toContain("('sponsor-logos', 'sponsor-logos', false)");
    expect(matches(/^INSERT INTO /gm)).toBe(1);
    expect(matches(/^INSERT INTO public\./gm)).toBe(0);
    expect(matches(/^COPY /gm)).toBe(0);
  });

  it("removes dump-only commands and avoids recreating an existing public schema", () => {
    expect(canonical).not.toMatch(/^\\(?:un)?restrict/gm);
    expect(canonical).not.toMatch(/^CREATE SCHEMA public;/gm);
    expect(matches(/^CREATE SCHEMA IF NOT EXISTS public;/gm)).toBe(1);
  });

  it("restores the schema lookup before the appended storage policies", () => {
    const lookup = canonical.indexOf("SET search_path = public, pg_catalog;");
    const storagePolicies = canonical.indexOf("CREATE POLICY sponsor_storage_admin_read");
    expect(lookup).toBeGreaterThan(0);
    expect(storagePolicies).toBeGreaterThan(lookup);
  });

  it("installs cron capability without enabling duplicate scheduled work", () => {
    expect(matches(/^CREATE EXTENSION IF NOT EXISTS pg_cron /gm)).toBe(1);
    expect(canonical).not.toContain("cron.schedule(");
  });

  it("keeps both historical ledgers as audit evidence without replaying them", () => {
    expect(manifest.source_commit).toBe("2a7a66bd829b93789bce966253441e6a3870964f");
    expect(manifest.historical_migrations.supabase).toHaveLength(4);
    expect(manifest.historical_migrations.drizzle).toHaveLength(22);
    expect(manifest.source_live_verified).toBe(false);
    expect(manifest.destination.project_ref).toBe("lzbqhvlrohxjujtnuyle");
    expect(manifest.destination.migrations_applied).toBe(false);
  });
});
