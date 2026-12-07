import { createFileRoute } from "@tanstack/react-router";
import { DiscoverPage } from "@/components/fancircle/PremiumPages";
import { fanCircleHead } from "@/lib/fancircle/metadata";
export const Route = createFileRoute("/discover")({ head: () => fanCircleHead("Discover Events", "Browse FanCircle events by calendar, search and map, with Players Circle exclusive previews."), component: DiscoverPage });