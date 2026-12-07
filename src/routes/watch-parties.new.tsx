import { createFileRoute } from "@tanstack/react-router";
import { WatchPartyOrganizerPage } from "@/components/fancircle/WatchPartyPages";
import { fanCircleHead } from "@/lib/fancircle/metadata";
export const Route = createFileRoute("/watch-parties/new")({ head: () => fanCircleHead("Plan a watch party", "Fan watch-party room request and organizer workflow design preview."), component: WatchPartyOrganizerPage });