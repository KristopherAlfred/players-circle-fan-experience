import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
type Member = Database["public"]["Tables"]["circle_members"]["Row"];
export function useCircleMember(slug: string) {
  const [member, setMember] = useState<Member | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const refresh = useCallback(async () => {
    if (!slug) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const { data, error: authError } = await supabase.auth.getUser();
      if (authError && !data.user) {
        setUserId(null);
        setMember(null);
        return;
      }
      if (!data.user) {
        setUserId(null);
        setMember(null);
        return;
      }
      setUserId(data.user.id);
      const profile = await supabase
        .from("profiles")
        .upsert({ id: data.user.id }, { onConflict: "id", ignoreDuplicates: true });
      if (profile.error) throw profile.error;
      const result = await supabase
        .from("circle_members")
        .select("*")
        .eq("user_id", data.user.id)
        .eq("app_slug", slug)
        .maybeSingle();
      if (result.error) throw result.error;
      setMember(result.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load membership.");
    } finally {
      setLoading(false);
    }
  }, [slug]);
  useEffect(() => {
    void refresh();
    const handle = () => void refresh();
    window.addEventListener("circle-auth-change", handle);
    return () => window.removeEventListener("circle-auth-change", handle);
  }, [refresh]);
  const save = async (patch: Partial<Member>) => {
    if (!userId) {
      setError("Sign in to save your preferences.");
      return false;
    }
    setError("");
    const { data, error } = await supabase
      .from("circle_members")
      .upsert({ ...member, ...patch, user_id: userId, app_slug: slug })
      .select()
      .single();
    if (error) {
      setError(error.message);
      return false;
    }
    setMember(data);
    return true;
  };
  return { member, userId, error, setError, loading, refresh, save };
}
