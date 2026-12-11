import { Link } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight, BadgeCheck, Lock, ShieldCheck, X } from "lucide-react";
import { teamById } from "@/lib/fancircle/teamCatalog";
import { VERIFIED_CIRCLES_ONLY, mainCircleId } from "@/lib/fancircle/homeCircle";
import { useFanCirclePreview } from "./PreviewContext";

/** Asks a fan to confirm the one circle they will belong to. Verification itself is a labelled sample until it is decided and connected. */
export function VerifyFanSheet() {
  const p = useFanCirclePreview();
  const team = p.verifying ? teamById(p.verifying) : undefined;
  if (!team) return null;
  return <div className="fc-welcome fc-verify" role="dialog" aria-modal="true" aria-labelledby="fc-verify-title">
    <div className="fc-welcome-sheet">
      <div className="fc-welcome-top"><span className="fc-welcome-mark"><ShieldCheck size={15} />Verified fans only</span>
        <button type="button" className="fc-welcome-skip" onClick={p.cancelVerify} aria-label="Not now"><X size={14} />Not now</button></div>
      <div className="fc-welcome-step">
        <div className="fc-verify-team">{team.logo && <img src={team.logo} alt="" />}<span><small>{team.league}</small><strong>{team.name}</strong></span></div>
        <h2 id="fc-verify-title">Is this your circle?</h2>
        <p>Circles are kept to verified fans so every community stays real. You can belong to one circle.</p>
        <ul className="fc-verify-rules">
          <li><BadgeCheck size={15} />You get a Verified fan badge in the {team.name} circle.</li>
          <li><ShieldCheck size={15} />Your feed and events show {team.name} only.</li>
          <li><Lock size={15} />Every other circle is locked. You can’t join another one.</li>
        </ul>
      </div>
      <button type="button" className="fc-welcome-next" onClick={p.confirmVerify}>Verify me as a {team.name} fan<ArrowRight size={15} /></button>
      <p className="fc-verify-note">Preview · real fan verification isn’t connected yet, so this confirms you instantly on this device.</p>
    </div>
  </div>;
}

/** The fan's one circle, or an invitation to choose it. Shown on Home and Circles. */
export function YourCircleCard() {
  const p = useFanCirclePreview();
  if (!VERIFIED_CIRCLES_ONLY) return null;
  const team = p.home ? teamById(p.home) : undefined;
  if (!team) return <div className="fc-your-circle fc-your-circle-empty"><ShieldCheck /><div><strong>Circles are for verified fans</strong><p>Choose your team below. You can belong to one circle, and you’ll see only that circle’s feed and events.</p></div></div>;
  return <Link className="fc-your-circle" to="/circles/$id" params={{ id: mainCircleId(team.id) }} aria-label={`Open your circle, ${team.name}`}>
    {team.logo && <img src={team.logo} alt="" />}
    <div><small><BadgeCheck size={12} />Verified fan · your circle</small><strong>{team.name}</strong><p>Only {team.name} posts, videos and events.</p></div><ArrowUpRight size={16} />
  </Link>;
}

/** Shown in place of another circle's content. */
export function CircleLocked({ name }: { name: string }) {
  const p = useFanCirclePreview();
  const team = p.home ? teamById(p.home) : undefined;
  return <div className="fc-circle-locked" role="status"><span><Lock /></span><h2>Verified {name} fans only</h2>
    <p>{team ? `You’re a verified ${team.name} fan, and verified fans belong to one circle. This circle’s posts, events and chat stay with its own fans.` : "This circle is for its own verified fans."}</p>
    {team && <Link to="/circles/$id" params={{ id: mainCircleId(team.id) }}>Back to the {team.name} circle<ArrowUpRight size={13} /></Link>}</div>;
}

/** Profile settings: which circle the fan is verified in, with a preview-only way to start over. */
export function HomeCircleSettings() {
  const p = useFanCirclePreview();
  if (!VERIFIED_CIRCLES_ONLY) return null;
  const team = p.home ? teamById(p.home) : undefined;
  return <section className="fc-section fc-theme-settings fc-circle-settings"><h2>Your circle</h2>
    {team ? <><YourCircleCard /><button type="button" className="fc-interest-edit" onClick={p.leaveCircle}><Lock size={16} />Change my circle</button>
      <p className="fc-fixture-label">Changing circles is here for this preview only, so you can try different teams.</p></>
      : <><p className="fc-muted">You haven’t chosen a circle yet.</p><Link className="fc-interest-edit" to="/circles">Choose my circle<ArrowUpRight size={15} /></Link></>}
  </section>;
}
