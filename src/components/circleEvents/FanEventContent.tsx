import { BACKEND_CONNECTED } from "@/lib/backend/connection";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { EventExperience } from "@/components/circleEvents/EventExperience";
import { TicketQr } from "@/components/circleEvents/TicketQr";
import { SponsorLogo } from "@/components/circleEvents/SponsorLogo";
import type { CircleEvent } from "@/lib/circleEvents/model";
import { lovable } from "@/integrations/lovable/index";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { CalendarPlus, Wallet } from "lucide-react";
import { clearPendingRsvp, readPendingRsvp, savePendingRsvp } from "@/lib/circleEvents/pendingRsvp";
import { sponsoredEventPreviewById } from "@/lib/circleEvents/sponsoredEventPreviews";

function calendarFile(e: CircleEvent, code: string) {
  const d = e.starts_at ? new Date(e.starts_at) : new Date();
  const f = (x: Date) => x.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const end = new Date(d.getTime() + 2 * 3600_000);
  const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//PlayersOS//Circle Events//EN", "BEGIN:VEVENT", `UID:${code}@playersos`, `DTSTAMP:${f(new Date())}`, `DTSTART:${f(d)}`, `DTEND:${f(end)}`, `SUMMARY:${e.title}`, `LOCATION:${[e.venue, e.city].filter(Boolean).join(", ")}`, `DESCRIPTION:Ticket code ${code}`, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" })); a.download = "event.ics"; a.click();
}

type Rsvp = { id: string; code: string; status: string; ticket_tier: string; checked_in_at: string | null };

export function FanEventContent({ id }: { id: string }) {
  const qc = useQueryClient();
  const [uid, setUid] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUid(data.user?.id ?? null));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setUid(s?.user.id ?? null));
    return () => data.subscription.unsubscribe();
  }, []);
  const ev = useQuery({ queryKey: ["fan-event", id], queryFn: async () => {
    const { data, error } = await supabase.from("circle_events").select("*").eq("id", id).maybeSingle();
    if (error) throw error;
    if (!data) return null;
    const ids = [data.athlete_id, ...(data.cohost_athlete_ids ?? [])];
    const [{ data: ath }, spots] = await Promise.all([supabase.from("athletes").select("id, full_name").in("id", ids), supabase.rpc("circle_event_spots", { _event_id: id })]);
    const nm = (x: string) => ath?.find(a => a.id === x)?.full_name ?? "Athlete";
    return { ev: data as unknown as CircleEvent, host: nm(data.athlete_id), cohosts: (data.cohost_athlete_ids ?? []).map(nm), spots: spots.data ?? 0 };
  }, retry: BACKEND_CONNECTED ? 3 : false });
  const mine = useQuery({ queryKey: ["fan-rsvp", id, uid], enabled: !!uid, queryFn: async () => { if (!uid) return null; return (await supabase.from("circle_event_rsvps").select("id, code, status, ticket_tier, checked_in_at").eq("event_id", id).eq("user_id", uid).maybeSingle()).data as Rsvp | null; } });
  const [tier, setTier] = useState<string>("");
  const [err, setErr] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);
  async function connectForTicket() {
    setConnecting(true); setErr(null);
    savePendingRsvp(id, tier);
    try {
      const result = await lovable.auth.signInWithOAuth("google", { redirect_uri: `${window.location.origin}${window.location.pathname}${window.location.search}` });
      if (result.error) { clearPendingRsvp(); setErr(result.error.message); }
      else if (!result.redirected) {
        const { data } = await supabase.auth.getUser();
        setUid(data.user?.id ?? null);
      }
    } catch (error) {
      setErr(error instanceof Error ? error.message : "Unable to connect. Please try again.");
    } finally { setConnecting(false); }
  }
  const [justBooked, setJustBooked] = useState(false);
  const rsvp = useMutation({ mutationFn: async () => {
    if (!ev.data || !uid) throw new Error("Connect your account to reserve a ticket.");
    const free = ev.data.ev.ticket_tiers.filter(t => t.price <= 0);
    const { error } = await supabase.from("circle_event_rsvps").insert({ event_id: id, user_id: uid, ticket_tier: (tier || free[0]?.name || "General admission").slice(0, 80) });
    if (error) throw error;
  }, onSuccess: () => { setErr(null); setJustBooked(true); qc.invalidateQueries({ queryKey: ["fan-rsvp"] }); qc.invalidateQueries({ queryKey: ["fan-event", id] }); }, onError: (e: Error) => setErr(e.message) });
  const cancel = useMutation({ mutationFn: async () => { if (!mine.data) return; const { error } = await supabase.from("circle_event_rsvps").update({ status: "cancelled" }).eq("id", mine.data.id); if (error) throw error; },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["fan-rsvp"] }); qc.invalidateQueries({ queryKey: ["fan-event", id] }); } });

  // Back from Google sign-in: finish the RSVP the fan started, right here.
  useEffect(() => {
    if (!uid || !ev.data || mine.isLoading || mine.data === undefined) return;
    const p = readPendingRsvp();
    if (!p || p.eventId !== id) return;
    clearPendingRsvp();
    if (mine.data && mine.data.status !== "cancelled") { setJustBooked(true); return; }
    if (p.tier) setTier(p.tier);
    rsvp.mutate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid, ev.data, mine.isLoading, mine.data, id]);

  const preview = sponsoredEventPreviewById(id);
  if (!BACKEND_CONNECTED && preview) return (
    <EventExperience
      ev={preview}
      hostName="Athlete"
      cta={<div className="space-y-2">
        <Button type="button" className="ce-cta w-full" onClick={() => setErr("Design preview only. RSVPs and tickets open when the company backend is connected.")}>Continue with Google to RSVP</Button>
        {err && <p role="status" className="text-center text-xs text-dt-muted">{err}</p>}
      </div>}
    />
  );
  if (ev.isLoading) return <><p className="p-8 text-center text-dt-muted">Loading…</p></>;
  if (!BACKEND_CONNECTED) return <><p className="p-8 text-center text-dt-muted" data-testid="event-backend-pending">This event will appear here once Players Circle is connected to the company backend. RSVPs and tickets open then.</p></>;
  if (!ev.data) return <><p className="p-8 text-center text-dt-muted">This event isn't available.</p></>;
  const { ev: e, host, cohosts, spots } = ev.data;
  const freeTiers = e.ticket_tiers.filter(t => t.price <= 0);
  const full = e.capacity != null && spots >= e.capacity;
  const t = mine.data;

  const cta = uid === null ? (
    <div className="space-y-2">
      <Button type="button" disabled={connecting} onClick={connectForTicket} className="ce-cta w-full">{connecting ? "Connecting…" : "Continue with Google to RSVP"}</Button>
      {err && <p role="alert" className="text-center text-xs text-dt-red">{err}</p>}
    </div>
  ) : t && t.status !== "cancelled" ? (
    <motion.div id="ce-my-ticket" ref={(n) => { if (n && justBooked) { n.scrollIntoView({ behavior: "smooth", block: "center" }); } }} className={`ce-card ce-ticket ${justBooked ? "ce-ticket--new" : ""} flex flex-col items-center gap-3 text-center`} initial={{ opacity: 0, y: 24, scale: 0.94, filter: "blur(8px)" }} animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }} transition={{ type: "spring", stiffness: 180, damping: 20 }}>
      {t.status === "confirmed" ? <><motion.span className="ce-ticket-check" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.15, type: "spring", stiffness: 300, damping: 14 }} aria-hidden="true">✓</motion.span>{e.page.sponsors?.[0] && <SponsorLogo sponsor={e.page.sponsors[0]} slot="row" />}<p className="text-xs uppercase tracking-[0.18em]" style={{ color: "var(--ce-accent)" }}>{t.checked_in_at ? "Checked in" : "You're in"}</p>{justBooked && <p className="ce-ticket-sent">Your ticket has been reserved and saved to your account</p>}<TicketQr code={t.code} /><p className="font-mono text-lg tracking-[0.2em]">{t.code}</p><p className="text-xs text-dt-muted">{t.ticket_tier} · show this at the door</p>
        <div className="ce-ticket-actions"><Button type="button" className="ce-wallet" onClick={() => setErr("Apple Wallet passes turn on once the PlayersOS Apple pass certificate is connected. Your ticket code above works at the door.")}><Wallet size={16} />Add to Apple Wallet</Button><Button type="button" variant="ghost" className="ce-calendar" onClick={() => calendarFile(e, t.code)}><CalendarPlus size={15} />Add to Calendar</Button></div>
        {err && <p role="status" className="text-xs opacity-70">{err}</p>}</>
        : <p>You're on the waitlist. We'll move you up automatically if a spot opens.</p>}
      {!t.checked_in_at && <Button variant="ghost" type="button" onClick={() => cancel.mutate()} className="text-xs underline opacity-70">Cancel my spot</Button>}
    </motion.div>
  ) : t?.status === "cancelled" ? <p className="ce-card text-center text-sm">You cancelled your spot for this event.</p> : (
    <div className="space-y-2">
      {freeTiers.length > 1 && <select aria-label="Ticket type" value={tier || (freeTiers[0]?.name ?? "General admission")} onChange={x => setTier(x.target.value)} className="w-full rounded-full border border-border bg-transparent px-4 py-2 text-sm">{freeTiers.map(f => <option key={f.name}>{f.name}</option>)}</select>}
      <Button type="button" disabled={rsvp.isPending || uid === undefined} onClick={() => rsvp.mutate()} className="ce-cta">{full ? "Join the waitlist" : e.page.rsvp_label || "RSVP — free"}</Button>
      {e.ticket_tiers.some(x => x.price > 0) && <p className="text-center text-xs opacity-60">Paid tickets aren't on sale yet.</p>}
      {err && <p className="text-center text-xs text-dt-red">{err}</p>}
    </div>
  );
  return <><EventExperience ev={e} hostName={host} cohostNames={cohosts} spotsTaken={spots} cta={cta} /></>;
}

