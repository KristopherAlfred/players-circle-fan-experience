import { BrandIntro } from "@/components/fancircle/BrandIntro";
import { useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "@/lib/router-compat";
import { Loader2, Lock } from "lucide-react";

import { FanAppPageView } from "../components/experience/ExperienceAppPreview";
import { JoinAuthSheet } from "../components/experience/JoinFlow";
import { useFanLiveState } from "../components/experience/FanLiveExperience";
import type { ExperienceConfig, ExperiencePageKeyName } from "../lib/experienceConfig";
import { themeBackgroundCss } from "../lib/experienceConfig";
import { fetchPublicFanApp, registerFanAppView } from "../lib/fanAppPublish";
import { BACKEND_CONNECTED } from "@/lib/backend/connection";
import { playerCircleEntryPage } from "@/lib/fancircle/contracts";

/**
 * Public fan-app viewer: /app/:slug renders the exact experience the athlete
 * published from the studio — real navigation, real join flow, no dashboard.
 */
export function FanAppPublicPage() {
  const { slug = "" } = useParams();
  const [state, setState] = useState<"loading" | "ready" | "missing">("loading");
  const [experience, setExperience] = useState<ExperienceConfig | null>(null);
  const [appName, setAppName] = useState("");
  const [athleteId, setAthleteId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const record = await fetchPublicFanApp(slug);
      if (!active) return;
      if (!record || !record.is_published || record.config.templateId !== "playerstv") {
        setState("missing");
        return;
      }
      setExperience(record.config);
      setAthleteId(record.athlete_id);
      setAppName(record.app_name || record.config.brand.wordmark || "Fan app");
      setState("ready");
      void registerFanAppView(slug);
    })();
    return () => {
      active = false;
    };
  }, [slug]);

  useEffect(() => {
    if (appName) document.title = `${appName} · Fan app`;
  }, [appName]);

  if (state === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-black text-white/60">
        <Loader2 className="mr-2 animate-spin" size={18} /> Loading experience…
      </div>
    );
  }

  if (state === "missing" || !experience) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-black px-6 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-full border border-white/15 text-white/50">
          <Lock size={18} />
        </span>
        <h1 className="font-display text-xl text-white">This fan app isn&apos;t live yet</h1>
        <p className="max-w-sm text-sm text-white/50">
          The link may have changed, or the athlete hasn&apos;t published their experience yet.
        </p>
      </div>
    );
  }

  return <FanAppRuntime experience={experience} athleteId={athleteId} appSlug={slug} />;
}

export function FanAppRuntime({ experience, athleteId, appSlug, enterPreview = false, previewLanding = false }: { experience: ExperienceConfig; athleteId: string | null; appSlug: string; enterPreview?: boolean; previewLanding?: boolean }) {
  // Mount the app once — phone layout or desktop frame — never both, so heavy media
  // (video, the 3D globe) loads a single time.
  const [intro, setIntro] = useState(true);
  const [isDesktop, setIsDesktop] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const sync = () => setIsDesktop(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  const [pageKey, setPageKey] = useState<ExperiencePageKeyName>(() => playerCircleEntryPage(enterPreview, BACKEND_CONNECTED, previewLanding));
  const [unlock, setUnlock] = useState(false);
  const page = experience.pages[pageKey];
  const backdrop = useMemo(() => themeBackgroundCss(experience.theme), [experience.theme]);
  const liveState = useFanLiveState(athleteId);
  const swipeStart = useRef<number | null>(null);
  const visibleTabs = useMemo(() => (experience.nav?.tabs ?? []).filter((tab) => !tab.hidden), [experience.nav?.tabs]);
  const navigateBySwipe = (direction: number) => {
    const index = visibleTabs.findIndex((tab) => tab.pageKey === pageKey);
    if (index < 0) return;
    const next = visibleTabs[index + direction];
    if (next) setPageKey(next.pageKey);
  };

  const onCta = () => {
    if (pageKey === "landing") {
      if (enterPreview && !BACKEND_CONNECTED) {
        setPageKey("home");
        return;
      }
      setUnlock(true);
      return;
    }
    if (pageKey === "youreIn") {
      setPageKey("home");
      return;
    }
    const next = (experience.nav?.tabs ?? []).find((t) => !t.hidden && t.pageKey !== pageKey);
    if (next) setPageKey(next.pageKey);
  };

  const screen = (
    <div
      className="relative h-full w-full overflow-hidden"
      onPointerDown={(event) => { swipeStart.current = event.clientX; }}
      onPointerUp={(event) => {
        if (swipeStart.current === null) return;
        const distance = event.clientX - swipeStart.current;
        swipeStart.current = null;
        if (Math.abs(distance) > 64 && pageKey !== "landing" && pageKey !== "youreIn") navigateBySwipe(distance < 0 ? 1 : -1);
      }}
    >
      {intro && appSlug === "players-circle" && <BrandIntro brand="players" onComplete={() => setIntro(false)} />}
      <FanAppPageView experience={experience} pageKey={pageKey} onNavigate={setPageKey} onCta={onCta} athleteId={athleteId} appSlug={appSlug} />
      {unlock && pageKey === "landing" && experience.templateId !== "dr-myron-rolle" ? (
        <JoinAuthSheet
          page={page}
          onSelect={() => {
            setUnlock(false);
            setPageKey("youreIn");
          }}
          onClose={() => setUnlock(false)}
        />
      ) : null}
    </div>
  );

  if (experience.templateId === "dr-myron-rolle") {
    return <div className="mr-public-shell"><div className="mr-public-phone">{screen}</div></div>;
  }

  return (
    <div className="fan-runtime-shell w-full" style={{ background: backdrop || "#050505" }}>
      {/* Phone-first: the app fills the screen on mobile */}
      {!isDesktop && <div className="md:hidden h-[100dvh] w-full">{screen}</div>}

      {/* Desktop: framed device on the athlete's brand backdrop */}
      {isDesktop && <div className="fan-iphone-stage hidden md:flex">
        <div className="fan-iphone-frame" aria-label="iPhone preview frame">
          <div className="fan-iphone-screen">
            <span className="fan-iphone-island" aria-hidden="true" />
            {screen}
            <span className="fan-iphone-home-indicator" aria-hidden="true" />
          </div>
        </div>
        {experience.templateId !== "dr-myron-rolle" && <p className="fan-iphone-caption">
          {experience.brand.wordmark || "Fan app"} · powered by Players Circle
        </p>}
      </div>}
    </div>
  );
}

export default FanAppPublicPage;
