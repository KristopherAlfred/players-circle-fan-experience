import { useEffect, useSyncExternalStore } from "react";
import { feel, companion, say, useCompanion } from "@/lib/fancircle/ai/companion";
import { loadTeamGame, nextLook, quietFor, teamUpdate } from "@/lib/fancircle/ai/favoriteTeam";
import type { ScoreGame } from "@/lib/fancircle/scores";
import { teamById } from "@/lib/fancircle/teamCatalog";

type Seen = { teamId: string | null; game: ScoreGame | undefined; status: "off" | "loading" | "ready" | "error" };
const NONE: Seen = { teamId: null, game: undefined, status: "off" };
let seen = NONE; const listeners = new Set<() => void>();
const put = (next: Seen) => { seen = next; listeners.forEach(fn => fn()); };
/** The favourite team's game today, shared by every part of the companion. */
export const useTeamGame = () => useSyncExternalStore(fn => { listeners.add(fn); return () => { listeners.delete(fn); }; }, () => seen, () => NONE);

/** Follows the favourite team while FanCircle is open and in view. Mounted once, by the companion layer. */
export function useFollowTeam() {
  const { prefs: { teamId } } = useCompanion();
  useEffect(() => {
    const team = teamId ? teamById(teamId) : undefined; if (!team) { put(NONE); return; }
    let on = true, timer: ReturnType<typeof setTimeout> | undefined, spokeAt = 0, busy = false; put({ teamId: team.id, game: undefined, status: "loading" });
    const look = async () => {
      if (!on || busy) return; clearTimeout(timer); if (document.hidden) return; busy = true; let wait = 120_000;
      try {
        const game = await loadTeamGame(team); if (!on) return;
        const news = teamUpdate(seen.game, game, team.name); put({ teamId: team.id, game, status: "ready" }); wait = nextLook(game);
        const c = companion();
        if (news && game && c.prefs.updates && (news.kind === "start" || news.kind === "final" || Date.now() - spokeAt >= quietFor(game.league))) {
          spokeAt = Date.now(); say(news.text, { league: game.league, id: game.eventId }, 9000); if (c.state === "idle") feel(news.mood, 3200);
        }
      } catch { if (on) put({ ...seen, status: "error" }); }
      finally { busy = false; }
      if (on) timer = setTimeout(() => { void look(); }, wait);
    };
    const back = () => { if (!document.hidden) void look(); };
    void look(); document.addEventListener("visibilitychange", back);
    return () => { on = false; clearTimeout(timer); document.removeEventListener("visibilitychange", back); };
  }, [teamId]);
}
