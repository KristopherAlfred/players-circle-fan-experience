import { createFileRoute } from "@tanstack/react-router";
import { MyDealsPage } from "@/components/fancircle/Deals";
import { readWalletTab, type WalletTab } from "@/lib/fancircle/offers";
import { fanCircleHead } from "@/lib/fancircle/metadata";

type Search = { tab?: WalletTab };
export const Route = createFileRoute("/my-deals")({
  validateSearch: (search: Record<string, unknown>): Search => { const tab = readWalletTab(search["tab"]); return tab === "Saved" ? {} : { tab }; },
  head: () => fanCircleHead("My Deals & Rewards", "Your saved restaurant deals and coupons on FanCircle."),
  component: MyDealsRoute,
});
function MyDealsRoute() {
  const { tab } = Route.useSearch(); const navigate = Route.useNavigate();
  return <MyDealsPage tab={tab ?? "Saved"} onTab={next => { void navigate({ search: next === "Saved" ? {} : { tab: next }, replace: true, resetScroll: false }); }} />;
}
