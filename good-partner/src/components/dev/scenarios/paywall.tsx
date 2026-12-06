import type { ReactNode } from "react";
import { View } from "react-native";
import { PaywallScreen, PaywallStill } from "@/components/paywall/paywall-screen";
import { TodayRegion } from "@/components/today/today-region";
import { StoreOverride } from "@/hooks/use-store";
import type { Entitlements, PaywallVariant } from "@/utils/loop/types";
import { FAKE_STORE } from "@/utils/paywall/fake-store";
import type { FixtureContent } from "../fixtures";
import type { FixtureName, FixtureSpec, Scenario } from "../scenario";

const noop = () => {};

type Store = keyof typeof FAKE_STORE | "loading";

/** The paywall full screen over a stand-in store (13 §8). */
function paywall(variant: PaywallVariant, store: Store, o: { over?: boolean; otherOptions?: boolean } = {}) {
  return function render(): ReactNode {
    const screen = (
      <PaywallScreen variant={variant} presentation={o.over ? "over" : "full"} onClose={noop} onPurchased={noop} />
    );
    return (
      <StoreOverride value={store === "loading" ? null : FAKE_STORE[store]} status={store === "loading" ? "loading" : undefined}>
        {o.otherOptions ? <PaywallStill otherOptions>{screen}</PaywallStill> : screen}
      </StoreOverride>
    );
  };
}

/** The soft offer as it rises over the Done card it was raised on. */
function softOverToday(): ReactNode {
  return (
    <View className="flex-1">
      <TodayRegion fresh={false} onArrived={noop} />
      {paywall("soft", "launchOnly", { over: true })()}
    </View>
  );
}

const at = (name: FixtureName, patch: Partial<FixtureSpec>) => ({ name, patch });
const FREE: Entitlements = { loading: false, premium: false, programs: [], everPurchased: false };
/** The fixture's program (2) bought on its own. */
const ONE_SHOT: Entitlements = { ...FREE, programs: [2], everPurchased: true };
/** Rulings §0.3: "lapsed at 20" is `finished` with nothing held and something once bought. */
const LAPSED: Entitlements = { ...FREE, everPurchased: true };

/** Action 1's Done card, as the lab's soft still. */
const SOFT = at("done", { done: 1, today: 1 });
const RETURNING = at("locked", { paywallSeenDaysAgo: 3 });
const FINISHED_ONE_SHOT = at("finished", { entitlements: ONE_SHOT });
const FINISHED_LAPSED = at("finished", { entitlements: LAPSED });

/** Two stand-ins, so the quotes block's place and weight can be judged; the CMS list holds none yet. */
const STAND_IN_QUOTES = [
  { quote: "A real beta tester's words go here, with their consent. (Stand-in)", attribution: "First name, how long together" },
  { quote: "A second one, from someone who did the program on their own. (Stand-in)", attribution: "First name, their situation" },
];
const withQuotes = (c: FixtureContent): FixtureContent => ({
  ...c,
  copy: { ...c.copy, paywall: { ...c.copy.paywall, body: { ...c.copy.paywall.body, quotes: STAND_IN_QUOTES } } },
});

export const scenarios: Scenario[] = [
  // The lab's `paywall` group: one per variant.
  { id: "paywall.soft", group: "paywall", label: "Soft offer, as a screen", fixture: SOFT, bare: true, render: paywall("soft", "launchOnly") },
  { id: "paywall.launch", group: "paywall", label: "Launch pricing", fixture: "stageOneDoneFree", bare: true, render: paywall("launch", "launchOnly") },
  {
    id: "paywall.standard",
    group: "paywall",
    label: "Standard pricing",
    fixture: "stageOneDoneFree",
    bare: true,
    render: paywall("standard", "standardOnly"),
  },
  { id: "paywall.return", group: "paywall", label: "Return", fixture: RETURNING, bare: true, render: paywall("return", "launchOnly") },
  {
    id: "paywall.upgrade",
    group: "paywall",
    label: "Upgrade, with the one-shot credited",
    fixture: FINISHED_ONE_SHOT,
    bare: true,
    render: paywall("upgrade", "withUpgrade"),
  },
  // The lab's `waiting` group: the blocks that wait on a decision, switched on or off.
  {
    id: "paywall.standard · quotes and other options",
    group: "waiting",
    label: "Standard, with stand-in quotes and a monthly package",
    fixture: "stageOneDoneFree",
    content: withQuotes,
    bare: true,
    render: paywall("standard", "withMonthly"),
  },
  {
    id: "paywall.upgrade · no credit package",
    group: "waiting",
    label: "Upgrade, one program bought, no upgrade package",
    fixture: FINISHED_ONE_SHOT,
    bare: true,
    render: paywall("upgrade", "standardOnly"),
  },
  {
    id: "paywall.upgrade · a lapsed subscriber",
    group: "waiting",
    label: "Upgrade, a lapsed subscriber",
    fixture: FINISHED_LAPSED,
    bare: true,
    render: paywall("upgrade", "standardOnly"),
  },
  // The same two renders under the lab's `endings` ids (Rulings §0.3).
  {
    id: "ending · one program bought",
    group: "endings",
    label: "After action 20, one program bought",
    fixture: FINISHED_ONE_SHOT,
    bare: true,
    render: paywall("upgrade", "standardOnly"),
  },
  {
    id: "ending · a lapsed subscriber",
    group: "endings",
    label: "After action 20, a lapsed subscriber",
    fixture: FINISHED_LAPSED,
    bare: true,
    render: paywall("upgrade", "standardOnly"),
  },
  // This slice's states.
  {
    id: "paywall.soft · over Today",
    group: "paywall",
    label: "Soft offer over the Done card (rest state)",
    fixture: SOFT,
    region: "today",
    render: softOverToday,
  },
  { id: "paywall.loading", group: "paywall", label: "Plans loading", fixture: "stageOneDoneFree", bare: true, render: paywall("launch", "loading") },
  { id: "paywall.none", group: "paywall", label: "No offering", fixture: "stageOneDoneFree", bare: true, render: paywall("launch", "none") },
  {
    id: "paywall.other-options",
    group: "paywall",
    label: "Other options sheet",
    fixture: "stageOneDoneFree",
    bare: true,
    render: paywall("standard", "withMonthly", { otherOptions: true }),
  },
];
