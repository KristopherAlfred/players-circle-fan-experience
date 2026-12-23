import { createFileRoute, redirect } from "@tanstack/react-router";

/** FanCircle opens straight into the logo intro, the setup on a first visit, and then the app. There is no separate landing page (owner request). */
export const Route = createFileRoute("/")({ beforeLoad: () => { throw redirect({ to: "/feed", replace: true }); } });
