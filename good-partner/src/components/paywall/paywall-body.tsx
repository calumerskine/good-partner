import type { Ref } from "react";
import { View, type Text } from "react-native";
import { ThemedText } from "@/components/themed-text";
import type { DimensionId, Scores } from "@/types/domain";
import type { BuyTarget, PaywallModel } from "@/utils/paywall/model";
import { Baseline, GatedLink, LegalRow, MathsBox, OfferHead, OneShotLine, PlanCard, ProgramChip, QuoteCard } from "./parts";
import type { Busy } from "./use-paywall-actions";

/** `external`: the press opens a URL (terms, privacy), announced as a link; else an action (restore), a button. */
export type LegalItem = { key: string; label: string; onPress(): void; dim?: boolean; external?: boolean };

/**
 * A `PaywallModel`'s body, blocks 1 to 8 top to bottom (13 §4.2, the lab's `paywall(s, d)`). It draws what the
 * model holds and decides nothing; with no offering a quiet panel stands where blocks 3 to 7 would be.
 */
export function PaywallBody({
  model,
  headRef,
  chart,
  lines,
  legal,
  busy,
  onBuy,
  onOtherOptions,
}: {
  model: PaywallModel;
  headRef?: Ref<Text>;
  chart: { dimensions: { id: DimensionId; name: string }[]; scores: Scores } | null;
  lines: { loading: string; noOfferingTitle: string; noOfferingBody: string | null };
  legal: LegalItem[];
  busy: Busy;
  onBuy(target: BuyTarget, which: "oneShot"): void;
  onOtherOptions(): void;
}) {
  const { about, plan, oneShot } = model;
  return (
    <View className="gap-[20px]">
      <OfferHead headline={model.head.headline} subhead={model.head.subhead} line={model.head.line} headRef={headRef} />
      {about?.kind === "chip" ? <ProgramChip name={about.name} line={about.line} stage={about.stage} /> : null}
      {about?.kind === "baseline" ? (
        <Baseline eyebrow={about.eyebrow} title={about.title} body={about.body} chart={chart} />
      ) : null}
      {model.mathsBox ? <MathsBox text={model.mathsBox} /> : null}
      {plan ? (
        <PlanCard
          badge={plan.badge}
          price={plan.price}
          note={plan.note}
          bullets={plan.bullets}
          loadingLabel={lines.loading}
        />
      ) : null}
      {oneShot ? (
        <OneShotLine
          label={oneShot.label}
          note={oneShot.note}
          onPress={() => onBuy(oneShot.target, "oneShot")}
          disabled={busy !== null && busy !== "oneShot"}
          loading={busy === "oneShot"}
        />
      ) : null}
      {model.quotes.length > 0 ? (
        <View className="gap-[12px]">
          {model.quotes.map((q, i) => (
            <QuoteCard key={i} quote={q.quote} attribution={q.attribution} />
          ))}
        </View>
      ) : null}
      {model.otherOptions ? (
        <View className="items-center">
          <GatedLink label={model.otherOptions.title} onPress={onOtherOptions} disabled={busy !== null} />
        </View>
      ) : null}
      {model.status === "none" ? (
        <View className="gap-[4px] rounded-[20px] bg-card px-[18px] py-[16px] dark:bg-card-dark">
          <ThemedText type="label">{lines.noOfferingTitle}</ThemedText>
          {lines.noOfferingBody ? <ThemedText type="meta">{lines.noOfferingBody}</ThemedText> : null}
        </View>
      ) : null}
      <LegalRow items={legal} disabled={busy !== null} />
    </View>
  );
}
