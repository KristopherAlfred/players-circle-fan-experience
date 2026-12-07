import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { TEAM_PROFILES, type TeamProfile } from "@/lib/fancircle/teamCatalog";
import { TeamLogo } from "./TeamProfiles";

type LogoItem = { key: string; name: string; team: TeamProfile | null };

function initials(name: string) {
  return name.split(/\s+/).map(part => part.charAt(0)).join("").slice(0, 3).toUpperCase() || "FC";
}

function LogoItem({ item, decorative = false }: { item: LogoItem; decorative?: boolean }) {
  const content = item.team ? <TeamLogo team={item.team} /> : <span className="fc-team-logo-fallback">{initials(item.name)}</span>;
  if (decorative || !item.team) return <span className="fc-team-logo-link" aria-hidden={decorative || undefined} aria-label={!decorative ? item.name : undefined}>{content}</span>;
  return <Link className="fc-team-logo-link" to="/teams/$id" params={{ id: item.team.id }} aria-label={`Open ${item.name}`}>{content}</Link>;
}

/** Logo-only team rail that loops left only when its content overflows. */
export function TeamLogoMarquee({ names, label = "Teams" }: { names: string[]; label?: string }) {
  const viewport = useRef<HTMLDivElement>(null);
  const firstGroup = useRef<HTMLDivElement>(null);
  const [overflowing, setOverflowing] = useState(false);
  const signature = names.join("\u0000");
  const items: LogoItem[] = names.map(name => {
    const team = TEAM_PROFILES.find(candidate => candidate.name === name) ?? null;
    return { key: team?.id ?? `unverified-${name}`, name, team };
  });

  useEffect(() => {
    const container = viewport.current;
    const group = firstGroup.current;
    if (!container || !group) return;
    const measure = () => setOverflowing(group.scrollWidth > container.clientWidth + 1);
    measure();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", measure);
      return () => window.removeEventListener("resize", measure);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(container);
    observer.observe(group);
    return () => observer.disconnect();
  }, [signature]);

  if (!items.length) return null;
  return <div className="fc-team-tags fc-team-logo-rail" ref={viewport} role="group" aria-label={label}>
    <div className={`fc-team-logo-track${overflowing ? " is-moving" : ""}`} style={{ ["--fc-team-logo-duration" as string]: `${Math.max(14, items.length * 4)}s` }}>
      <div className="fc-team-logo-group" ref={firstGroup}>{items.map(item => <LogoItem item={item} key={item.key} />)}</div>
      {overflowing && <div className="fc-team-logo-group" aria-hidden="true">{items.map(item => <LogoItem item={item} decorative key={`${item.key}-copy`} />)}</div>}
    </div>
  </div>;
}
