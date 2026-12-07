import { createFileRoute } from "@tanstack/react-router";
import { CirclePage } from "@/components/fancircle/SocialPages";
import { fanCircleHead } from "@/lib/fancircle/metadata";
export const Route = createFileRoute("/circles/$id")({ head: () => fanCircleHead("Fan community", "Community conversations, fan events and shared game-day experiences."), component: Page });
function Page() { const { id } = Route.useParams(); return <CirclePage id={id} />; }