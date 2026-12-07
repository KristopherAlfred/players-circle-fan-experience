import { createFileRoute } from "@tanstack/react-router";
import { MembershipPage } from "@/components/fancircle/PremiumPages";
import { fanCircleHead } from "@/lib/fancircle/metadata";
export const Route = createFileRoute("/membership")({ head: () => fanCircleHead("Player Circle membership", "Free FanCircle and premium Player Circle membership presentations. Enrollment Coming Soon."), component: MembershipPage });