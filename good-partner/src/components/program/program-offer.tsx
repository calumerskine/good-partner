import { useEffect, useState } from "react";
import { View } from "react-native";
import { ProgramMeta } from "@/components/onboarding/program-meta";
import { CarrySlot } from "@/components/stage/carry";
import { PROGRAM_SLOT } from "@/components/table/deck";
import { ThemedText } from "@/components/themed-text";
import { BestMatchTag } from "@/components/ui/best-match-tag";
import { Button } from "@/components/ui/button";
import { DimensionToken } from "@/components/ui/dimension-token";
import { Icon } from "@/components/ui/icon";
import { Ledge } from "@/components/ui/ledge";
import { NavyCard } from "@/components/ui/navy";
import { Spinner } from "@/components/ui/spinner";
import { Motion } from "@/constants/motion";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Colors } from "@/theme";
import { fill } from "@/utils/fill";
import type { AppDimension } from "@/utils/sanity/types/app-config";
import type { Program } from "@/utils/sanity/types/program";

/**
 * The pieces a program offer is drawn from: the quiz's results step and the
 * next-program screen both deal one best match (`ProgramHero`), a few other
 * programs (`AlternativeRow`), and, on the next-program screen, the ones a
 * lock still holds back (`LockedRow`).
 */

const nameOf = (dimensions: AppDimension[], id: string) =>
  dimensions.find((d) => d.id === id)?.name ?? id;

/**
 * The one-line why, under a program's name. `weakest` is lowest first: the
 * "your lowest score" template fires only when the program is built around the
 * very lowest, never the second lowest.
 */
export function matchReason(
  program: Program,
  dimensions: AppDimension[],
  weakest: { id: string }[],
  templates: { weakest: string; fallback: string },
) {
  const primary = nameOf(dimensions, program.primaryDimension);
  const supporting = nameOf(dimensions, program.supportingDimension);
  const hitsWeakest = weakest[0]?.id === program.primaryDimension;
  return fill(hitsWeakest ? templates.weakest : templates.fallback, {
    primary,
    supporting,
  });
}

/**
 * The recommended program: the screen's one navy anchor (spec §1.2), with the
 * best-match tab on its top edge, the two dimensions it works, its name and
 * why, its length, and the choice. Preview is drawn only when there is an
 * overview to open (`onPreview`).
 *
 * On the quiz's results the card and its two tokens are carried pieces
 * (`CarrySlot`s named `PROGRAM_SLOT` and `tok:<dimension>`): the tokens fly in
 * from the score rows and the card is shelved into the deck. `carry={false}`
 * draws the same card with no slots, for a screen nothing is carried to or
 * from (the next-program screen), so it can never be found by, or hidden for,
 * a carry of the same name elsewhere on the stage.
 */
export function ProgramHero({
  program,
  bestMatch,
  bestMatchLabel,
  reason,
  chooseLabel,
  previewLabel,
  onChoose,
  onPreview,
  loading = false,
  carry = true,
}: {
  program: Program;
  bestMatch: boolean;
  bestMatchLabel: string;
  reason: string;
  chooseLabel: string;
  previewLabel?: string;
  /** Commits: on past the overview, the card shelved into the deck. */
  onChoose: () => void;
  /** The program overview, then the account from there. Omitted → no Preview. */
  onPreview?: () => void;
  /** The choice is being written: the button shows its spinner and takes no press. */
  loading?: boolean;
  /** Register the card and its tokens as carried pieces. Default true. */
  carry?: boolean;
}) {
  const card = (
      <NavyCard>
        {/* The tab sits on the card's top edge; this keeps the tokens clear of it. */}
        <View className="gap-[12px] pt-[8px]">
          {/* Where the two lowest scores land when they travel from the
              scores (`table-flow`), and leave from on the way back. */}
          <View className="flex-row gap-[6px]">
            {[program.primaryDimension, program.supportingDimension].map((id, i) =>
              carry ? (
                <CarrySlot
                  key={`${id}-${i}`}
                  name={`tok:${id}`}
                  render={() => <DimensionToken dimensionId={id} size={30} />}
                >
                  <DimensionToken dimensionId={id} size={30} />
                </CarrySlot>
              ) : (
                <DimensionToken key={`${id}-${i}`} dimensionId={id} size={30} />
              ),
            )}
          </View>
          <View className="gap-[4px]">
            <ThemedText type="heading">{program.name}</ThemedText>
            <ThemedText type="body" className="text-navy-muted dark:text-navy-muted-dark">
              {reason}
            </ThemedText>
          </View>
          <ProgramMeta program={program} />
          <View className="mt-[4px] gap-[4px]">
            <Button variant="filled" intent="primary" loading={loading} onPress={onChoose}>
              {chooseLabel}
            </Button>
            {onPreview ? (
              <Button variant="text" intent="neutral" haptic="none" onPress={onPreview}>
                {previewLabel}
              </Button>
            ) : null}
          </View>
        </View>
      </NavyCard>
  );
  const hero = (
    <View className="pt-[8px]">
      {card}
      {bestMatch ? (
        <View pointerEvents="none" style={{ position: "absolute", top: -5, left: 18 }}>
          <BestMatchTag label={bestMatchLabel} />
        </View>
      ) : null}
    </View>
  );
  // Shelved into the deck when chosen (`toBridge`), tab and all, and back out on Back.
  if (!carry) return hero;
  return (
    <CarrySlot name={PROGRAM_SLOT} render={() => hero}>
      {hero}
    </CarrySlot>
  );
}

/**
 * Another program, as a row that presses straight through to it (`altRow`).
 * With `onPreview`, a Preview under it opens the program's overview first, as
 * the hero's does; the row itself still chooses.
 *
 * `loading` (opt-in; the next-program screen's start): the row's program is
 * being written. It takes no press and is announced busy, and after
 * `delay.spinner` — so a fast write does not flicker — a spinner takes the
 * chevron's place, as a button's spinner takes its label's.
 */
export function AlternativeRow({
  program,
  reason,
  onPress,
  loading = false,
  previewLabel,
  onPreview,
}: {
  program: Program;
  reason: string;
  onPress: () => void;
  loading?: boolean;
  previewLabel?: string;
  /** The program overview, then the account from there. Omitted → no Preview. */
  onPreview?: () => void;
}) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const [spinnerReady, setSpinnerReady] = useState(false);
  useEffect(() => {
    if (!loading) return;
    const timer = setTimeout(() => setSpinnerReady(true), Motion.delay.spinner);
    return () => {
      clearTimeout(timer);
      setSpinnerReady(false);
    };
  }, [loading]);
  const spinner = loading && spinnerReady;
  const row = (
    <Ledge
      onPress={onPress}
      // Held at rest like a disabled piece, but not faded: it is working.
      disabled={loading}
      faded={false}
      accessibilityState={{ busy: loading }}
      accessibilityLabel={`${program.name}. ${reason}`}
      faceClassName="flex-row items-center gap-[12px] px-[14px] py-[12px]"
    >
      <DimensionToken dimensionId={program.primaryDimension} size={36} />
      <View className="flex-1 gap-[4px]">
        <ThemedText type="label">{program.name}</ThemedText>
        <ThemedText type="caption" className="text-content-muted dark:text-content-muted-dark">
          {reason}
        </ThemedText>
      </View>
      {spinner ? (
        // The chevron's slot, so the row's text does not move.
        <View className="h-[20px] w-[20px] items-center justify-center">
          <Spinner color={Colors[scheme].contentMuted} />
        </View>
      ) : (
        <Icon name="chev" size={20} color={Colors[scheme].contentMuted} />
      )}
    </Ledge>
  );
  if (!onPreview) return row;
  return (
    <View className="gap-[4px]">
      {row}
      <View className="items-center">
        <Button
          variant="text"
          intent="neutral"
          haptic="none"
          onPress={onPreview}
        >
          {previewLabel}
        </Button>
      </View>
    </View>
  );
}

/**
 * A program a lock still holds back (`lockrow`): the alternative row's face,
 * muted, lying flat with no slab because it does not press, and a lock where
 * the chevron would be. `label` says what opens it.
 */
export function LockedRow({ program, label }: { program: Program; label: string }) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  return (
    <View
      accessible
      accessibilityLabel={`${program.name}. ${label}`}
      accessibilityState={{ disabled: true }}
      className="opacity-60"
      needsOffscreenAlphaCompositing
    >
      <Ledge faceClassName="flex-row items-center gap-[12px] px-[14px] py-[12px]">
        <DimensionToken dimensionId={program.primaryDimension} size={36} />
        <View className="flex-1 gap-[4px]">
          <ThemedText type="label">{program.name}</ThemedText>
          <ThemedText type="caption" className="text-content-muted dark:text-content-muted-dark">
            {label}
          </ThemedText>
        </View>
        <Icon name="lock" size={20} color={Colors[scheme].contentMuted} />
      </Ledge>
    </View>
  );
}
