import { createFileRoute } from "@tanstack/react-router";
import { TeamDirectory } from "@/components/fancircle/TeamProfiles";
import { fanCircleHead } from "@/lib/fancircle/metadata";
type Search = { q?: string; league?: string; following?: boolean };
export const Route = createFileRoute("/teams/")({
  validateSearch: (search: Record<string, unknown>): Search => ({ q: typeof search['q'] === "string" ? search['q'] : "", league: typeof search['league'] === "string" ? search['league'] : "All", following: search['following'] === true || search['following'] === "true" }),
  head: () => fanCircleHead("Your Teams", "Explore sports team fan profiles across NFL, NBA, WNBA, MLB, NHL, college sports and soccer on FanCircle."),
  component: TeamsPage,
});
function TeamsPage() {
  const search = Route.useSearch(); const navigate = Route.useNavigate();
  return <TeamDirectory query={search.q ?? ""} league={search.league ?? "All"} following={search.following ?? false} onChange={values => { void navigate({ search: values, resetScroll: false, replace: true }); }} />;
}