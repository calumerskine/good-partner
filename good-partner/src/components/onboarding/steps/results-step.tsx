import { useMemo, useRef } from "react";
import { View } from "react-native";
import { Rise } from "@/components/animation";
import { ProgramMeta } from "@/components/onboarding/program-meta";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import { useStepHud } from "@/components/onboarding/step-hud";
import { useStepMotion } from "@/components/onboarding/step-motion";
import { StateView } from "@/components/state-view";
import { CarrySlot, useCarryOut } from "@/components/stage/carry";
import { Deck, PROGRAM_SLOT, useDeckRect } from "@/components/table/deck";
import { QuestionCard } from "@/components/table/question-card";
import { ThemedText } from "@/components/themed-text";
import { BestMatchTag } from "@/components/ui/best-match-tag";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DimensionToken } from "@/components/ui/dimension-token";
import { Icon } from "@/components/ui/icon";
import { Ledge } from "@/components/ui/ledge";
import { NavyCard } from "@/components/ui/navy";
import { ScoreRows } from "@/components/ui/score-rows";
import { Skeleton } from "@/components/ui/skeleton";
import { Copy } from "@/constants/copy";
import { Motion } from "@/constants/motion";
import { useChrome } from "@/hooks/use-app-config";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { usePrograms } from "@/hooks/use-programs";
import { Colors } from "@/theme";
import { fill } from "@/utils/fill";
import type { AppDimension, ScoreBand } from "@/utils/sanity/types/app-config";
import type { ResultsStep } from "@/utils/sanity/types/onboarding";
import type { Program } from "@/utils/sanity/types/program";
import { calculateScores } from "@/utils/scoring/calculate-scores";
import { rankPrograms } from "@/utils/scoring/match-program";
import { weakestTwo } from "@/utils/scoring/weakest";
import type { StepScreenProps } from "../step-types";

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
 * The recommended program: the screen's one navy anchor (spec §1.2), with the
 * best-match tab on its top edge, the two dimensions it works, its name and
 * why, its length, and the choice.
 */
function ProgramHero({
  program,
  bestMatch,
  bestMatchLabel,
  reason,
  chooseLabel,
  previewLabel,
  onChoose,
  onPreview,
}: {
  program: Program;
  bestMatch: boolean;
  bestMatchLabel: string;
  reason: string;
  chooseLabel: string;
  previewLabel: string;
  /** Commits: on past the overview, the card shelved into the deck. */
  onChoose: () => void;
  /** The program overview, then the account from there. */
  onPreview: () => void;
}) {
  const card = (
      <NavyCard>
        {/* The tab sits on the card's top edge; this keeps the tokens clear of it. */}
        <View className="gap-[12px] pt-[8px]">
          {/* Where the two lowest scores land when they travel from the
              scores (`table-flow`), and leave from on the way back. */}
          <View className="flex-row gap-[6px]">
            {[program.primaryDimension, program.supportingDimension].map((id, i) => (
              <CarrySlot
                key={`${id}-${i}`}
                name={`tok:${id}`}
                render={() => <DimensionToken dimensionId={id} size={30} />}
              >
                <DimensionToken dimensionId={id} size={30} />
              </CarrySlot>
            ))}
          </View>
          <View className="gap-[4px]">
            <ThemedText type="heading">{program.name}</ThemedText>
            <ThemedText type="body" className="text-navy-muted dark:text-navy-muted-dark">
              {reason}
            </ThemedText>
          </View>
          <ProgramMeta program={program} />
          <View className="mt-[4px] gap-[4px]">
            <Button variant="filled" intent="primary" onPress={onChoose}>
              {chooseLabel}
            </Button>
            <Button variant="text" intent="neutral" haptic="none" onPress={onPreview}>
              {previewLabel}
            </Button>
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
  return (
    <CarrySlot name={PROGRAM_SLOT} render={() => hero}>
      {hero}
    </CarrySlot>
  );
}

/** Another program, as a row that presses straight through to it (`altRow`). */
function AlternativeRow({
  program,
  reason,
  onPress,
}: {
  program: Program;
  reason: string;
  onPress: () => void;
}) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  return (
    <Ledge
      onPress={onPress}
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
      <Icon name="chev" size={20} color={Colors[scheme].contentMuted} />
    </Ledge>
  );
}

/**
 * Results, in two screens from one CMS step (`flattenSteps` splits it):
 *
 * - `scores` — the six scores in one card, the two lowest starred, the
 *   lowest one's reading under them; "See your program" in the footer. No
 *   back icon: the quiz is finished.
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
  isFirst,
}: StepScreenProps) {
  const chrome = useChrome();
  // The quiz's deck: the scores card is drawn from it, and goes back to it.
  const deckRef = useRef<View>(null);
  // Drawn as the sealed note's envelope goes into the same deck (§6.6): the
  // deck takes one and gives one, giving as it takes the envelope.
  const motion = useStepMotion();
  const give =
    motion?.role === "in" && motion.exchange === true && !motion.reduced
      ? { t: motion.t, at: Motion.note.exchange.giveAt }
      : undefined;
  // "Choose this program" shelves the card into the deck at the table edge.
  const carryOut = useCarryOut();
  const deckRect = useDeckRect();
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
    return rankPrograms({ dimensionScores, relationshipState, programs });
  }, [dimensionScores, relationshipState, programs]);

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
    const S = Motion.table.shelve;
    void carryOut({
      name: PROGRAM_SLOT,
      to: deckRect,
      ms: S.ms,
      lift: S.lift,
      turn: [0, S.turn],
      back: [0, 1],
      holdMs: S.panAt + Motion.camera.pan.ms - S.ms,
    });
    setTimeout(onCommit, S.panAt);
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
            label: results.seeProgramCta || r.seeProgramCta,
            state: "ready",
            onPress: onNext,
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
    const [best, alternative] = rankedPrograms;
    const subtitle = fill(results.programSubtitle ?? r.programSubtitle, lowest);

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

  // "Drawn like any card" (`table-flow`): the scores are the quiz's last card,
  // dealt from the same deck, so the heading sits inside the card as a
  // question's does. Nothing inside rises: the card itself arrives.
  return (
    <ScreenShell deck={<Deck count={1} anchorRef={deckRef} give={give} />}>
      <QuestionCard deckRef={deckRef}>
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
    </ScreenShell>
  );
}
