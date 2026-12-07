import { createFileRoute } from "@tanstack/react-router";
import { DiscoverPage } from "@/components/fancircle/PremiumPages";
import { fanCircleHead } from "@/lib/fancircle/metadata";
export const Route = createFileRoute("/discover")({ head: () => fanCircleHead("Discover", "Explore public fan experiences and Player Circle Premium previews."), component: DiscoverPage });