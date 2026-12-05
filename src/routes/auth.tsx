import { useEffect, useState } from "react";
import { createFileRoute, redirect as routeRedirect, useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { publicEventId } from "@/lib/circleEvents/publicEventPath";

export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>) => ({ redirect: typeof s["redirect"] === "string" && s["redirect"].startsWith("/") && !s["redirect"].startsWith("//") ? s["redirect"] : "/" }),
  beforeLoad: ({ search }) => {
    const id = publicEventId(search.redirect);
    if (id) throw routeRedirect({ to: "/e/$id", params: { id }, replace: true });
  },
  head: () => ({ meta: [
    { title: "Sign in · Players Circle" },
    { name: "description", content: "Sign in to RSVP and keep your Players Circle tickets." },
    { property: "og:title", content: "Sign in · Players Circle" },
    { property: "og:description", content: "Sign in to RSVP and keep your Players Circle tickets." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: AuthPage,
});

const G = () => (<svg aria-hidden="true" width="18" height="18" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>);

function AuthPage() {
  const { redirect } = Route.useSearch();
  const nav = useNavigate();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState(""); const [pw, setPw] = useState("");
  const [msg, setMsg] = useState<string | null>(null); const [busy, setBusy] = useState(false);
  useEffect(() => {
    const go = () => { const to = sessionStorage.getItem("ce_after_auth") || redirect; sessionStorage.removeItem("ce_after_auth"); nav({ to, replace: true }); };
    supabase.auth.getSession().then(({ data }) => { if (data.session) go(); });
    const { data } = supabase.auth.onAuthStateChange((ev, s) => { if (ev === "SIGNED_IN" && s) go(); });
    return () => data.subscription.unsubscribe();
  }, [nav, redirect]);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg(null);
    if (mode === "in") {
      const { error } = await supabase.auth.signInWithPassword({ email, password: pw });
      if (error) setMsg(error.message); else nav({ to: redirect, replace: true });
    } else {
      const { error } = await supabase.auth.signUp({ email, password: pw, options: { emailRedirectTo: window.location.origin + "/auth" } });
      setMsg(error ? error.message : "Check your email to confirm your account, then sign in.");
    }
    setBusy(false);
  }
  async function google() {
    sessionStorage.setItem("ce_after_auth", redirect);
    const r = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin + "/auth" });
    if (r.error) setMsg(r.error.message); else if (!r.redirected) nav({ to: redirect, replace: true });
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-dt-bg p-6 text-dt-text">
      <div className="dt-surface w-full max-w-sm space-y-5 rounded-2xl p-7">
        <div><p className="text-xs uppercase tracking-[0.2em] text-dt-red">PlayersTV</p><h1 className="mt-1 text-2xl font-semibold">Players Circle</h1>
          <p className="mt-1 text-sm text-dt-muted">Sign in to RSVP and keep your tickets.</p></div>
        <button type="button" onClick={google} className="flex w-full items-center justify-center gap-[10px] rounded-full border px-3 py-2.5 text-sm font-medium" style={{ background: "#131314", borderColor: "#8E918F", color: "#E3E3E3" }}><G />Continue with Google</button>
        <form onSubmit={submit} className="space-y-3">
          <input required type="email" autoComplete="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} className="w-full rounded-lg border border-dt-border bg-transparent px-3 py-2.5 text-sm" />
          <input required type="password" minLength={8} autoComplete={mode === "in" ? "current-password" : "new-password"} placeholder="Password" value={pw} onChange={e => setPw(e.target.value)} className="w-full rounded-lg border border-dt-border bg-transparent px-3 py-2.5 text-sm" />
          <button disabled={busy} className="w-full rounded-full bg-dt-red py-2.5 text-sm font-semibold text-dt-text disabled:opacity-60">{mode === "in" ? "Sign in" : "Create account"}</button>
        </form>
        {msg && <p className="text-sm text-dt-muted" role="status">{msg}</p>}
        <button type="button" onClick={() => setMode(mode === "in" ? "up" : "in")} className="text-xs text-dt-muted underline">{mode === "in" ? "New here? Create account" : "Have an account? Sign in"}</button>
      </div>
    </main>
  );
}
