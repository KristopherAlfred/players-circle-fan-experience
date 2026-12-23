import { createFileRoute } from "@tanstack/react-router";
import { FanCircleAI } from "@/components/fancircle/ai/FanCircleAI";
import { fanCircleHead } from "@/lib/fancircle/metadata";
export const Route = createFileRoute("/ai")({ head: () => fanCircleHead("FanCircle AI", "Hey, fan. What's the game plan? Plan game day, find tickets, watch parties and your circle with one companion."), component: FanCircleAI });
