import { useEffect, type RefObject } from "react";
import { View, type ViewStyle } from "react-native";
import Animated, { type AnimatedStyle } from "react-native-reanimated";
import { useDeal } from "@/components/table/use-deal";
import { objectType, ThemedText } from "@/components/themed-text";
import { Button } from "@/components/ui/button";
import { Link, LinkRow } from "@/components/ui/link";
import { Notice } from "@/components/ui/notice";
import { useAppConfig } from "@/hooks/use-app-config";
import { useCopy } from "@/hooks/use-copy";
import { haptics } from "@/utils/haptics";
import { actionMeta } from "@/utils/content/format";
import { fill } from "@/utils/fill";
import { clockOf } from "@/utils/loop/time";
import type { TodayView } from "@/utils/loop/types";
import type { Action } from "@/utils/sanity/types/action";
import { ActionCard } from "./action-card";
import { ClosedCard } from "./closed-card";
import { TodayMotion } from "./motion";
import { riseIn, toCorner } from "./rise";
import { sourcesLine } from "./source-forms";
import { cardControls, type DealKind } from "./today-screen";
import type { TodayFlow } from "./use-today-flow";

export type CardView = Extract<TodayView, { kind: "card" }>;

/** The card's deal, as the region chose it when the card first showed (07 §4.4). */
export type DealtAs = { id: string; kind: DealKind };

/**
 * Today with an action to do (07 §4.3), under the header: the carried-over line and the card, or the closed card. The
 * action card is keyed on its deal, so a new card is a new deal; the corner piece it flies from outlives it.
 */
export function CardContent({
  view,
  action,
  flow,
  dealt,
  deckRef,
  onDealStart,
  onFlying,
  beatStyle,
}: {
  view: CardView;
  action: Action;
  flow: TodayFlow;
  dealt: DealtAs | null;
  deckRef: RefObject<View | null>;
  onDealStart(kind: DealKind): void;
  onFlying(on: boolean): void;
  beatStyle?: AnimatedStyle<ViewStyle>;
}) {
  const copy = useCopy();
  const t = copy.today;
  const carried = cardControls({
    state: view.state,
    carried: view.carried,
    swapShown: false,
    remindShown: false,
  }).above;
  return (
    <>
      {carried ? (
        <ThemedText className={objectType.aboveLine}>
          {t.position.carriedOver}
        </ThemedText>
      ) : null}
      {view.state === "closed" ? (
        // I did it after all lifts the closed card too, and holds it at the gate.
        <Animated.View style={beatStyle}>
          <ClosedCard
            title={action.title}
            line={t.states.closed}
            meta={actionMeta(copy, action)}
            intensity={action.intensity}
            intensityLabel={copy.chrome.effortLabels[action.intensity]}
          />
        </Animated.View>
      ) : dealt ? (
        <DealtCard
          key={dealt.id}
          kind={dealt.kind}
          view={view}
          action={action}
          flow={flow}
          deckRef={deckRef}
          onDealStart={onDealStart}
          onFlying={onFlying}
          beatStyle={beatStyle}
        />
      ) : null}
    </>
  );
}

/** The card body's pinned controls (07 §4.3): the notice, the main button, the quiet links. */
export function CardFooter({
  view,
  flow,
  swap,
  rise,
  onDidIt,
  didItBusy,
}: {
  view: CardView;
  flow: TodayFlow;
  swap: { shown: boolean; left: number };
  /** The controls rise this long after the deal starts; null when nothing is dealt. */
  rise: number | null;
  onDidIt(): void;
  didItBusy: boolean;
}) {
  const t = useCopy().today;
  const controls = cardControls({
    state: view.state,
    carried: view.carried,
    swapShown: swap.shown,
    remindShown: flow.when.remindShown,
  });
  return (
    <Animated.View
      entering={
        rise === null ? undefined : riseIn(rise, TodayMotion.controls.ms)
      }
      // The lab's `.r1phone .foot`: 4 apart, 6 more under a notice.
      className="gap-[4px]"
    >
      {flow.notice ? (
        <View className="mb-[6px]">
          <Notice text={flow.notice} />
        </View>
      ) : null}
      {controls.main === "imOnIt" ? (
        <Button
          onPress={flow.imOnIt}
          intent="primary"
          loading={flow.busy === "onIt"}
        >
          {t.states.imOnIt}
        </Button>
      ) : null}
      {controls.main === "didIt" ? (
        <Button
          onPress={onDidIt}
          intent="success"
          haptic="press"
          loading={didItBusy}
        >
          {t.states.didIt}
        </Button>
      ) : null}
      <LinkRow>
        {controls.links.map((l) =>
          l === "remindMe" ? (
            <Link key={l} tone="quiet" onPress={flow.remindMe}>
              {t.states.remindMe}
            </Link>
          ) : l === "notToday" ? (
            <Link key={l} tone="quiet" onPress={flow.notToday}>
              {t.states.notToday}
            </Link>
          ) : l === "swap" ? (
            <Link key={l} tone="quiet" onPress={flow.openSwap}>
              {fill(t.swap.link, { n: swap.left })}
            </Link>
          ) : (
            <Link key={l} tone="quiet" onPress={onDidIt}>
              {t.states.didItAfterAll}
            </Link>
          ),
        )}
      </LinkRow>
    </Animated.View>
  );
}

/** The action card as one deal. */
function DealtCard({
  kind,
  view,
  action,
  flow,
  deckRef,
  onDealStart,
  onFlying,
  beatStyle,
}: {
  kind: DealKind;
  view: CardView;
  action: Action;
  flow: TodayFlow;
  deckRef: RefObject<View | null>;
  onDealStart(kind: DealKind): void;
  onFlying(on: boolean): void;
  beatStyle?: AnimatedStyle<ViewStyle>;
}) {
  const copy = useCopy();
  const t = copy.today;
  const config = useAppConfig();
  const deal = useDeal(kind, {
    deckRef,
    onStart: () => onDealStart(kind),
    onContact: () => {
      if (kind === "oneMore") haptics.tap();
    },
  });
  // The flight opens the scroll view's clip.
  const playing = deal.playing;
  useEffect(() => {
    onFlying(playing);
  }, [playing, onFlying]);

  const dimensionName =
    config.data?.dimensions.find((d) => d.id === action.dimension)?.name ?? "";
  const sources = sourcesLine(action.sources.join("; "), {
    line: "{source}",
    more: t.card.sourcesMore,
  });
  return (
    <Animated.View exiting={flow.swapping ? toCorner : undefined}>
      <ActionCard
        title={action.title}
        body={action.description}
        why={action.rationale}
        sources={sources}
        dimensionId={action.dimension}
        dimensionName={dimensionName}
        meta={actionMeta(copy, action)}
        intensity={action.intensity}
        intensityLabel={copy.chrome.effortLabels[action.intensity]}
        active={
          view.state === "active"
            ? {
                badge: t.states.activeBadge,
                reminder:
                  view.remindAt === null
                    ? null
                    : fill(t.states.reminderSet, {
                        time: clockOf(view.remindAt),
                      }),
              }
            : null
        }
        flipped={flow.flipped}
        onFlip={flow.flip}
        hints={{
          front: t.card.flipHint,
          back: t.card.backHint,
          backHead: dimensionName
            ? fill(copy.today.card.backHead, {
                hint: t.card.flipHint,
                dimension: dimensionName,
              })
            : t.card.flipHint,
        }}
        a11y={{
          front: fill(copy.today.card.frontA11y, { title: action.title }),
          back: copy.today.card.backA11y,
        }}
        deal={deal}
        beatStyle={beatStyle}
      />
    </Animated.View>
  );
}
