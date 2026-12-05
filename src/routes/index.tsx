import { createFileRoute, Link } from "@tanstack/react-router";
import { EXPERIENCE_TEMPLATES } from "@/lib/experienceTemplates";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Players Circle — Athlete fan experiences" },
      { name: "description", content: "Discover athlete-hosted Players Circle experiences, events and member access." },
      { property: "og:title", content: "Players Circle — Athlete fan experiences" },
      { property: "og:description", content: "Discover athlete-hosted Players Circle experiences, events and member access." },
    ],
  }),
  component: Index,
});

const PENDING = [
  { label: "Published events & event discovery", path: "/e/:id" },
  { label: "Published athlete fan apps", path: "/app/:slug" },
  { label: "Free RSVP, waitlist & QR tickets", path: "/e/:id" },
  { label: "Fan sign-in & return to event", path: "/auth" },
  { label: "Athlete bio links", path: "/bio-link/:handle" },
];

function Index() {
  return (
    <main className="min-h-screen bg-black text-white">
      <section className="mx-auto max-w-5xl px-6 pb-10 pt-16">
        <p className="text-xs uppercase tracking-[0.3em] text-white/50">PlayersTV</p>
        <h1 className="mt-3 text-5xl font-bold tracking-tight sm:text-6xl">Players Circle</h1>
        <p className="mt-4 max-w-xl text-white/60">
          The fan app for athlete-hosted experiences. Live events, RSVPs and tickets switch on once the
          company backend is connected.
        </p>
      </section>

      <section className="mx-auto max-w-5xl px-6 pb-12">
        <h2 className="text-sm font-semibold uppercase tracking-widest text-amber-300">Awaiting backend connection</h2>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2">
          {PENDING.map((p) => (
            <li key={p.label} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-lg border border-white/10 px-4 py-3">
              <span className="min-w-0 truncate text-sm">{p.label}</span>
              <code className="shrink-0 text-xs text-white/40">{p.path}</code>
            </li>
          ))}
        </ul>
      </section>

      <section className="mx-auto max-w-5xl px-6 pb-20">
        <h2 className="text-sm font-semibold uppercase tracking-widest text-white/60">Preserved fan-app designs</h2>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {EXPERIENCE_TEMPLATES.map((t) => (
            <Link
              key={t.id}
              to="/preview/$templateId"
              params={{ templateId: t.id }}
              className="group overflow-hidden rounded-xl border border-white/10 transition hover:border-white/40"
            >
              <div className="flex h-16">
                {t.swatches.slice(0, 4).map((c) => (
                  <span key={c} className="flex-1" style={{ background: c }} />
                ))}
              </div>
              <div className="p-3">
                <p className="truncate text-sm font-semibold">{t.label}</p>
                <p className="mt-1 line-clamp-2 text-xs text-white/50">{t.vibe}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
