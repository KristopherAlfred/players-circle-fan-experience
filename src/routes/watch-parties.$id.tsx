import { createFileRoute } from "@tanstack/react-router";
import { WatchPartyPage } from "@/components/fancircle/WatchPartyPages";
import { fanCircleHead } from "@/lib/fancircle/metadata";
export const Route = createFileRoute("/watch-parties/$id")({ head: () => fanCircleHead("Fan watch party", "Public fan watch-party design preview. Venue booking and fan RSVP remain separate."), component: Page });
function Page() { const { id } = Route.useParams(); return <WatchPartyPage id={id} />; }