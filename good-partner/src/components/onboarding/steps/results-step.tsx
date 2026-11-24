import { FadeIn } from "@/components/animation";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import { ThemedText } from "@/components/themed-text";
import { Button } from "@/components/ui/button";
import { Section } from "@/components/ui/section";
import { Card } from "@/components/ui/card";
import { Motion } from "@/constants/motion";
import { usePrograms } from "@/hooks/use-programs";
import { programCounts } from "@/utils/program/program-length";
import type { AppDimension, ScoreBand } from "@/utils/sanity/types/app-config";
import type { Program } from "@/utils/sanity/types/program";
import { calculateScores } from "@/utils/scoring/calculate-scores";
import { rankPrograms } from "@/utils/scoring/match-program";
import { weakestTwo } from "@/utils/scoring/weakest";
import { useCallback, useMemo, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import type { StepScreenProps } from "../step-types";
import { useChrome } from "@/hooks/use-app-config";
import { Copy } from "@/constants/copy";
import { fill } from "@/utils/fill";

function LoadingSkeleton({ label }: { label: string }) {
  return (
    <View className="flex-1 items-center justify-center gap-4 p-6">
      <ActivityIndicator size="large" />
      <ThemedText
        type="overline"
        className="text-content-muted dark:text-content-muted-dark"
      >
        {label}
      </ThemedText>
    </View>
  );
}

function getScoreCopy(score: number, bands?: ScoreBand[]): string | undefined {
  return bands?.find((b) => score >= b.min && score <= b.max)?.copy;
}

/** Score bands read as sentence fragments ("suggests you're often…"). */
function scoreSentence(template: string, name: string, copy: string) {
  return fill(template, { dimension: name.toLowerCase(), copy });
}

/** One score, one line: name — rule — figure. */
function ScoreRow({
  label,
  score,
  maxScore = 100,
  a11yTemplate,
}: {
  label: string;
  score: number;
  maxScore?: number;
  /** Variables: {label}, {score}, {max}. */
  a11yTemplate: string;
}) {
  const pct = Math.min(score / maxScore, 1);
  return (
    <View
      className="flex-row items-center gap-4"
      accessible
      accessibilityRole="text"
      accessibilityLabel={fill(a11yTemplate, { label, score, max: maxScore })}
    >
      <ThemedText type="label" className="w-24">
        {label}
      </ThemedText>
      <View className="flex-1 h-0.5 bg-track dark:bg-track-dark overflow-hidden">
        <View
          className="h-full bg-accent dark:bg-accent-dark"
          style={{ width: `${pct * 100}%` }}
        />
      </View>
      {/* The denominator stays muted — the score is the figure, the scale is
          just the caption on it. */}
      <ThemedText type="ledgerNumber" className="w-[68px] text-right">
        {score}
        <ThemedText
          type="ledgerNumber"
          className="text-content-muted dark:text-content-muted-dark"
        >
          {" / "}
          {maxScore}
        </ThemedText>
      </ThemedText>
    </View>
  );
}

const nameOf = (dimensions: AppDimension[], id: string) =>
  dimensions.find((d) => d.id === id)?.name ?? id;

/** The one-line why, under a program's name. */
function matchReason(
  program: Program,
  dimensions: AppDimension[],
  weakest: { id: string }[],
  templates: { weakest: string; fallback: string },
) {
  const primary = nameOf(dimensions, program.primaryDimension);
  const supporting = nameOf(dimensions, program.supportingDimension);
  const hitsWeakest = weakest.some((w) => w.id === program.primaryDimension);
  return fill(hitsWeakest ? templates.weakest : templates.fallback, {
    primary,
    supporting,
  });
}

/** One recommended program. Boxed on purpose: this screen's job is comparing the best
 *  match against what else is on offer. The best match wears a lavender frame; the 2px
 *  comes out of the padding so nothing shifts. */
function ProgramCard({
  program,
  isBestMatch,
  tag,
  reason,
  length,
  cta,
  onPress,
}: {
  program: Program;
  isBestMatch: boolean;
  tag: string;
  reason: string;
  length: string;
  cta: string;
  onPress: (program: Program) => void;
}) {
  return (
    <Card
      className={
        isBestMatch
          ? "gap-4 border-[2px] border-action-face p-[16px] dark:border-action-face-dark"
          : "gap-4"
      }
    >
      <ThemedText
        type="overline"
        className={
          isBestMatch
            ? "text-accent dark:text-accent-dark"
            : "text-content-muted dark:text-content-muted-dark"
        }
      >
        {tag}
      </ThemedText>
      <View className="gap-2">
        <ThemedText
          type="subhead"
          className={
            isBestMatch
              ? undefined
              : "text-content-muted dark:text-content-muted-dark"
          }
        >
          {program.name}
        </ThemedText>
        <ThemedText
          type="caption"
          className="text-content-muted dark:text-content-muted-dark"
        >
          {reason}
        </ThemedText>
      </View>
      <ThemedText
        type="overline"
        className="text-content-muted dark:text-content-muted-dark"
      >
        {length}
      </ThemedText>
      <Button
        variant={isBestMatch ? "filled" : "text"}
        intent={isBestMatch ? "primary" : "neutral"}
        onPress={() => onPress(program)}
      >
        {cta}
      </Button>
    </Card>
  );
}

/**
 * "Presence (42) and Curiosity (38) are your lowest scores. **Reset** is…" —
 * CMS-authored, with the program name set in bold. `fill` leaves the unknown
 * `{program}` in place, which is what we split on.
 */
function WhereToStart({
  template,
  weakest,
  program,
}: {
  template: string;
  weakest: { name: string; score: number }[];
  program: string;
}) {
  const [lead, ...rest] = fill(template, {
    first: weakest[0].name,
    firstScore: weakest[0].score,
    second: weakest[1].name,
    secondScore: weakest[1].score,
  }).split("{program}");
  return (
    <ThemedText type="body">
      {lead}
      {rest.length ? (
        <>
          <ThemedText type="label">{program}</ThemedText>
          {rest.join(program)}
        </>
      ) : null}
    </ThemedText>
  );
}

export function ResultsStepScreen({
  step,
  dimensions,
  answers,
  allQuestions,
  onAnswer,
  onNext,
  onBack,
  isFirst,
  isLast,
}: StepScreenProps) {
  const chrome = useChrome();
  const [visible, setVisible] = useState(true);
  const { data: programs, isLoading: programsLoading } = usePrograms();

  // Every hook below must stay unconditional: `dimensionScores` can be absent
  // on the first render, so returning early before these would change the hook
  // count between renders and crash React.

  // The wizard computes these when leaving the last quiz question. Recomputing
  // is the recovery path for a session resumed from a SQLite row written before
  // that was saved correctly — otherwise this screen never leaves its skeleton.
  const dimensionScores = useMemo(() => {
    const saved = answers.dimensionScores as Record<string, number> | undefined;
    if (saved) return saved;
    const recomputed = calculateScores({
      questions: allQuestions,
      answers,
    }).dimensionScores;
    return Object.keys(recomputed).length > 0 ? recomputed : undefined;
  }, [answers, allQuestions]);

  const relationshipState = (answers.relationship_state as string) ?? "";
  const rankedPrograms = useMemo(() => {
    if (!dimensionScores || !programs || programs.length === 0) return [];
    return rankPrograms({
      dimensionScores,
      relationshipState,
      programs,
    });
  }, [dimensionScores, relationshipState, programs]);

  const weakest = useMemo(
    () => (dimensionScores ? weakestTwo(dimensionScores, dimensions) : []),
    [dimensionScores, dimensions],
  );

  const handleSelectProgram = useCallback(
    (program: Program) => {
      // Carry recovered scores back into the answers, or completion writes a
      // profile with no dimension_scores and the spider graph comes up empty.
      if (!answers.dimensionScores && dimensionScores) {
        onAnswer("dimensionScores", dimensionScores);
      }
      onAnswer("selectedProgram", program);
      setVisible(false);
      setTimeout(onNext, Motion.duration.base);
    },
    [answers.dimensionScores, dimensionScores, onAnswer, onNext],
  );

  const handleNext = useCallback(() => {
    setVisible(false);
    setTimeout(onNext, Motion.duration.base);
  }, [onNext]);

  const handleBack = useCallback(() => {
    if (!onBack) return;
    setVisible(false);
    setTimeout(onBack, Motion.duration.base);
  }, [onBack]);

  if (step._type !== "resultsStep") return null;
  const r = Copy.results;
  if (!dimensionScores)
    return <LoadingSkeleton label={step.loadingLabel ?? r.loadingLabel} />;
  const reasons = {
    weakest: step.matchReasonWeakest ?? r.matchReasonWeakest,
    fallback: step.matchReasonDefault ?? r.matchReasonDefault,
  };

  // Two, not three: the third card was a second identical "Alternative" that
  // only added scroll. Bump it back if the catalog ever justifies a shortlist.
  const topPrograms = rankedPrograms.slice(0, 2);
  const recommended = topPrograms[0]?.program;
  const weakestCopy = weakest[0]
    ? getScoreCopy(
        weakest[0].score,
        dimensions.find((d) => d.id === weakest[0].id)?.scoreBands,
      )
    : undefined;

  const isProgramPart = step.part === "program";
  const lowest = {
    first: weakest[0]?.name ?? "",
    second: weakest[1]?.name ?? "",
  };
  const title = isProgramPart
    ? fill(step.programTitle ?? r.programTitle, lowest)
    : step.title;
  const subtitle = isProgramPart
    ? fill(step.programSubtitle ?? r.programSubtitle, lowest)
    : step.subtitle;

  return (
    <ScreenShell
      onNext={handleNext}
      onBack={handleBack}
      isFirst={isFirst}
      isLast={isLast}
      nextLabel={isProgramPart ? undefined : (step.seeProgramCta ?? r.seeProgramCta)}
      controlsConfig={step.controlsConfig}
    >
      <FadeIn visible={visible}>
        <ThemedText type="display">{title}</ThemedText>
      </FadeIn>
      {subtitle ? (
        <FadeIn visible={visible} delay={Motion.stagger.base}>
          <ThemedText
            type="body"
            className="text-content-muted dark:text-content-muted-dark"
          >
            {subtitle}
          </ThemedText>
        </FadeIn>
      ) : null}

      {isProgramPart ? (
        <FadeIn visible={visible} delay={Motion.stagger.base * (subtitle ? 2 : 1)}>
          {programsLoading ? (
            <ActivityIndicator />
          ) : (
            <View className="gap-6 pt-6">
              {topPrograms.slice(0, 1).map(({ program, eligible }) => (
                <ProgramCard
                  key={program._id}
                  program={program}
                  isBestMatch={eligible}
                  tag={eligible ? (step.bestMatchLabel ?? r.bestMatchLabel) : (step.alternativeLabel ?? r.alternativeLabel)}
                  reason={matchReason(program, dimensions, weakest, reasons)}
                  length={fill(chrome.programLength, programCounts(program))}
                  cta={step.programCards?.[0]?.ctaLabel ?? (eligible ? (step.chooseCta ?? r.chooseCta) : (step.previewCta ?? r.previewCta))}
                  onPress={handleSelectProgram}
                />
              ))}
              {topPrograms.length > 1 ? (
                <Section
                  label={step.alternativesLabel ?? r.alternativesLabel}
                  className="gap-4"
                >
                  {topPrograms.slice(1).map(({ program }, i) => (
                    <ProgramCard
                      key={program._id}
                      program={program}
                      isBestMatch={false}
                      tag={step.alternativeLabel ?? r.alternativeLabel}
                      reason={matchReason(program, dimensions, weakest, reasons)}
                      length={fill(chrome.programLength, programCounts(program))}
                      cta={step.programCards?.[i + 1]?.ctaLabel ?? (step.previewCta ?? r.previewCta)}
                      onPress={handleSelectProgram}
                    />
                  ))}
                </Section>
              ) : null}
            </View>
          )}
        </FadeIn>
      ) : (
        <>
      {/* Scores and their reading are one block, not two competing ones. */}
      <FadeIn
        visible={visible}
        delay={Motion.stagger.base * (subtitle ? 2 : 1)}
      >
        <Section label={step.scoresLabel ?? r.scoresLabel} className="gap-4 pt-6">
          <View className="gap-4">
            {dimensions.map((d) => (
              <ScoreRow
                key={d.id}
                label={d.name}
                score={dimensionScores[d.id] ?? 0}
                a11yTemplate={step.scoreA11yLabel ?? r.scoreA11yLabel}
              />
            ))}
          </View>

          {weakest.length === 2 && recommended ? (
            // Set as a note rather than a card: an accent rule down the side,
            // like the "why this matters" aside on Today's action.
            <View className="mt-6 gap-4 border-l-2 border-accent dark:border-accent-dark pl-4">
              <ThemedText
                type="overline"
                className="text-content-muted dark:text-content-muted-dark"
              >
                {step.whereToStartLabel ?? r.whereToStartLabel}
              </ThemedText>
              <WhereToStart
                template={step.whereToStartBody ?? r.whereToStartBody}
                weakest={weakest}
                program={recommended.name}
              />
              {weakestCopy ? (
                <ThemedText
                  type="caption"
                  className="text-content-muted dark:text-content-muted-dark"
                >
                  {scoreSentence(
                    step.scoreSentence ?? r.scoreSentence,
                    weakest[0].name,
                    weakestCopy,
                  )}
                </ThemedText>
              ) : null}
            </View>
          ) : null}
        </Section>
      </FadeIn>
        </>
      )}
    </ScreenShell>
  );
}
