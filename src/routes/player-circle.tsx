import { createFileRoute } from "@tanstack/react-router";
import { PlayerCirclePage } from "@/components/fancircle/PremiumPages";
import { fanCircleHead } from "@/lib/fancircle/metadata";
export const Route = createFileRoute("/player-circle")({ head: () => fanCircleHead("Player Circle Premium", "Original athlete-led experience previews inside FanCircle. Membership Coming Soon."), component: PlayerCirclePage });