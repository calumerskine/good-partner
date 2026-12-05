import { createContext, use, useEffect, useRef, useState, type ReactNode } from "react";
import { AccessibilityInfo, Linking, ScrollView, View, type Text } from "react-native";
import { FullScreenFrame } from "@/components/shell/full-screen-frame";
import { Button } from "@/components/ui/button";
import { Link } from "@/components/ui/link";
import { Notice } from "@/components/ui/notice";
import { Skeleton, SkeletonGroup } from "@/components/ui/skeleton";
import { gaps } from "@/constants/copy-gaps/paywall";
import { useAppConfig } from "@/hooks/use-app-config";
import { useCopy } from "@/hooks/use-copy";
import { useEntitlements } from "@/hooks/use-entitlements";
import { useLoop } from "@/hooks/use-loop";
import { useNextOffer } from "@/hooks/use-next-offer";
import { useStore } from "@/hooks/use-store";
import { track } from "@/utils/analytics";
import type { PaywallVariant } from "@/utils/loop/types";
import { paywallModel } from "@/utils/paywall/model";
import { fillPrice, pricesFor } from "@/utils/paywall/prices";
import { isRevenueCatConfigured } from "@/utils/revenuecat";
import { PAYWALL } from "./motion";
import { OtherOptionsSheet } from "./other-options-sheet";
import { OverLayer } from "./over-layer";
import { BuyCaption } from "./parts";
import { PaywallBody, type LegalItem } from "./paywall-body";
import { usePaywallActions } from "./use-paywall-actions";

/** The gallery's door to a still with the other options sheet already up. Dev only. */
const StillCtx = createContext<{ otherOptions: boolean } | null>(null);
export function PaywallStill({ otherOptions, children }: { otherOptions: boolean; children: ReactNode }) {
  return <StillCtx value={{ otherOptions }}>{children}</StillCtx>;
}

const openUrl = (url: string) => {
  Linking.openURL(url).catch(() => undefined);
};

/**
 * The one paywall (13 §4.2): five variants over the store's current offering. In `full` it draws its own
 * `FullScreenFrame`; in `over` (the soft offer) its own scrim, panel and motion over a live Today. Everything it
 * shows is `paywallModel`'s. `onClose` only on a user's close (after the slide down in `over`); `onPurchased` once
 * per purchase or restore that added access, after customer info is refreshed; never both.
 */
export function PaywallScreen(p: {
  variant: PaywallVariant;
  presentation: "full" | "over";
  onClose(): void;
  onPurchased(): void;
}): ReactNode {
  const store = useStore();
  const loop = useLoop();
  const entitlements = useEntitlements();
  const next = useNextOffer();
  const copy = useCopy();
  const config = useAppConfig();
  const still = use(StillCtx);
  const [sheetOpen, setSheetOpen] = useState(still?.otherOptions ?? false);
  const [leaving, setLeaving] = useState(false);
  const headRef = useRef<Text>(null);
  const actions = usePaywallActions({
    variant: p.variant,
    onPurchased: p.onPurchased,
    leave: () => (p.presentation === "over" ? setLeaving(true) : p.onClose()),
  });

  const P = copy.paywall;
  const run = loop.run;
  const programId = run?.programId ?? null;
  const rec = p.variant === "upgrade" && next.recommended ? next.recommended : null;
  const recommended = rec ? { programId: rec.program.programId, name: rec.program.name, reason: rec.reason } : null;
  const pricesFinished = pricesFor({ snapshot: store.snapshot, oneShotProgram: programId });
  const model = paywallModel({
    variant: p.variant,
    copy: P,
    offer: store,
    pricesFinished,
    pricesNext: pricesFor({ snapshot: store.snapshot, oneShotProgram: recommended?.programId ?? null }),
    programId,
    programName: loop.program?.name ?? null,
    done: run?.completions.length ?? 0,
    holdsOneShot: programId !== null && entitlements.programs.includes(programId),
    next: recommended,
  });

  // `paywall_viewed`, once, when the store has answered.
  const viewed = useRef(false);
  useEffect(() => {
    if (viewed.current || store.status === "loading") return;
    viewed.current = true;
    track("paywall_viewed", {
      variant: p.variant,
      presentation: p.presentation,
      offering: store.offeringId,
      status: store.status,
    });
  }, [store.status, store.offeringId, p.variant, p.presentation]);

  // The screen reader lands on the headline, after the frame has placed its focus on the close button.
  useEffect(() => {
    const timer = setTimeout(() => {
      if (headRef.current) AccessibilityInfo.sendAccessibilityEvent(headRef.current, "focus");
    }, PAYWALL.focusAfterMs);
    return () => clearTimeout(timer);
  }, []);

  const busy = actions.busy;
  const L = P.legal;
  const legal: LegalItem[] = [];
  if (isRevenueCatConfigured)
    legal.push({ key: "restore", label: L.restore, onPress: () => void actions.restore(), dim: busy === "restore" });
  if (L.termsUrl) legal.push({ key: "terms", label: L.terms, onPress: () => openUrl(L.termsUrl) });
  if (L.privacyUrl) legal.push({ key: "privacy", label: L.privacy, onPress: () => openUrl(L.privacyUrl) });

  const dims = config.data?.dimensions;
  const chart = dims && loop.scores ? { dimensions: dims.map((d) => ({ id: d.id, name: d.name })), scores: loop.scores } : null;

  const body = (
    <PaywallBody
      model={model}
      headRef={headRef}
      chart={chart}
      lines={{
        loading: P.store.loading,
        noOfferingTitle: P.store.noOfferingTitle,
        noOfferingBody: P.store.noOfferingBody,
        otherOptions: P.body.otherOptions,
      }}
      legal={legal}
      busy={busy}
      onBuy={(target, which) => {
        void actions.buy(target, which);
      }}
      onOtherOptions={() => {
        actions.clearNotice();
        setSheetOpen(true);
      }}
    />
  );

  const main = model.main;
  const foot = (
    <View className="gap-[10px]">
      <Notice text={sheetOpen ? "" : actions.notice} />
      {main ? (
        <Button
          haptic="press"
          loading={busy === "main"}
          disabled={model.status === "loading" || (busy !== null && busy !== "main")}
          onPress={() => {
            void actions.buy(main.target, "main");
          }}
        >
          {main.label}
        </Button>
      ) : null}
      {model.status === "loading" ? (
        <SkeletonGroup label={P.store.loading} className="items-center pt-[4px]">
          <Skeleton className="h-[18px] w-[200px]" />
        </SkeletonGroup>
      ) : model.caption ? (
        <BuyCaption text={model.caption} />
      ) : null}
      {model.status === "none" ? (
        <View className="items-center gap-[4px]">
          {isRevenueCatConfigured ? (
            <Button onPress={() => store.refetch()} disabled={store.refetching}>
              {copy.chrome.retryCta}
            </Button>
          ) : null}
          <Link tone="quiet" onPress={actions.close}>
            {P.store.noOfferingCta}
          </Link>
        </View>
      ) : null}
      {model.dismiss ? (
        <View className="items-center">
          <Link tone="quiet" onPress={actions.close}>
            {model.dismiss}
          </Link>
        </View>
      ) : null}
    </View>
  );

  const sheet = model.otherOptions ? (
    <OtherOptionsSheet
      open={sheetOpen}
      onClose={() => setSheetOpen(false)}
      title={P.body.otherOptions}
      priceLine={fillPrice(gaps.monthlyPrice, pricesFinished)}
      cta={P.body.cta}
      notice={sheetOpen ? actions.notice : ""}
      busy={busy === "monthly"}
      disabled={busy !== null && busy !== "monthly"}
      onBuy={() => {
        void actions.buy({ kind: "monthly" }, "monthly").then((bought) => {
          if (bought) setSheetOpen(false);
        });
      }}
    />
  ) : null;

  if (p.presentation === "over")
    return (
      <OverLayer
        leaving={leaving}
        onLeft={p.onClose}
        onClose={actions.close}
        closeLabel={copy.chrome.closeCta}
        closeDisabled={busy !== null}
        footer={foot}
        sheet={sheet}
      >
        {body}
      </OverLayer>
    );

  return (
    <View className="flex-1">
      <FullScreenFrame onClose={actions.close} footer={foot}>
        <ScrollView className="flex-1" contentContainerClassName="px-5 pb-6 pt-2">
          {body}
        </ScrollView>
      </FullScreenFrame>
      {sheet}
    </View>
  );
}
