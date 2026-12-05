import { lazy, Suspense, useEffect, useState, type CSSProperties, type ReactNode } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  BookOpen,
  Bookmark,
  Check,
  ChevronRight,
  CircleHelp,
  Flag,
  GraduationCap,
  Heart,
  Home,
  LockKeyhole,
  LogOut,
  MessageCircle,
  Play,
  Plus,
  Radio,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Target,
  Trophy,
  User,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import type { ExperienceConfig } from "@/lib/experienceConfig";
import type { LivePublicState } from "@/lib/liveApi";
import {
  MYRON_BACKGROUND,
  MYRON_CHAPTERS,
  MYRON_INTERESTS,
  approvedMyronImage,
  circleEntryPage,
  circleStreak,
  completeCircleDay,
} from "@/lib/myronCircle";
import { useEditable } from "./EditableContent";
import { useCircleMember } from "./useCircleMember";
import { FanLiveExperience } from "./FanLiveExperience";
import "./myron-circle.css";
const EpisodePlayer = lazy(() =>
  import("./MyronEpisodePlayer").then((m) => ({ default: m.MyronEpisodePlayer })),
);
const VIDEO_ID = "uAuSV7wpVGY";
const EPISODE = "“It Was More Than a Game” — Sheryl Swoopes on Cancer, Comebacks & the WNBA";

const INTEREST_ICONS = [
  Heart,
  Heart,
  Target,
  ShieldCheck,
  Users,
  GraduationCap,
  Sparkles,
  Trophy,
  Play,
  Users,
  Heart,
  Radio,
  Target,
  Heart,
  Users,
  Heart,
  BookOpen,
  Sparkles,
];
const JOURNEY_ICONS = [Trophy, GraduationCap, Trophy, ShieldCheck, Heart, MessageCircle];
const arrayOf = (x: unknown): string[] =>
  Array.isArray(x) ? x.filter((v): v is string => typeof v === "string") : [];
export function MyronCircleExperience({
  experience,
  pageKey,
  onNavigate,
  liveState,
  appSlug,
}: {
  experience: ExperienceConfig;
  pageKey: string;
  onNavigate: (key: string) => void;
  liveState: LivePublicState | null;
  appSlug?: string;
}) {
  const e = useEditable();
  const queryClient = useQueryClient();
  const member = useCircleMember(appSlug || "");
  const [join, setJoin] = useState(false);
  const [busy, setBusy] = useState(false);
  const [consent, setConsent] = useState(false);
  const [interestSet, setInterestSet] = useState<string[]>([]);
  const [filter, setFilter] = useState("All");
  const [watchTab, setWatchTab] = useState("Episodes");
  const [search, setSearch] = useState("");
  const [player, setPlayer] = useState(false);
  const [greeting, setGreeting] = useState("Good Morning");
  const [goal, setGoal] = useState("Mindset");
  const [today, setToday] = useState("");
  const [notice, setNotice] = useState("");
  const [newsletterTab, setNewsletterTab] = useState("Latest");
  const [landingScrolled, setLandingScrolled] = useState(false);
  const t = (key: string, text: string) => e.t(`myron.${key}`, text);
  useEffect(() => {
    const d = new Date();
    setGreeting(
      d.getHours() < 12 ? "Good Morning" : d.getHours() < 18 ? "Good Afternoon" : "Good Evening",
    );
    setToday(
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`,
    );
  }, []);
  useEffect(() => {
    setInterestSet(arrayOf(member.member?.interests));
    setGoal(member.member?.goal || "Mindset");
  }, [member.member]);
  useEffect(() => {
    if (!appSlug || !member.userId || member.loading || pageKey !== "landing") return;
    if (member.member?.terms_accepted_at)
      onNavigate(circleEntryPage(member.member.onboarding_complete));
  }, [appSlug, member.userId, member.loading, member.member, pageKey, onNavigate]);
  useEffect(() => {
    setFilter("All");
    setSearch("");
    setPlayer(false);
  }, [pageKey]);
  const go = (key: string) => {
    setNotice("");
    onNavigate(key);
  };
  const save = async (patch: Parameters<typeof member.save>[0]) => {
    if (!appSlug) {
      setNotice("Open the published app and sign in to save your progress.");
      return false;
    }
    return member.save(patch);
  };
  const auth = async (provider: "google" | "apple") => {
    if (!consent) return;
    setBusy(true);
    member.setError("");
    try {
      sessionStorage.setItem("myron-consent-pending", window.location.pathname);
      const result = await lovable.auth.signInWithOAuth(provider, {
        redirect_uri: window.location.origin + window.location.pathname,
      });
      if (result.error) throw result.error;
      if (result.redirected) return;
      await member.refresh();
      window.dispatchEvent(new Event("circle-auth-change"));
      setJoin(false);
    } catch (err) {
      member.setError(err instanceof Error ? err.message : "Sign-in could not be completed.");
    } finally {
      setBusy(false);
    }
  };
  useEffect(() => {
    if (member.loading || !member.userId || !appSlug || member.member?.terms_accepted_at) return;
    const accepted = sessionStorage.getItem("myron-consent-pending") === window.location.pathname;
    if (accepted) {
      sessionStorage.removeItem("myron-consent-pending");
      void member.save({ terms_accepted_at: new Date().toISOString() }).then((ok) => {
        if (ok) {
          setJoin(false);
          go("youreIn");
        }
      });
    }
  }, [member.userId, member.loading, appSlug, member.member?.terms_accepted_at]);
  const signedAction = (action: () => void) => {
    if (member.userId && member.member?.terms_accepted_at && appSlug) action();
    else {
      setJoin(true);
    }
  };
  const days = arrayOf(member.member?.challenge_days);
  const saved = arrayOf(member.member?.saved_content);
  const watchProgress =
    member.member?.watch_progress &&
    typeof member.member.watch_progress === "object" &&
    !Array.isArray(member.member.watch_progress)
      ? member.member.watch_progress
      : {};
  const watchedSeconds = Number(watchProgress[VIDEO_ID]) || 0;
  const toggleSave = async () => {
    if (
      await save({
        saved_content: saved.includes(VIDEO_ID)
          ? saved.filter((x) => x !== VIDEO_ID)
          : [...saved, VIDEO_ID],
      })
    )
      setNotice(saved.includes(VIDEO_ID) ? "Removed from saved content." : "Saved to your Circle.");
  };
  const media = (id: string, key: string, extraClass = "") => {
    const src = approvedMyronImage(experience.content, id, e.img(`myron.${key}.image`, ""));
    return (
      <div className={`mr-media ${extraClass}`} {...e.tag(`myron.${key}`)}>
        {src ? (
          <img src={src} alt={t(`${key}.alt`, "Dr. Myron Rolle")} loading="lazy" />
        ) : (
          <img src={e.img(`myron.${key}.placeholder`, MYRON_BACKGROUND)} alt="" loading="lazy" />
        )}
      </div>
    );
  };
  const btn = (label: string, action: () => void, kind = "mr-gold") => (
    <Button className={kind} onClick={action}>
      {label}
      <ArrowRight size={16} />
    </Button>
  );
  const heading = (title: string, subtitle: string) => (
    <div className="mr-page-heading" {...e.tag(`myron.${pageKey}.heading`)}>
      <h1>{t(`${pageKey}.title`, title)}</h1>
      <p>{t(`${pageKey}.subtitle`, subtitle)}</p>
    </div>
  );
  const chips = (labels: string[], active: string, onSelect: (s: string) => void) => (
    <div className="mr-chips">
      {labels.map((l) => (
        <Button
          key={l}
          variant="ghost"
          className={active === l ? "is-active" : ""}
          onClick={() => onSelect(l)}
        >
          {t(`${pageKey}.filter.${l}`, l)}
        </Button>
      ))}
    </div>
  );
  const episode = (small = false) => (
    <article
      className={small ? "mr-episode-row" : "mr-feature-video"}
      {...e.tag("myron.watch.episode")}
    >
      <div className="mr-video-art">
        {media("portrait", "watch.episode")}
        <Button
          className="mr-play"
          variant="ghost"
          aria-label="Play Health Is Wealth"
          onClick={() => setPlayer(true)}
        >
          <Play size={small ? 18 : 25} />
        </Button>
      </div>
      <div className="mr-episode-copy">
        <small>{t("watch.episode.publisher", "PLAYERS TV · HEALTH IS WEALTH")}</small>
        <h3>{t("watch.episode.title", EPISODE)}</h3>
        {!small && (
          <p>
            {t(
              "watch.episode.description",
              "A conversation with Sheryl Swoopes about resilience, health and life beyond basketball.",
            )}
          </p>
        )}
        <Button
          variant="ghost"
          className="mr-icon"
          aria-label={saved.includes(VIDEO_ID) ? "Unsave episode" : "Save episode"}
          onClick={() => signedAction(() => void toggleSave())}
        >
          <Bookmark size={17} fill={saved.includes(VIDEO_ID) ? "currentColor" : "none"} />
        </Button>
      </div>
    </article>
  );
  let body: ReactNode;
  if (pageKey === "landing")
    body = (
      <div className="mr-landing">
        <section className="mr-landing-intro">
        <div className="mr-landing-art">{media("portrait", "landing.hero")}</div>
        <div className="mr-landing-copy" {...e.tag("myron.landing.copy")}>
          <span className="mr-eyebrow">{t("landing.eyebrow", "DR.")}</span>
          <h1>{t("landing.name", "MYRON ROLLE")}</h1>
          <p className="mr-identity">
            {t("landing.identity", "Athlete. Scholar. Neurosurgeon.")}
          </p>
          <p>
            {e.long(
              "myron.landing.body",
              "From the field to the operating room.\nA story of purpose, discipline and impact.",
            )}
          </p>
          {btn(t("landing.cta", "Join My Circle"), () => setJoin(true))}
          <div className="mr-perks">
            {[LockKeyhole, Radio, Play, Users].map((Icon, i) => (
              <div key={i}>
                <Icon size={17} />
                <span>
                  {t(
                    `landing.perk${i}`,
                    ["Exclusive Content", "Live Q&As", "Behind the Scenes", "A Realer Connection"][
                      i
                    ],
                  )}
                </span>
              </div>
            ))}
          </div>
        </div>
        </section>
        <section className="mr-landing-discover" {...e.tag("myron.landing.discover")}>
          <span className="mr-eyebrow">{t("landing.discover.eyebrow", "A LIFE OF PURPOSE")}</span>
          <h2>{t("landing.discover.title", "More than one story.")}</h2>
          <p>{e.long("myron.landing.discover.body", "From the field to medicine, education and service. Discover the chapters that shaped Dr. Rolle’s journey.")}</p>
          {[
            { id: "clinical", key: "medicine", title: "A new calling.", subtitle: "The journey into neurosurgery.", destination: "chapter-medicine" },
            { id: "education", key: "education", title: "Always a scholar.", subtitle: "Learning. Leadership. Possibility.", destination: "chapter-scholar" },
          ].map(item => <div className="mr-landing-story" key={item.key} {...e.tag(`myron.landing.story.${item.key}`)}>
            {media(item.id, `landing.story.${item.key}`)}
            <h3>{t(`landing.story.${item.key}.title`, item.title)}</h3>
            <p>{t(`landing.story.${item.key}.subtitle`, item.subtitle)}</p>
            <Button variant="link" onClick={() => go(item.destination)}>{t(`landing.story.${item.key}.cta`, "Explore the chapter")}<ArrowRight size={16}/></Button>
          </div>)}
        </section>
        <section className="mr-landing-invitation" {...e.tag("myron.landing.invitation")}>
          <Monogram text={t("brand.monogram", "MR")} />
          <h2>{t("landing.invitation.title", "A closer connection.")}</h2>
          <p>{e.long("myron.landing.invitation.body", "Conversations, stories and a shared commitment to living with purpose.")}</p>
          {btn(t("landing.cta", "Join My Circle"), () => setJoin(true))}
        </section>
      </div>
    );
  else if (pageKey === "youreIn")
    body = (
      <div className="mr-welcome">
        {media("portrait", "welcome.background", "mr-cover")}
        <div className="mr-welcome-inner">
          <Monogram text={t("brand.monogram", "MR")} />
          <h1>{t("welcome.title", "You’re In!")}</h1>
          <p>{t("welcome.subtitle", "Welcome to Dr. Myron Rolle’s Circle.")}</p>
          <div className="mr-avatar">
            {approvedMyronImage(
              experience.content,
              "portrait",
              e.img("myron.welcome.portrait", ""),
            ) ? (
              <img
                src={approvedMyronImage(
                  experience.content,
                  "portrait",
                  e.img("myron.welcome.portrait", ""),
                )}
                alt="Dr. Myron Rolle"
              />
            ) : (
              <Monogram text="MR" />
            )}
            <span>
              <Check size={24} />
            </span>
          </div>
          <div className="mr-benefits">
            {[ShieldCheck, User, Radio, Play, Bookmark].map((Icon, i) => (
              <div key={i}>
                <Icon size={18} />
                <span>
                  {t(
                    `welcome.benefit${i}`,
                    [
                      "Exclusive content unlocked",
                      "Personalized experience",
                      "Live events & Q&As",
                      "Early access to new episodes",
                      "Updates, newsletters and more",
                    ][i],
                  )}
                </span>
              </div>
            ))}
          </div>
          {btn(t("welcome.cta", "Explore the App"), () =>
            go(member.member?.onboarding_complete ? "home" : "interests"),
          )}
        </div>
      </div>
    );
  else if (pageKey === "interests")
    body = (
      <>
        {heading("What are you most interested in?", "Help us personalize your experience.")}
        <div className="mr-interest-grid">
          {MYRON_INTERESTS.map((interest, i) => {
            const Icon = INTEREST_ICONS[i];
            const selected = interestSet.includes(interest);
            return (
              e.show(`myron.interests.item${i}`) && (
                <Button
                  key={interest}
                  variant="ghost"
                  className={`mr-interest ${selected ? "is-selected" : ""}`}
                  aria-pressed={selected}
                  onClick={() =>
                    setInterestSet((s) =>
                      selected ? s.filter((x) => x !== interest) : [...s, interest],
                    )
                  }
                  {...e.tag(`myron.interests.item${i}`)}
                >
                  {media(
                    ["medicine", "portrait", "athlete", "clinical", "education", "scholar"][i % 6],
                    `interests.item${i}`,
                  )}
                  <span className="mr-select-mark">
                    {selected ? <Check size={12} /> : <Plus size={12} />}
                  </span>
                  <Icon className="mr-interest-symbol" size={20} />
                  <strong>{t(`interests.item${i}.title`, interest)}</strong>
                </Button>
              )
            );
          })}
        </div>
        {btn(
          t("interests.cta", "Continue"),
          () =>
            void save({ interests: interestSet, onboarding_complete: true }).then(
              (ok) => ok && go("home"),
            ),
        )}
      </>
    );
  else if (pageKey === "home")
    body = (
      <>
        {heading(greeting, "Progress. Purpose. People.")}
        <div className="mr-home-feature">
          {episode()}
          <span className="mr-feature-label">{t("home.feature.label", "HEALTH IS WEALTH")}</span>
        </div>
        {watchedSeconds > 0 && (
          <>
            <SectionTitle title={t("home.continue", "Continue Watching")} />
            {episode(true)}
          </>
        )}
        <SectionTitle title={t("home.forYou", "For You")} />
        {chips(
          ["All", "Health", "Mindset", "Leadership", "Football", "Personal Growth"],
          filter,
          setFilter,
        )}
        <div className="mr-feed">
          {(filter === "All" || filter === "Health") && episode(true)}
          {(filter === "All" || filter === "Mindset" || filter === "Personal Growth") && (
            <ActionRow
              icon={<Target />}
              title={t("home.challenge", "The Power of Small Steps")}
              subtitle={t("home.challenge.body", "Your 2% action for today")}
              onClick={() => go("challenge")}
            />
          )}
          <ActionRow
            icon={<BookOpen />}
            title={t("home.journey", "From the field to the operating room")}
            subtitle={t("home.journey.body", "Explore The Journey")}
            onClick={() => go("journey")}
          />
        </div>
      </>
    );
  else if (pageKey === "journey")
    body = (
      <>
        {heading("THE JOURNEY", "From the field to the operating room.")}
        <div className="mr-chapters">
          {e
            .order("myron.journey.chapters", MYRON_CHAPTERS, (x) => "myron.journey." + x.id)
            .map(
              (chapter, i) =>
                e.show("myron.journey." + chapter.id) && (
                  <Button
                    key={chapter.id}
                    variant="ghost"
                    className="mr-chapter"
                    onClick={() => go("chapter-" + chapter.id)}
                    {...e.tag("myron.journey." + chapter.id, "myron.journey.chapters")}
                  >
                    {media(chapter.id, "journey." + chapter.id)}
                    <span className="mr-chapter-number">{String(i + 1).padStart(2, "0")}</span>
                    <span>
                      <h3>{t(`journey.${chapter.id}.title`, chapter.title)}</h3>
                      <p>{t(`journey.${chapter.id}.body`, chapter.body)}</p>
                    </span>
                    <ChevronRight size={17} />
                  </Button>
                ),
            )}
        </div>
      </>
    );
  else if (pageKey.startsWith("chapter-")) {
    const chapter = MYRON_CHAPTERS.find((c) => "chapter-" + c.id === pageKey) || MYRON_CHAPTERS[0];
    const Icon = JOURNEY_ICONS[MYRON_CHAPTERS.indexOf(chapter)] || BookOpen;
    body = (
      <>
        <Button variant="ghost" className="mr-back" onClick={() => go("journey")}>
          <ArrowLeft size={15} />
          {t("chapter.back", "The Journey")}
        </Button>
        {media(chapter.id, "chapter." + chapter.id, "mr-chapter-hero")}
        {heading(chapter.title, chapter.body)}
        <div className="mr-story">
          <Icon size={26} />
          <p>{e.long("myron.chapter." + chapter.id + ".detail", chapter.detail)}</p>
          <a
            href={e.link("myron.chapter." + chapter.id + ".source", chapter.source)}
            target="_blank"
            rel="noreferrer"
          >
            {t("chapter.source", "Read the official story")} <ArrowRight size={14} />
          </a>
        </div>
        {btn(t("chapter.next", "Explore Health Is Wealth"), () => go("videos"))}
      </>
    );
  } else if (pageKey === "videos")
    body = (
      <>
        {heading("HEALTH IS WEALTH", "WITH DR. MYRON ROLLE")}
        <div className="mr-heartbeat">
          <Heart size={17} />
          <span />
        </div>
        {chips(["Episodes", "Clips", "Guests", "Topics"], watchTab, setWatchTab)}
        <label className="mr-search">
          <Search size={15} />
          <input
            aria-label="Search episodes"
            value={search}
            onChange={(v) => setSearch(v.target.value)}
            placeholder="Search episodes"
          />
        </label>
        {watchTab === "Episodes" ? (
          EPISODE.toLowerCase().includes(search.toLowerCase()) ? (
            <>
              {episode()}
              <SectionTitle title={t("watch.all", "All Episodes")} />
              {episode(true)}
            </>
          ) : (
            <Empty icon={<Search />} text="No matching episodes" />
          )
        ) : watchTab === "Guests" ? (
          <ActionRow
            icon={<User />}
            title="Sheryl Swoopes"
            subtitle="Health Is Wealth · PlayersTV"
            onClick={() => setPlayer(true)}
          />
        ) : watchTab === "Topics" ? (
          <>
            {chips(["Health", "Resilience", "Sports"], filter, setFilter)}
            {episode(true)}
          </>
        ) : (
          <Empty
            icon={<Play />}
            text={t("watch.clips.empty", "New clips will appear here when connected.")}
          />
        )}
      </>
    );
  else if (pageKey === "live")
    body = (
      <>
        {heading("Live with Dr. Rolle", "Health, purpose and the next chapter.")}
        <div className="mr-live-art">
          {media("clinical", "live.hero")}
          {!appSlug && <Radio size={36} />}
        </div>
        {appSlug && liveState?.session ? (
          <FanLiveExperience state={liveState} title="Live with Dr. Rolle" />
        ) : (
          <Empty icon={<Radio />} text={t("live.offline", "No live session scheduled yet.")} />
        )}
        <Button
          variant="outline"
          className="mr-outline"
          onClick={() =>
            signedAction(
              () => void save({ notifications_opt_in: !member.member?.notifications_opt_in }),
            )
          }
        >
          <Bell size={16} />
          {member.member?.notifications_opt_in
            ? t("live.reminders.on", "Reminders enabled")
            : t("live.reminders", "Notify me about live events")}
        </Button>
        <SectionTitle title={t("live.replays", "Previous replays")} />
        <Empty
          icon={<Play />}
          text={t("live.replays.empty", "Replays will appear after live sessions.")}
        />
      </>
    );
  else if (pageKey === "challenge")
    body = (
      <>
        {heading("THE 2% WAY", "Small improvements. A Greater you.")}
        <section className="mr-tool" {...e.tag("myron.challenge.tracker")}>
          <SectionTitle title={t("challenge.mine", "My 2% Challenge")} />
          <label className="mr-goal">
            <Heart size={22} />
            <span>
              {t("challenge.goal", "Build better habits for a stronger, healthier you.")}
              <select
                aria-label="Personal goal"
                value={goal}
                onChange={(v) => {
                  setGoal(v.target.value);
                  void save({ goal: v.target.value });
                }}
              >
                {["Mindset", "Discipline", "Nutrition", "Recovery", "Health", "Learning"].map(
                  (g) => (
                    <option key={g}>{g}</option>
                  ),
                )}
              </select>
            </span>
          </label>
          <div className="mr-week">
            {Array.from({ length: 7 }, (_, i) => {
              const d = new Date((today || "2026-01-01") + "T12:00:00");
              d.setDate(d.getDate() - 6 + i);
              const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
              return (
                <div key={key}>
                  <span className={days.includes(key) ? "is-complete" : ""}>
                    {days.includes(key) ? <Check size={13} /> : null}
                  </span>
                  <small>{d.toLocaleDateString("en", { weekday: "short" })}</small>
                </div>
              );
            })}
          </div>
          <p className="mr-progress-label">
            {days.length} days complete · {today ? circleStreak(days, today) : 0} day streak
          </p>
          <progress max="7" value={Math.min(7, days.length)} />
        </section>
        <section className="mr-tool">
          <SectionTitle title={t("challenge.action", "Today’s 2% Action")} />
          <ActionRow
            icon={<BookOpen />}
            title={t("challenge.action.title", "Take a 15-minute walk")}
            subtitle={t("challenge.action.body", "A small step toward a healthier, clearer mind.")}
            onClick={() =>
              setNotice(
                t(
                  "challenge.action.detail",
                  "Choose a safe activity that suits you. This is a personal goal, not medical advice.",
                ),
              )
            }
          />
          {btn(
            days.includes(today)
              ? t("challenge.completed", "Completed today")
              : t("challenge.complete", "Mark Complete"),
            () =>
              signedAction(
                () =>
                  void save({ challenge_days: completeCircleDay(days, today) }).then(
                    (ok) => ok && setNotice("Your 2% action is complete. Keep going!"),
                  ),
              ),
          )}
        </section>
        {chips(["Mindset", "Discipline", "Nutrition", "Recovery"], goal, (g) => {
          setGoal(g);
          void save({ goal: g });
        })}
        <SectionTitle title={t("challenge.history", "Challenge history")} />
        {days.length ? (
          <div className="mr-history">
            {days
              .slice()
              .reverse()
              .map((d) => (
                <p key={d}>
                  <Check size={14} />
                  {d} · Completed
                </p>
              ))}
          </div>
        ) : (
          <Empty
            icon={<Target />}
            text={t("challenge.empty", "Your first small step starts today.")}
          />
        )}
      </>
    );
  else if (pageKey === "foundation")
    body = (
      <>
        {heading("THE MISSION", "Expanding access. Creating opportunity. Changing lives.")}
        <article className="mr-foundation" {...e.tag("myron.mission.foundation")}>
          {media("mission", "mission.foundation")}
          <div>
            <h3>{t("mission.foundation.title", "Myron L. Rolle Foundation")}</h3>
            <p>
              {e.long(
                "myron.mission.foundation.body",
                "Supporting health, education and community development in the Bahamas and beyond.",
              )}
            </p>
            <a
              href={e.link("myron.mission.foundation.link", "https://www.rollefoundation.org/")}
              target="_blank"
              rel="noreferrer"
            >
              {t("mission.foundation.cta", "Learn More")}
              <ArrowRight size={16} />
            </a>
          </div>
        </article>
        <SectionTitle title={t("mission.initiatives", "Featured Initiatives")} />
        <div className="mr-initiatives">
          {["Global Neurosurgery", "Education & Leadership", "Community Health"].map((title, i) => (
            <a
              key={title}
              href={e.link(`myron.mission.initiative${i}.link`, "https://www.rollefoundation.org/")}
              target="_blank"
              rel="noreferrer"
              {...e.tag(`myron.mission.initiative${i}`)}
            >
              {media(["medicine", "education", "mission"][i], `mission.initiative${i}`)}
              <h3>{t(`mission.initiative${i}.title`, title)}</h3>
              <p>
                {t(
                  `mission.initiative${i}.body`,
                  [
                    "Improving access to life-changing care.",
                    "Empowering the next generation.",
                    "Creating healthier, stronger communities.",
                  ][i],
                )}
              </p>
            </a>
          ))}
        </div>
      </>
    );
  else if (pageKey === "news")
    body = (
      <>
        {heading("NEWSLETTERS", "Insights. Updates. Inspiration.")}
        {chips(["Latest", "Topics", "Saved"], newsletterTab, setNewsletterTab)}
        {newsletterTab === "Topics" && chips(["Health", "Purpose", "Community"], filter, setFilter)}
        <article className="mr-news-card">
          {media("portrait", "news.hero")}
          <h3>{t("news.title", "A closer connection")}</h3>
          <p>
            {t(
              "news.body",
              "Receive updates from Dr. Rolle’s Circle when new newsletters are released.",
            )}
          </p>
        </article>
        <Empty
          icon={<BookOpen />}
          text={t("news.empty", "No newsletters have been published yet.")}
        />
        <label className="mr-preference">
          <Checkbox
            checked={!!member.member?.newsletter_opt_in}
            onCheckedChange={(c) =>
              signedAction(() => void save({ newsletter_opt_in: c === true }))
            }
          />
          {t("news.consent", "I want newsletter updates. I can unsubscribe here at any time.")}
        </label>
        <p className="mr-muted">
          {t("news.delivery", "Delivery begins when the creator connects a newsletter service.")}
        </p>
      </>
    );
  else if (pageKey === "social")
    body = (
      <>
        {heading("SOCIALS", "Follow. Engage. Stay Connected.")}
        {chips(
          ["Instagram", "X", "LinkedIn", "YouTube", "TikTok", "Facebook"],
          filter === "All" ? "Instagram" : filter,
          setFilter,
        )}
        <Empty
          icon={<MessageCircle />}
          text={t(
            "social.empty",
            "Verified social content will appear when Dr. Rolle connects his accounts.",
          )}
        />
        {episode(true)}
        <a
          className="mr-resource"
          href={e.link("myron.social.playerstv", "https://www.youtube.com/@PlayersTV_")}
          target="_blank"
          rel="noreferrer"
        >
          {t("social.playerstv", "Health Is Wealth on PlayersTV")}
          <ArrowRight size={15} />
        </a>
      </>
    );
  else if (pageKey === "community")
    body = (
      <>
        {heading("COMMUNITY", "Purpose brings us together.")}
        <Community
          slug={appSlug || ""}
          userId={member.userId}
          requireSignIn={() => setJoin(true)}
        />
      </>
    );
  else if (pageKey === "saved")
    body = (
      <>
        {heading("SAVED CONTENT", "Your Circle collection.")}
        {saved.includes(VIDEO_ID) ? (
          episode()
        ) : (
          <Empty
            icon={<Bookmark />}
            text={t("saved.empty", "Your saved stories and episodes will appear here.")}
          />
        )}
      </>
    );
  else if (pageKey === "notifications")
    body = (
      <>
        {heading("NOTIFICATIONS", "Stay close to the next chapter.")}
        <label className="mr-preference">
          <Checkbox
            checked={!!member.member?.notifications_opt_in}
            onCheckedChange={(c) =>
              signedAction(() => void save({ notifications_opt_in: c === true }))
            }
          />
          {t("notifications.label", "Live event and new-content reminders")}
        </label>
        <Empty icon={<Bell />} text={t("notifications.empty", "You’re all caught up.")} />
      </>
    );
  else if (pageKey === "privacy" || pageKey === "settings")
    body = (
      <>
        {heading(
          pageKey === "privacy" ? "PRIVACY PREFERENCES" : "SETTINGS",
          "Your Circle. Your choices.",
        )}
        <p className="mr-muted">
          {e.long(
            "myron.privacy.terms",
            "Circle membership provides access to creator content and saved preferences. Community submissions await moderation. Content is for general education and is not medical advice. You can change optional consent choices or delete your Circle membership below.",
          )}
        </p>
        <div className="mr-settings">
          {(["newsletter_opt_in", "notifications_opt_in", "analytics_opt_in"] as const).map(
            (key, i) => (
              <label className="mr-preference" key={key}>
                <Checkbox
                  checked={!!member.member?.[key]}
                  onCheckedChange={(c) => signedAction(() => void save({ [key]: c === true }))}
                />
                {t(
                  "settings." + key,
                  ["Newsletter updates", "Live event reminders", "Optional activity analytics"][i],
                )}
              </label>
            ),
          )}
          <p className="mr-muted">
            {t(
              "privacy.body",
              "We do not collect medical conditions or infer health information from your interests.",
            )}
          </p>
          <Button
            variant="outline"
            className="mr-outline"
            onClick={() =>
              signedAction(
                () =>
                  void supabase
                    .from("circle_members")
                    .delete()
                    .eq("user_id", member.userId || "")
                    .eq("app_slug", appSlug || "")
                    .then(async (result) => {
                      if (result.error) {
                        member.setError(result.error.message);
                        return;
                      }
                      await member.refresh();
                      go("landing");
                    }),
              )
            }
          >
            {t("privacy.delete", "Delete my Circle membership")}
          </Button>
        </div>
      </>
    );
  else
    body = (
      <>
        {heading("YOUR CIRCLE", "Progress. Purpose. People.")}
        <div className="mr-profile-heading">
          <Monogram text={t("brand.monogram", "MR")} />
          <p>
            {member.userId
              ? t("profile.member", "Circle Member")
              : t("profile.guest", "Explore the Circle")}
          </p>
        </div>
        <div className="mr-more-list">
          {[
            ["foundation", "The Mission", Heart],
            ["news", "Newsletters", BookOpen],
            ["social", "Socials", MessageCircle],
            ["challenge", "The 2% Way", Target],
            ["community", "Community", Users],
            ["saved", "Saved Content", Bookmark],
            ["notifications", "Notifications", Bell],
            ["interests", "Interests", Sparkles],
            ["settings", "Settings", Settings],
            ["privacy", "Privacy Preferences", ShieldCheck],
          ].map(([key, label, Icon]) => {
            const Glyph = Icon as typeof Heart;
            return (
              <ActionRow
                key={String(key)}
                icon={<Glyph size={18} />}
                title={t("more." + key, String(label))}
                onClick={() => go(String(key))}
              />
            );
          })}
        </div>
        {member.userId ? (
          <Button
            className="mr-outline"
            variant="outline"
            onClick={async () => {
              await queryClient.cancelQueries();
              queryClient.clear();
              await supabase.auth.signOut();
              window.dispatchEvent(new Event("circle-auth-change"));
              go("landing");
            }}
          >
            <LogOut size={15} />
            {t("profile.signout", "Sign out")}
          </Button>
        ) : (
          btn(t("profile.join", "Join My Circle"), () => setJoin(true))
        )}
      </>
    );
  const navIcons: Record<string, typeof Home> = {
    home: Home,
    journey: BookOpen,
    videos: Play,
    live: Radio,
    profile: User,
  };
  const navHidden = experience.nav?.hidden || ["landing", "youreIn", "interests"].includes(pageKey);
  const tokens = {
    "--mr-bg": experience.theme.bg,
    "--mr-accent": experience.theme.accent,
    "--mr-text": experience.theme.text,
    "--mr-button-bg": experience.theme.buttonBg,
    "--mr-button-text": experience.theme.buttonText,
    "--mr-button-radius": `${experience.theme.buttonRadius}px`,
  } as CSSProperties;
  return (
    <div className={`mr-app mr-screen-${pageKey}`} style={tokens}>
      <div className="mr-backdrop">
        <img src={e.img("myron.background", MYRON_BACKGROUND)} alt="" />
      </div>
      {!["youreIn", "interests"].includes(pageKey) && (
        <header className={`mr-header ${pageKey === "landing" && landingScrolled ? "mr-header-away" : ""}`}>
          <Monogram text={t("brand.monogram", experience.brand.wordmark || "MR")} />
          <div>
            <Button
              variant="ghost"
              className="mr-icon"
              aria-label={pageKey === "landing" ? "Explore the Journey" : "Notifications"}
              onClick={() => go(pageKey === "landing" ? "journey" : "notifications")}
            >
              {pageKey === "landing" ? <Search size={17} /> : <Bell size={17} />}
            </Button>
            <Button
              variant="ghost"
              className="mr-icon"
              aria-label="My Circle"
              onClick={() => go("profile")}
            >
              <User size={17} />
            </Button>
          </div>
        </header>
      )}
      <main className={`mr-main ${navHidden ? "mr-no-nav" : ""}`} key={pageKey} onScroll={event => { if (pageKey === "landing") setLandingScrolled(event.currentTarget.scrollTop > 60); }}>
        {body}
        {(notice || member.error) && (
          <p className="mr-notice" role="status">
            {member.error || notice}
          </p>
        )}
      </main>
      {!navHidden && (
        <nav className="mr-nav" aria-label="Circle navigation">
          {(experience.nav?.tabs || [])
            .filter((tab) => !tab.hidden)
            .map((tab) => {
              const Icon = navIcons[tab.pageKey] || CircleHelp;
              const active =
                pageKey === tab.pageKey ||
                (tab.pageKey === "profile" &&
                  !["home", "journey", "videos", "live"].includes(pageKey));
              return (
                <Button
                  key={tab.id}
                  variant="ghost"
                  className={active ? "is-active" : ""}
                  onClick={() => go(tab.pageKey)}
                  aria-current={active ? "page" : undefined}
                >
                  <Icon size={19} />
                  <span>{t("nav." + tab.id, tab.label)}</span>
                </Button>
              );
            })}
        </nav>
      )}
      <Dialog open={join} onOpenChange={setJoin}>
        <DialogContent className="mr-login" aria-describedby="mr-login-description">
          <Monogram text={t("brand.monogram", "MR")} />
          <DialogTitle>{t("join.title", "Join My Circle")}</DialogTitle>
          <DialogDescription id="mr-login-description">
            {t(
              "join.subtitle",
              "Be part of the journey. Get exclusive content, updates, live events and more.",
            )}
          </DialogDescription>
          <label className="mr-preference">
            <Checkbox checked={consent} onCheckedChange={(c) => setConsent(c === true)} />
            <span>
              {t("join.consent", "I agree to the")}{" "}
              <Button
                variant="link"
                onClick={() => {
                  setJoin(false);
                  go("privacy");
                }}
              >
                Terms & Privacy
              </Button>
            </span>
          </label>
          <Button
            className="mr-provider mr-google"
            disabled={busy || !consent}
            onClick={() => void auth("google")}
          >
            <span aria-hidden="true">G</span>
            {t("join.google", "Continue with Google")}
          </Button>
          <Button
            className="mr-provider"
            disabled={busy || !consent}
            onClick={() => void auth("apple")}
          >
            <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
              <path d="M17 12c0-2 1.7-3.2 1.8-3.3-1-1.5-2.5-1.7-3-1.7-1.3-.1-2.5.8-3.1.8s-1.6-.8-2.6-.8C7.4 7 5.6 9.1 5.6 12c0 1.7.6 3.5 1.5 4.9.8 1.1 1.6 2.4 2.8 2.4 1.1 0 1.6-.7 3-.7s1.8.7 3 .7c1.2-.1 2-1.2 2.7-2.3.8-1.2 1.1-2.3 1.1-2.4-2.6-1-2.7-3.6-2.7-3.6zM15.3 5.5c.6-.8 1.1-1.8 1-2.9-1 .1-2.1.7-2.8 1.5-.6.7-1.2 1.8-1 2.8 1 .1 2.1-.6 2.8-1.4z" />
            </svg>
            {t("join.apple", "Continue with Apple")}
          </Button>
          {member.error && <p role="alert">{member.error}</p>}
        </DialogContent>
      </Dialog>
      <Dialog open={player} onOpenChange={setPlayer}>
        <DialogContent className="mr-player-modal">
          <DialogTitle>{t("watch.episode.title", EPISODE)}</DialogTitle>
          <DialogDescription>Health Is Wealth · PlayersTV</DialogDescription>
          <Suspense fallback={<p>Loading the official player…</p>}>
            <EpisodePlayer
              videoId={VIDEO_ID}
              start={watchedSeconds}
              onProgress={(seconds) => {
                if (member.userId && appSlug)
                  void save({ watch_progress: { ...watchProgress, [VIDEO_ID]: seconds } });
              }}
            />
          </Suspense>
          <p className="mr-muted">
            Playback is provided by the official PlayersTV YouTube channel.
          </p>
        </DialogContent>
      </Dialog>
    </div>
  );
}
function Monogram({ text }: { text: string }) {
  return <span className="mr-monogram">{text}</span>;
}
function SectionTitle({ title }: { title: string }) {
  return <h2 className="mr-section-title">{title}</h2>;
}
function ActionRow({
  icon,
  title,
  subtitle,
  onClick,
}: {
  icon: ReactNode;
  title: string;
  subtitle?: string;
  onClick: () => void;
}) {
  return (
    <Button variant="ghost" className="mr-action-row" onClick={onClick}>
      <span className="mr-row-icon">{icon}</span>
      <span>
        <strong>{title}</strong>
        {subtitle && <small>{subtitle}</small>}
      </span>
      <ChevronRight size={15} />
    </Button>
  );
}
function Empty({ icon, text }: { icon: ReactNode; text: string }) {
  return (
    <div className="mr-empty">
      {icon}
      <p>{text}</p>
    </div>
  );
}
function Community({
  slug,
  userId,
  requireSignIn,
}: {
  slug: string;
  userId: string | null;
  requireSignIn: () => void;
}) {
  const [posts, setPosts] = useState<
    { id: string; body: string; status: string; user_id: string }[]
  >([]);
  const [body, setBody] = useState("");
  const [notice, setNotice] = useState("");
  const load = async () => {
    if (!slug || !userId) return;
    const r = await supabase
      .from("circle_community_posts")
      .select("id,body,status,user_id")
      .eq("app_slug", slug)
      .order("created_at", { ascending: false });
    if (r.error) setNotice(r.error.message);
    else setPosts(r.data || []);
  };
  useEffect(() => {
    void load();
  }, [slug, userId]);
  return (
    <div className="mr-community">
      {!posts.length && <Empty icon={<Users />} text="Conversations begin with purpose." />}
      {posts.map((post) => (
        <article className="mr-post" key={post.id}>
          <small>
            {post.user_id === userId ? "Your post" : "Circle member"} ·{" "}
            {post.status === "pending" ? "Awaiting moderation" : "Approved"}
          </small>
          <p>{post.body}</p>
          <Button
            variant="ghost"
            className="mr-icon"
            aria-label="Report post"
            onClick={async () => {
              if (!userId) {
                requireSignIn();
                return;
              }
              const reason = window.prompt("Why are you reporting this post?");
              if (!reason) return;
              const r = await supabase
                .from("circle_reports")
                .insert({ user_id: userId, post_id: post.id, reason });
              setNotice(r.error ? r.error.message : "Report submitted for review.");
            }}
          >
            <Flag size={14} />
          </Button>
        </article>
      ))}
      <label className="mr-composer">
        Share a thought
        <textarea
          value={body}
          maxLength={2000}
          onChange={(e) => setBody(e.target.value)}
          placeholder="What small step are you taking today?"
        />
      </label>
      <Button
        className="mr-gold"
        onClick={async () => {
          if (!userId || !slug) {
            requireSignIn();
            return;
          }
          if (!body.trim()) return;
          const r = await supabase
            .from("circle_community_posts")
            .insert({ user_id: userId, app_slug: slug, body: body.trim(), status: "pending" });
          if (r.error) setNotice(r.error.message);
          else {
            setBody("");
            setNotice("Submitted for moderation.");
            await load();
          }
        }}
      >
        Submit for review
        <ArrowRight size={16} />
      </Button>
      {notice && (
        <p role="status" className="mr-notice">
          {notice}
        </p>
      )}
    </div>
  );
}
