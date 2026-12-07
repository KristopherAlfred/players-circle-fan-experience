import { createFileRoute } from "@tanstack/react-router";
import { PreservedExperiencePage } from "@/components/fancircle/PremiumPages";
import { fanCircleHead } from "@/lib/fancircle/metadata";
export const Route = createFileRoute("/player-circle_/experience")({ head: () => fanCircleHead("Original Player Circle experience", "Preserved Player Circle athlete experience design preview; no live member access."), component: PreservedExperiencePage });