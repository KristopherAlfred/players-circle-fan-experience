import { createFileRoute, Link } from "@tanstack/react-router";
import { PlayersCircleAthletePage } from "@/components/fancircle/PlayersCircleHome";
import { athleteById } from "@/lib/fancircle/playersCircleAthletes";
import { fanCircleHead } from "@/lib/fancircle/metadata";

export const Route = createFileRoute("/player-circle_/athletes/$id")({
  head: ({ params }) => { const athlete = athleteById(params.id); return fanCircleHead(athlete ? `${athlete.name} · Players Circle` : "Athlete unavailable", athlete ? `Players Circle event previews with ${athlete.name} inside FanCircle.` : "Explore Players Circle athletes inside FanCircle."); },
  component: AthletePage,
});
function AthletePage() {
  const { id } = Route.useParams(); const athlete = athleteById(id);
  if (!athlete) return <section className="fc-section"><h1>Athlete unavailable</h1><p>This athlete isn't part of Players Circle yet.</p><Link to="/player-circle">Back to Players Circle</Link></section>;
  return <PlayersCircleAthletePage athlete={athlete} />;
}
