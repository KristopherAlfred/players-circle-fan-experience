import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import { FanAppRuntime } from "@/pages/FanAppPublicPage";
import { DEFAULT_EXPERIENCE_CONFIG } from "@/lib/experienceConfig";
import { applyExperienceTemplate } from "@/lib/experienceTemplates";
import { PLAYERSTV_TEMPLATE } from "@/lib/playersTvTemplate";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Players Circle — The fan app for a bigger game" },
      { name: "description", content: "Follow your favorite athletes, exclusive content, a global fan community and athlete-hosted events." },
      { property: "og:title", content: "Players Circle — The fan app for a bigger game" },
      { property: "og:description", content: "Follow your favorite athletes, exclusive content, a global fan community and athlete-hosted events." },
    ],
  }),
  component: PlayersCircleHome,
});

/** The Players Circle fan app (PlayersTV experience) — the only fan app in this project. */
function PlayersCircleHome() {
  const experience = useMemo(() => applyExperienceTemplate(DEFAULT_EXPERIENCE_CONFIG, PLAYERSTV_TEMPLATE), []);
  return <FanAppRuntime experience={experience} athleteId={null} appSlug="players-circle" />;
}
