import { createFileRoute } from "@tanstack/react-router";
import { RestaurantPreviewPage } from "@/components/fancircle/WatchPartyPages";
import { fanCircleHead } from "@/lib/fancircle/metadata";
export const Route = createFileRoute("/restaurant-preview")({ head: () => fanCircleHead("Restaurant approval preview", "Non-transactional restaurant approval screen for sample watch-party requests."), component: RestaurantPreviewPage });