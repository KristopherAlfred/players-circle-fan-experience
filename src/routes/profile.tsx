import { createFileRoute } from "@tanstack/react-router";
import { ProfilePage } from "@/components/fancircle/SocialPages";
import { fanCircleHead } from "@/lib/fancircle/metadata";
export const Route = createFileRoute("/profile")({ head: () => fanCircleHead("Your fan profile", "Your teams, fan communities and FanCircle profile."), component: ProfilePage });