import { createFileRoute } from "@tanstack/react-router";
import { TeamProfilePage } from "@/components/fancircle/TeamProfiles";
import { teamById } from "@/lib/fancircle/teamCatalog";
import { fanCircleHead } from "@/lib/fancircle/metadata";
type Search = { tab?: string };
export const Route = createFileRoute("/teams/$id")({
  validateSearch: (search: Record<string, unknown>): Search => ({ tab: typeof search['tab'] === "string" && ["Posts", "Events", "Communities", "Fans"].includes(search['tab']) ? search['tab'] : "Posts" }),
  head: ({ params }) => { const team = teamById(params.id); return fanCircleHead(team ? `${team.name} Fan Profile` : "Team unavailable", team ? `${team.name} fan conversations, events and communities on FanCircle. Fan space, not an official team account.` : "Explore supported team fan profiles on FanCircle."); },
  component: TeamPage,
});
function TeamPage() {
  const { id } = Route.useParams(); const { tab } = Route.useSearch(); const navigate = Route.useNavigate();
  return <TeamProfilePage key={id} id={id} tab={tab ?? "Posts"} onTabChange={value => { void navigate({ search: { tab: value }, resetScroll: false, replace: true }); }} />;
}