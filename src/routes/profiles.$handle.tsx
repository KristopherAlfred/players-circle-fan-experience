import { createFileRoute } from "@tanstack/react-router";
import { ProfilePage } from "@/components/fancircle/SocialPages";
import { fanCircleHead } from "@/lib/fancircle/metadata";
export const Route = createFileRoute("/profiles/$handle")({ head: () => fanCircleHead("Fan profile", "Meet fans and explore their teams, communities and conversations."), component: Page });
function Page() { const { handle } = Route.useParams(); return <ProfilePage handle={handle} />; }