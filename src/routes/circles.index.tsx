import { createFileRoute } from "@tanstack/react-router";
import { CirclesPage } from "@/components/fancircle/SocialPages";
import { fanCircleHead } from "@/lib/fancircle/metadata";
export const Route = createFileRoute("/circles/")({ head: () => fanCircleHead("Fan Circles", "Find fan communities for your teams, city and shared sports interests."), component: CirclesPage });