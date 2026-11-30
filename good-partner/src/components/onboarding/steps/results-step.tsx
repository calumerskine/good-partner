import { useMemo, useRef, useState } from "react";
import { AccessibilityInfo, View } from "react-native";
import { Rise } from "@/components/animation";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import { useStepHud } from "@/components/onboarding/step-hud";
import { AlternativeRow, matchReason, ProgramHero } from "@/components/program/program-offer";
import { useStepMotion, useStepSettled } from "@/components/onboarding/step-motion";
import { useShelve } from "@/components/onboarding/use-shelve";
import { StateView } from "@/components/state-view";
import { QuestionCard } from "@/components/table/question-card";
import { ThemedText } from "@/components/themed-text";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { InlineNotice } from "@/components/ui/inline-notice";
import { ScoreRows } from "@/components/ui/score-rows";
import { Skeleton } from "@/components/ui/skeleton";
import { Copy } from "@/constants/copy";
import { useChrome } from "@/hooks/use-app-config";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { usePrograms } from "@/hooks/use-programs";
import { Colors } from "@/theme";
import { fill } from "@/utils/fill";
import { haptics } from "@/utils/haptics";
import type { ScoreBand } from "@/utils/sanity/types/app-config";
import type { ResultsStep } from "@/utils/sanity/types/onboarding";
import type { Program } from "@/utils/sanity/types/program";
import { calculateScores } from "@/utils/scoring/calculate-scores";
import { matchCoverage, programOffer, rankPrograms } from "@/utils/scoring/match-program";
import { weakestTwo } from "@/utils/scoring/weakest";
import type { StepScreenProps } from "../step-types";
import { SHELVED } from "../shelved";

function getScoreCopy(score: number, bands?: ScoreBand[]): string | undefined {
  return bands?.find((b) => score >= b.min && score <= b.max)?.copy;
}

/**
 * "Your **curiosity** score suggests…": the score band's fragment after the
 * lowest dimension, its name set in the ink colour so it reads as the subject.
 * `fill` leaves the unknown `{dimension}` in place, which is what we split on.
 */
function ScoreSentence({
  template,
  dimension,
  copy,
}: {
  template: string;
  dimension: string;
  copy: string;
}) {
  const [lead, ...rest] = fill(template, { copy }).split("{dimension}");
  const name = dimension.toLowerCase();
  return (
    <ThemedText type="body" className="text-content-muted dark:text-content-muted-dark">
      {lead}
      {rest.length ? (
        <>
          <ThemedText type="body" className="font-gabarito-bold">
            {name}
          </ThemedText>
          {rest.join(name)}
        </>
      ) : null}
    </ThemedText>
  );
}

/** "Start here" beside the scores' overline: the star the two lowest rows carry. */
function StartHere({ label }: { label: string }) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  return (
    <View className="flex-row items-center gap-[5px]">
      <Icon name="star" size={13} color={Colors[scheme].accent} />
      <ThemedText className="text-[13px] leading-[16px] font-gabarito-semi-bold text-accent dark:text-accent-dark">
        {label}
      </ThemedText>
    </View>
  );
}

/** The scores' shape inside their card while the scores are recovered. */
function ScoresSkeleton() {
  return (
    <View className="gap-[12px]">
      <Skeleton className="h-[20px] w-[120px]" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <Skeleton key={i} className="h-[28px] w-full rounded-[14px]" />
      ))}
    </View>
  );
}

/**
 * Results, in two screens from one CMS step (`flattenSteps` splits it):
 *
 * - `scores` — the six scores in one card, the two lowest starred, the
 *   lowest one's reading under them; "See your program" in the footer, or
 *   "Continue" when the scores end the flow. No back icon: the quiz is
 *   finished.
 * - `program` — the recommended program as the navy anchor, and one other
 *   under "Or start with". The choice is made in the card or the row, which
 *   is the only way forward, so the step cannot advance without one: there is
 *   no footer.
 */
export function ResultsStepScreen({
  step,
  part,
  dimensions,
  answers,
  allQuestions,
  onAnswer,
  onNext,
  onCommit,
  onComplete,
  isFirst,
  isLast,
}: StepScreenProps) {
  const chrome = useChrome();
  // Last (a retake with a program), "Continue" saves the retake, as the
  // bridge's commit does: loading while it lands, and a failed save leaves the
  // player here with a notice and the button to try again.
  const [completing, setCompleting] = useState(false);
  const [failed, setFailed] = useState(false);
  // The program's deck is first seen here (`onboarding-arrivals-lab.html`):
  // landing on the program by advancing, its card backs slide out from under
  // the card once the pan has settled. Back to it, it is already there.
  const motion = useStepMotion();
  const settled = useStepSettled();
  const builds = motion !== null && motion.arrival === "advance" && !motion.reduced;
  const deck = !builds ? "rest" : settled ? "go" : "wait";
  // "Choose this program" shelves the card into the deck at the table edge.
  const shelveCard = useShelve();
  // The move follows the press by `shelve.panAt`: a second press in between
  // must not commit (and skip a step) again.
  const committing = useRef(false);
  const { data: programs, isLoading: programsLoading, isError: programsError, refetch } =
    usePrograms();
  const results: ResultsStep | undefined = step._type === "resultsStep" ? step : undefined;
  const isProgramPart = (part ?? step.part) === "program";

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
      // Ties break in config order, as `weakestTwo` breaks them below.
      order: dimensions.map((d) => d.id),
    });
  }, [dimensionScores, relationshipState, programs, dimensions]);

  const weakest = useMemo(
    () => (dimensionScores ? weakestTwo(dimensionScores, dimensions) : []),
    [dimensionScores, dimensions],
  );

  /** `shelve`: the best match's card goes to the deck (`toBridge`). */
  const choose = (program: Program, commit: boolean, shelve = false) => {
    // Carry recovered scores back into the answers, or completion writes a
    // profile with no dimension_scores and the spider graph comes up empty.
    if (!answers.dimensionScores && dimensionScores) {
      onAnswer("dimensionScores", dimensionScores);
    }
    onAnswer("selectedProgram", program);
    // Whether the best match's card went into the deck: only then does a back
    // to this screen bring it out again (the wizard's shelve carry).
    onAnswer(SHELVED, commit && shelve && !!onCommit);
    if (!commit || !onCommit) {
      onNext();
      return;
    }
    if (committing.current) return;
    committing.current = true;
    if (!shelve) {
      onCommit();
      return;
    }
    // The card leaves on the press, before the next screen is mounted, and
    // the camera follows (`toBridge`: the pan starts `shelve.panAt` in).
    shelveCard(onCommit);
  };

  // The heading may already end in punctuation; never print "..".
  const failure = `${chrome.genericError.heading.replace(/[.!?…]+$/, "")}. ${chrome.genericError.body}`;

  const handleComplete = async () => {
    if (completing) return;
    setCompleting(true);
    setFailed(false);
    try {
      await onComplete();
      // Not cleared on success: the wizard leaves this step.
    } catch {
      setCompleting(false);
      setFailed(true);
      haptics.warn();
      AccessibilityInfo.announceForAccessibility(failure);
    }
  };

  const r = Copy.results;
  useStepHud({
    // The scores close the quiz, so there is nothing to go back to from them.
    showBack: isProgramPart && !isFirst,
    showTray: false,
    // The scores card is drawn where the questions were: the tray's row stays
    // while the tray itself leaves, holding its tokens until they go.
    trayLeaves: !isProgramPart,
    night: false,
    footer:
      results && !isProgramPart && dimensionScores
        ? {
            // Last only in a retake with a program, which ends here.
            label: isLast ? chrome.continueCta : (results.seeProgramCta || r.seeProgramCta),
            state: completing ? "loading" : "ready",
            onPress: isLast ? () => void handleComplete() : onNext,
          }
        : null,
  });

  if (!results) return null;

  if (isProgramPart) {
    const lowest = { first: weakest[0]?.name ?? "", second: weakest[1]?.name ?? "" };
    const reasons = {
      weakest: results.matchReasonWeakest ?? r.matchReasonWeakest,
      fallback: results.matchReasonDefault ?? r.matchReasonDefault,
    };
    // Only what the user can start: eligible and unlocked. No completed programs
    // here — someone taking the quiz has finished none (Decision 7).
    const {
      best,
      alternatives: [alternative],
    } = programOffer(rankedPrograms);
    // How many of the two lowest the best match is built around (A5): a
    // thriving user can be offered a program that works neither. With no best
    // match there is no program to describe, so no subtitle.
    const coverage = best ? matchCoverage(best.program, weakest.map((w) => w.id)) : undefined;
    const matched = best
      ? weakest.find(
          (w) => w.id === best.program.primaryDimension || w.id === best.program.supportingDimension,
        )
      : undefined;
    const subtitle =
      coverage === "both"
        ? fill(results.programSubtitle ?? r.programSubtitle, lowest)
        : coverage === "one"
          ? fill(results.programSubtitleOne ?? r.programSubtitleOne, {
              dimension: matched?.name ?? "",
            })
          : coverage === "none"
            ? (results.programSubtitleNone ?? r.programSubtitleNone)
            : "";

    return (
      <ScreenShell>
        <Rise index={0}>
          <View className="gap-[8px]">
            <ThemedText type="display" accessibilityRole="header">
              {fill(results.programTitle ?? r.programTitle, lowest)}
            </ThemedText>
            {subtitle ? (
              <ThemedText type="body" className="text-content-muted dark:text-content-muted-dark">
                {subtitle}
              </ThemedText>
            ) : null}
          </View>
        </Rise>
        {programsError || (!programsLoading && !best) ? (
          <Rise index={1}>
            <Card>
              <StateView
                kind="error"
                heading={chrome.genericError.heading}
                body={chrome.genericError.body}
                action={{ label: chrome.retry, onPress: () => void refetch() }}
              />
            </Card>
          </Rise>
        ) : !best ? (
          <View className="gap-[24px]">
            <Skeleton className="h-[300px] w-full rounded-[22px]" />
            <Skeleton className="h-[72px] w-full rounded-[16px]" />
          </View>
        ) : (
          <>
            <Rise index={1}>
              <ProgramHero
                program={best.program}
                bestMatch={best.eligible}
                bestMatchLabel={results.bestMatchLabel ?? r.bestMatchLabel}
                reason={matchReason(best.program, dimensions, weakest, reasons)}
                chooseLabel={
                  results.programCards?.[0]?.ctaLabel ?? results.chooseCta ?? r.chooseCta
                }
                previewLabel={results.previewCta ?? r.previewCta}
                onChoose={() => choose(best.program, true, true)}
                onPreview={() => choose(best.program, false)}
                deck={deck}
              />
            </Rise>
            {alternative ? (
              <Rise index={2}>
                <View className="gap-[12px]">
                  <ThemedText
                    type="overline"
                    className="text-content-muted dark:text-content-muted-dark"
                  >
                    {results.alternativesLabel ?? r.alternativesLabel}
                  </ThemedText>
                  <AlternativeRow
                    program={alternative.program}
                    reason={matchReason(alternative.program, dimensions, weakest, reasons)}
                    onPress={() => choose(alternative.program, true)}
                    previewLabel={results.previewCta ?? r.previewCta}
                    onPreview={() => choose(alternative.program, false)}
                  />
                </View>
              </Rise>
            ) : null}
          </>
        )}
      </ScreenShell>
    );
  }

  const startHere = results.startHereLabel ?? r.startHereLabel;
  const lowIds = weakest.map((w) => w.id);
  const weakestCopy = weakest[0]
    ? getScoreCopy(
        weakest[0].score,
        dimensions.find((d) => d.id === weakest[0].id)?.scoreBands,
      )
    : undefined;
  const a11y = results.scoreA11yLabel ?? r.scoreA11yLabel;

  // "A card like any other" (`table-flow`): the scores are the quiz's last
  // card and rise in as the cards did, so the heading sits inside the card as
  // a question's does. Nothing inside rises: the card itself arrives.
  return (
    <ScreenShell>
      <QuestionCard>
        <View className="gap-[4px]">
          <ThemedText type="heading" accessibilityRole="header">
            {results.title}
          </ThemedText>
          {results.subtitle ? (
            <ThemedText type="caption" className="text-content-muted dark:text-content-muted-dark">
              {results.subtitle}
            </ThemedText>
          ) : null}
        </View>
      {dimensionScores ? (
          <View className="gap-[12px]">
            <View className="flex-row items-center justify-between gap-[12px]">
              <ThemedText
                type="overline"
                className="shrink text-content-muted dark:text-content-muted-dark"
              >
                {results.scoresLabel ?? r.scoresLabel}
              </ThemedText>
              {weakest.length === 2 ? <StartHere label={startHere} /> : null}
            </View>
            <ScoreRows
              // `results-reveal`: bars, numbers and the start-here rows arrive.
              reveal
              rows={dimensions.map((d) => ({
                id: d.id,
                name: d.name,
                score: dimensionScores[d.id] ?? 0,
                max: 100,
              }))}
              lowIds={weakest.length === 2 ? lowIds : []}
              a11yLabel={(row) => {
                const said = fill(a11y, { label: row.name, score: row.score, max: row.max });
                return lowIds.includes(row.id) ? `${said} ${startHere}` : said;
              }}
            />
            {weakest[0] && weakestCopy ? (
              <ScoreSentence
                template={results.scoreSentence ?? r.scoreSentence}
                dimension={weakest[0].name}
                copy={weakestCopy}
              />
            ) : null}
          </View>
      ) : (
        <View
          accessible
          accessibilityLabel={results.loadingLabel ?? r.loadingLabel}
        >
          <ScoresSkeleton />
        </View>
      )}
      </QuestionCard>
      {failed ? <InlineNotice message={failure} /> : null}
    </ScreenShell>
  );
}
