/**
 * __DEV__ gallery of the design system's primitives, drawn in every family,
 * state and size they come in — the place to judge a primitive on device
 * before any screen uses it. Opened from the UI capture list
 * (`primitives.all`). Dev-only copy: none of these strings ship.
 */
import { useEffect, useRef, useState } from "react";
import { Platform, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { OptionRow } from "@/components/onboarding/inputs/option-row";
import { NumberInput } from "@/components/onboarding/inputs/number-input";
import { TextInput } from "@/components/onboarding/inputs/text-input";
import { StateView } from "@/components/state-view";
import { ThemedText } from "@/components/themed-text";
import { AppleButton } from "@/components/ui/apple-button";
import { Button } from "@/components/ui/button";
import { Board } from "@/components/ui/board";
import { Card } from "@/components/ui/card";
import { DayNumeral } from "@/components/ui/day-numeral";
import { CardBack } from "@/components/table/card-back";
import { QuestionCard } from "@/components/table/question-card";
import { actionTags } from "@/utils/action/action-tags";
import { DealtCard } from "@/components/ui/dealt-card";
import { HistoryList } from "@/components/ui/history-list";
import { KeptCard } from "@/components/ui/kept-card";
import { StatTiles } from "@/components/ui/stat-tiles";
import { StreakPiece } from "@/components/ui/streak-piece";
import { Tile } from "@/components/ui/tile";
import { Tray } from "@/components/ui/tray";
import { WeekTrack } from "@/components/ui/week-track";
import { BestMatchTag } from "@/components/ui/best-match-tag";
import { DimensionLabel, DimensionToken } from "@/components/ui/dimension-token";
import { DimensionTile } from "@/components/ui/dimension-tile";
import { EffortMeter } from "@/components/ui/effort-meter";
import { ScoreRows } from "@/components/ui/score-rows";
import { GoogleButton } from "@/components/ui/google-button";
import { IconButton } from "@/components/ui/icon-button";
import { Ledge } from "@/components/ui/ledge";
import { Link } from "@/components/ui/link";
import { NavyCard, NavyScreen } from "@/components/ui/navy";
import { Pill } from "@/components/ui/pill";
import { Section } from "@/components/ui/section";
import type { TileState } from "@/utils/program/tile-state";
import { Skeleton } from "@/components/ui/skeleton";
import { FAMILY, FamilyNames } from "@/utils/theme/family";

const THREE_LINES =
  "Put your phone in another room for dinner tonight, and tell them why before you sit down, so the quiet reads as a gift.";
/** Exactly 60 characters. */
const SIXTY = "Ask what made them laugh today and then hear the whole story";

const INTENTS = ["primary", "success", "destructive", "neutral"] as const;
const VARIANTS = ["filled", "outline", "text"] as const;

/** A button that loads for `ms` after a press, so `button-loading` can be felt:
 *  under `Motion.delay.spinner` nothing shows, over it the spinner replaces the label. */
function LoadingDemo({ ms, label }: { ms: number; label: string }) {
  const [loading, setLoading] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  return (
    <Button
      loading={loading}
      onPress={() => {
        setLoading(true);
        timer.current = setTimeout(() => setLoading(false), ms);
      }}
    >
      {label}
    </Button>
  );
}

/** A Ledge piece with the same face the pill wears, for the wrap-row repro. */
function Chip({
  label,
  onPress,
  className,
}: {
  label: string;
  onPress?: () => void;
  className?: string;
}) {
  return (
    <Ledge
      radius="pill"
      depth="sm"
      fit
      onPress={onPress}
      className={className}
      faceClassName="flex-row items-center gap-[6px] px-[14px] py-[8px]"
    >
      <ThemedText type="label">{label}</ThemedText>
    </Ledge>
  );
}

/** Each row is followed by a caption: if the row doubled in height, the caption
 *  sits a whole line lower than it should. */
function WrapRepro() {
  const none = () => {};
  const more = (
    <>
      <Chip label="Morning" onPress={none} />
      <Chip label="Lunch" onPress={none} />
      <Chip label="Evening" onPress={none} />
      <Chip label="Late" onPress={none} />
    </>
  );
  return (
    <View className="gap-1">
      <ThemedText type="caption">A · static self-start, wraps</ThemedText>
      <View className="flex-row flex-wrap gap-2">
        <Chip label="Static" className="self-start" />
        {more}
      </View>
      <ThemedText type="caption">B · pressable self-start, wraps</ThemedText>
      <View className="flex-row flex-wrap gap-2">
        <Chip label="self-start" onPress={none} className="self-start" />
        {more}
      </View>
      <ThemedText type="caption">C · row items-start, wraps</ThemedText>
      <View className="flex-row flex-wrap items-start gap-2">
        <Chip label="Static" />
        {more}
      </View>
      <ThemedText type="caption">D · plain wrap (control)</ThemedText>
      <View className="flex-row flex-wrap gap-2">
        <Chip label="Static" />
        {more}
      </View>
      <ThemedText type="caption">End of the repro</ThemedText>
    </View>
  );
}

/** A white `Card` and a neutral `Ledge` on the navy ground: both are light
 *  surfaces, so their text and links read as ink, not as the navy ink. */
function WhiteOnNavy() {
  return (
    <NavyScreen className="flex-none gap-4 rounded-[20px] p-[18px]">
      <ThemedText type="label">Text on the ground</ThemedText>
      <Card>
        <ThemedText type="label">A white Card on navy</ThemedText>
        <ThemedText type="caption" className="mt-1">
          Ink on white, not white on white.
        </ThemedText>
        <Link onPress={() => {}}>A link inside the card</Link>
      </Card>
      <Ledge radius="card" faceClassName="p-[14px]">
        <ThemedText type="label">A neutral Ledge on navy</ThemedText>
      </Ledge>
      <Ledge
        radius="card"
        onNavy
        faceClassName="flex-row items-center gap-3 border-navy-track bg-navy-2 p-[14px] dark:border-navy-track-dark dark:bg-navy-2-dark"
      >
        <DimensionToken dimensionId="resilience" size={36} />
        {/* `shrink`: a Text in a row does not shrink by default in RN, so a long
            label ran past the face's right padding on a narrow screen. */}
        <ThemedText type="label" className="shrink">
          A navy-faced Ledge: rim and navy ink
        </ThemedText>
      </Ledge>
    </NavyScreen>
  );
}

const DIMENSION_IDS = [
  "presence",
  "expression",
  "initiative",
  "resilience",
  "curiosity",
  "reliability",
] as const;
const SCORE_ROWS = DIMENSION_IDS.map((id, i) => ({
  id,
  name: id[0].toUpperCase() + id.slice(1),
  score: [72, 41, 88, 35, 64, 57][i],
  max: 100,
}));

function TokenRows() {
  return (
    <View className="gap-3">
      {[28, 36, 44].map((size) => (
        <View key={size} className="flex-row flex-wrap items-center gap-[10px]">
          {DIMENSION_IDS.map((id) => (
            <DimensionToken key={id} dimensionId={id} size={size} />
          ))}
          <DimensionToken dimensionId="not-a-dimension" size={size} />
          <DimensionToken dimensionId={null} size={size} label="3" />
        </View>
      ))}
    </View>
  );
}

/** Task 9: the dimension pieces, each on paper and on navy. */
function DimensionPieces() {
  return (
    <>
      <ThemedText type="subhead" className="mt-10">
        Dimension pieces
      </ThemedText>

      <Heading>Tokens · 28, 36, 44 · six, an unknown id, a week number</Heading>
      <TokenRows />
      <ThemedText type="caption" className="mb-2 mt-4 text-content-muted dark:text-content-muted-dark">
        On navy (every token wears the white rim)
      </ThemedText>
      <NavyScreen className="flex-none rounded-[20px] p-[18px]">
        <TokenRows />
      </NavyScreen>

      <Heading>Labels</Heading>
      <View className="flex-row flex-wrap gap-x-4 gap-y-2">
        {DIMENSION_IDS.map((id) => (
          <DimensionLabel key={id} dimensionId={id} name={id[0].toUpperCase() + id.slice(1)} />
        ))}
        <DimensionLabel dimensionId="nope" name="Unknown" />
        <DimensionLabel dimensionId="presence" name="   " />
      </View>

      <Heading>Tiles · 92 and 196</Heading>
      <View className="flex-row flex-wrap gap-3">
        {DIMENSION_IDS.map((id) => (
          <DimensionTile key={id} dimensionId={id} size={92} />
        ))}
      </View>
      <View className="mt-3 flex-row flex-wrap gap-3">
        {DIMENSION_IDS.map((id) => (
          <DimensionTile key={id} dimensionId={id} size={196} />
        ))}
      </View>

      <Heading>Effort · easy, moderate, vulnerable</Heading>
      <View className="gap-3">
        <EffortMeter level="easy" label="Easy" />
        <EffortMeter level="moderate" label="Moderate" />
        <EffortMeter level="vulnerable" label="Vulnerable" />
      </View>
      <NavyScreen className="mt-3 flex-none gap-3 rounded-[20px] p-[18px]">
        <EffortMeter level="easy" label="Easy" />
        <EffortMeter level="moderate" label="Moderate" />
        <EffortMeter level="vulnerable" label="Vulnerable" />
      </NavyScreen>

      <Heading>Best match · on the edge of a card, and on navy</Heading>
      <View className="mt-4">
        <Card className="pt-[22px]">
          <View className="absolute left-[18px] top-[-17px]">
            <BestMatchTag label="Best match" />
          </View>
          <ThemedText type="label">A program card</ThemedText>
        </Card>
      </View>
      <NavyCard className="mt-6">
        <View className="absolute left-[0px] top-[-33px]">
          <BestMatchTag label="Best match" />
        </View>
        <ThemedText type="label">Chosen for you</ThemedText>
      </NavyCard>

      <Heading>Score rows · two to start with</Heading>
      <Card>
        <ScoreRows
          rows={SCORE_ROWS}
          lowIds={["expression", "resilience"]}
          a11yLabel={(r) => `${r.name}: ${r.score} of ${r.max}`}
        />
      </Card>
      <NavyScreen className="mt-3 flex-none rounded-[20px] p-[18px]">
        <ScoreRows
          rows={SCORE_ROWS}
          lowIds={["expression", "resilience"]}
          a11yLabel={(r) => `${r.name}: ${r.score} of ${r.max}`}
        />
      </NavyScreen>
    </>
  );
}

function Heading({ children }: { children: string }) {
  return (
    <ThemedText
      type="overline"
      className="mb-3 mt-8 text-content-muted dark:text-content-muted-dark"
    >
      {children}
    </ThemedText>
  );
}

const TILE_STATES: { state: TileState; pressable: boolean; caption: string }[] = [
  { state: "kept", pressable: true, caption: "kept" },
  { state: "kept", pressable: false, caption: "static" },
  { state: "just", pressable: true, caption: "just" },
  { state: "today", pressable: false, caption: "today" },
  { state: "next", pressable: false, caption: "next" },
  { state: "future", pressable: false, caption: "future" },
];

const tileLabel = (day: number, state: TileState) => `Day ${day}, ${state}`;
const weekLabel = (week: number) => `W${week}`;

/** Every state at one size: a kept tile that presses and one that does not,
 *  then the rest. Faces share a floor whether or not a slab is under them. */
function TileStatesRow({ size, press }: { size: "track" | "board"; press: (name: string) => () => void }) {
  return (
    <View className="flex-row items-end gap-[10px]">
      {TILE_STATES.map(({ state, pressable, caption }, i) => (
        <View key={caption} className="flex-1">
          <Tile
            day={i + 1}
            state={state}
            size={size}
            accessibilityLabel={tileLabel(i + 1, state)}
            onPress={pressable ? press(`tile ${size} ${caption}`) : undefined}
          />
        </View>
      ))}
    </View>
  );
}

function Muted({ children }: { children: string }) {
  return (
    <ThemedText type="caption" className="mb-2 mt-4 text-content-muted dark:text-content-muted-dark">
      {children}
    </ThemedText>
  );
}

const ACTION = {
  title: "Put the phones away at dinner",
  body: "Leave them in another room, and say why before you sit down, so the quiet reads as a gift.",
  why: "Attention is the thing they can feel. Ten phone-free minutes tells them they are the most interesting thing in the room.",
};

const TAGS = actionTags(
  { estimatedMinutes: 5, momentTag: "conversation", intensityLevel: "vulnerable" },
  {
    minutesUnit: "min",
    moments: { solo: "On your own", presence: "Together", conversation: "A conversation" },
    effort: { easy: "Easy", moderate: "Moderate", vulnerable: "Vulnerable" },
  },
);

const NAMES: Record<string, string> = Object.fromEntries(
  DIMENSION_IDS.map((id) => [id, id[0].toUpperCase() + id.slice(1)]),
);

function DealtPair({ id, press }: { id: string | null; press: (name: string) => () => void }) {
  return (
    <View className="gap-6">
      <DealtCard
        dimensionId={id}
        dimensionName={id ? NAMES[id] : ""}
        {...ACTION}
        tags={TAGS}
        flipped={false}
        onFlip={press(`dealt front ${id ?? "none"}`)}
        hintFront="Why this works"
        hintBack="Back to the action"
      />
      <DealtCard
        dimensionId={id}
        dimensionName={id ? NAMES[id] : ""}
        {...ACTION}
        sources="From Gottman & DeClaire (2001) +2"
        tags={TAGS}
        flipped
        onFlip={press(`dealt back ${id ?? "none"}`)}
        hintFront="Why this works"
        hintBack="Back to the action"
      />
    </View>
  );
}

/** One card that flips on tap, to feel the swap and check the card holds its height. */
function FlipDemo() {
  const [flipped, setFlipped] = useState(false);
  return (
    <DealtCard
      dimensionId="resilience"
      dimensionName="Resilience"
      {...ACTION}
      tags={TAGS}
      flipped={flipped}
      onFlip={() => setFlipped((f) => !f)}
      hintFront="Why this works"
      hintBack="Back to the action"
    />
  );
}

/** The tray's sockets: config order, as the app's config serves them. */
const TRAY_DIMS = DIMENSION_IDS.map((id) => ({ id, name: id[0].toUpperCase() + id.slice(1) }));

function TrayRow({ filled, now }: { filled: number; now: number | null }) {
  return (
    <View className="flex-row items-center gap-[14px]">
      <IconButton name="back" accessibilityLabel="Back" onPress={() => {}} />
      <Tray
        tray={{ filled, now, landing: null }}
        dimensions={TRAY_DIMS}
        leaving={false}
        a11yLabel={`${filled} of 6 rounds done`}
      />
    </View>
  );
}

/** Before round 1, then round 1 to 6, then full: the live tray steps through these. */
const TRAY_STOPS = [
  { filled: 0, now: null },
  ...TRAY_DIMS.map((_, i) => ({ filled: i, now: i })),
  { filled: TRAY_DIMS.length, now: null },
];

function Trays() {
  const [stop, setStop] = useState(1);
  const at = TRAY_STOPS[stop];
  return (
    <View className="gap-4">
      <TrayRow filled={0} now={null} />
      <TrayRow filled={0} now={0} />
      <TrayRow filled={3} now={3} />
      <TrayRow filled={6} now={null} />
      <TrayRow filled={at.filled} now={at.now} />
      <View className="flex-row gap-3">
        <Button variant="outline" onPress={() => setStop((n) => Math.max(0, n - 1))}>
          Back a round
        </Button>
        <Button
          variant="outline"
          onPress={() => setStop((n) => Math.min(TRAY_STOPS.length - 1, n + 1))}
        >
          Next round
        </Button>
      </View>
    </View>
  );
}

const HISTORY = [
  { key: "7", day: 7, number: "07", title: "Put the phones away at dinner", feel: "Easy" },
  { key: "6", day: 6, number: "06", title: "Say the thing you keep meaning to say", feel: "Hard" },
  { key: "5", day: 5, number: "05", title: "Ask what made them laugh today and then hear the whole story", feel: "Good" },
];

/** Task 10: the day's pieces. */
function DayPieces({ press }: { press: (name: string) => () => void }) {
  return (
    <>
      <ThemedText type="subhead" className="mt-10">
        Day pieces
      </ThemedText>

      <Heading>Tiles · track (56), kept pressable and static, just, today, next, future</Heading>
      <TileStatesRow size="track" press={press} />
      <Heading>Tiles · board (44)</Heading>
      <TileStatesRow size="board" press={press} />
      <Muted>On navy (the flat states read navy-track, the ring turns white)</Muted>
      <NavyScreen className="flex-none gap-6 rounded-[20px] p-[18px]">
        <TileStatesRow size="track" press={press} />
        <TileStatesRow size="board" press={press} />
      </NavyScreen>

      <Heading>Week track · day 1, day 3, day 5 kept</Heading>
      <View className="gap-8">
        <WeekTrack
          day={1}
          keptToday={false}
          caption="Week 1 · Showing up"
          tileLabel={tileLabel}
          totalDays={20}
        />
        <WeekTrack
          day={3}
          keptToday={false}
          caption="Week 1 · Showing up"
          tileLabel={tileLabel}
          onPressKept={(d) => press(`track kept ${d}`)()}
        />
        <WeekTrack
          day={5}
          keptToday
          caption="Week 1 · Showing up"
          tileLabel={tileLabel}
          onPressKept={(d) => press(`track kept ${d}`)()}
        />
        <WeekTrack day={7} keptToday={false} caption="Week 2 · Asking" tileLabel={tileLabel} />
      </View>
      <Muted>On navy</Muted>
      <NavyScreen className="flex-none gap-8 rounded-[20px] p-[18px]">
        <WeekTrack day={3} keptToday={false} caption="Week 1 · Showing up" tileLabel={tileLabel} />
        <WeekTrack day={9} keptToday caption="Week 2 · Asking" tileLabel={tileLabel} />
      </NavyScreen>

      <Heading>Board · day 12, and all kept (day 21)</Heading>
      <Board
        day={12}
        keptToday={false}
        totalDays={20}
        tileLabel={tileLabel}
        weekLabel={weekLabel}
        onPressKept={(d) => press(`board kept ${d}`)()}
      />
      <NavyScreen className="mt-4 flex-none gap-6 rounded-[20px] p-[18px]">
        <Board day={12} keptToday tileLabel={tileLabel} weekLabel={weekLabel} totalDays={20} />
        <Board day={21} keptToday={false} tileLabel={tileLabel} weekLabel={weekLabel} totalDays={20} />
      </NavyScreen>

      <Heading>Day numeral and streak piece · masthead, on paper and navy</Heading>
      <View className="flex-row items-end justify-between">
        <DayNumeral day={7} label="Seven days of showing up" dayWord="Day" />
        <StreakPiece count={4} label="day streak" />
      </View>
      <NavyScreen className="mt-4 flex-none gap-4 rounded-[20px] p-[18px]">
        <View className="flex-row items-end justify-between">
          <DayNumeral day={12} label="Seven days of showing up" dayWord="Day" />
          <StreakPiece count={12} label="day streak" />
        </View>
      </NavyScreen>
      <ThemedText type="caption" className="mt-3 text-content-muted dark:text-content-muted-dark">
        Streak of 0 draws nothing; the line below is where it would be.
      </ThemedText>
      <View className="mt-2 flex-row items-end justify-between">
        <DayNumeral day={1} label="" dayWord="Day" />
        <StreakPiece count={0} label="day streak" />
      </View>

      <Heading>Kept card</Heading>
      <View className="gap-3">
        <KeptCard title="Kept for today" body="Day 8 opens tomorrow." />
        <KeptCard title="Program complete" body="All 20 days of Seven days of showing up, kept." />
      </View>

      <Heading>Stat tiles · in the navy card, and bare on paper</Heading>
      <NavyCard>
        <StatTiles
          items={[
            { label: "Actions done", value: "12" },
            { label: "Day streak", value: "4" },
            {
              label: "Focus",
              children: (
                <View className="items-start gap-[4px]">
                  <DimensionToken dimensionId="reliability" size={26} />
                  <ThemedText
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    className="text-[15px] leading-[18px] font-gabarito-black"
                  >
                    Reliability
                  </ThemedText>
                </View>
              ),
            },
          ]}
        />
      </NavyCard>
      <View className="mt-4">
        <StatTiles
          items={[
            { label: "Actions done", value: "—" },
            { label: "Day streak", value: "—" },
            { label: "Focus", value: "—" },
          ]}
        />
      </View>

      <Heading>History list · three rows, one long title</Heading>
      <HistoryList label="Kept so far" rows={HISTORY} />

      <Heading>Tray · before round 1, round 1, round 4, full, and one that moves</Heading>
      <Trays />

      <Heading>Dealt card · tap to flip (a swap; the card holds its height)</Heading>
      <FlipDemo />

      <Heading>Dealt card · each dimension, front then back, then none</Heading>
      <View className="gap-12">
        {DIMENSION_IDS.map((id) => (
          <DealtPair key={id} id={id} press={press} />
        ))}
        <DealtPair id={null} press={press} />
      </View>
    </>
  );
}

const OPTION_LONG =
  "I try to put my phone away, but most evenings one of us ends up scrolling while the other one is still talking";
const PILLS = ["Morning", "Lunch", "Evening", "Late"] as const;

export function PrimitivesGallery() {
  const insets = useSafeAreaInsets();
  // Shows the last piece that fired `onPress`: a drag-off must leave it
  // unchanged, and a tap just outside the 32px piece must name it.
  const [last, setLast] = useState("nothing yet");
  const press = (name: string) => () => setLast(name);
  const [radio, setRadio] = useState<string | null>("b");
  const [checks, setChecks] = useState<string[]>(["a", "c"]);
  const [text, setText] = useState<string | undefined>();
  const [age, setAge] = useState<number | undefined>();
  const [pill, setPill] = useState<string>("Evening");
  const toggle = (k: string) =>
    setChecks((c) => (c.includes(k) ? c.filter((x) => x !== k) : [...c, k]));

  return (
    <View className="flex-1 bg-canvas dark:bg-canvas-dark">
      {/* Pinned, so a press anywhere down the page can be read without scrolling. */}
      <View
        className="border-b-2 border-border px-6 pb-3 dark:border-border-dark"
        style={{ paddingTop: insets.top + 8 }}
      >
        <ThemedText type="heading">Primitives</ThemedText>
        <ThemedText
          type="caption"
          testID="primitives-last-press"
          className="mt-1 text-content-muted dark:text-content-muted-dark"
        >
          Last press: {last}
        </ThemedText>
      </View>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingBottom: insets.bottom + 120,
          paddingHorizontal: 24,
        }}
      >
        <ThemedText type="subhead" className="mt-6">
          Ledge
        </ThemedText>

        <Heading>Families · solid, soft</Heading>
        <View className="gap-3">
          {FamilyNames.map((family) => (
            <View key={family} className="flex-row gap-3">
              <Ledge
                family={family}
                tone="solid"
                onPress={press(`${family} solid`)}
                className="flex-1"
                faceClassName="px-4 py-3"
              >
                <ThemedText type="label" className={FAMILY[family].onText}>
                  {family}
                </ThemedText>
              </Ledge>
              <Ledge
                family={family}
                tone="soft"
                onPress={press(`${family} soft`)}
                className="flex-1"
                faceClassName="px-4 py-3"
              >
                <ThemedText type="label" className={FAMILY[family].inkText}>
                  {family}
                </ThemedText>
              </Ledge>
            </View>
          ))}
        </View>

        <Heading>States</Heading>
        <View className="gap-3">
          <Ledge
            onPress={press("rest")}
            haptic="select"
            faceClassName="p-[14px]"
          >
            <ThemedText type="body">Rest</ThemedText>
          </Ledge>
          <Ledge
            selected
            onPress={press("selected")}
            haptic="select"
            accessibilityRole="radio"
            accessibilityState={{ selected: true }}
            faceClassName="p-[14px]"
          >
            <ThemedText type="body">
              Selected — stays raised, still travels
            </ThemedText>
          </Ledge>
          <Ledge dimmed onPress={press("dimmed")} faceClassName="p-[14px]">
            <ThemedText type="body">
              Dimmed — travels, fires, no haptic
            </ThemedText>
          </Ledge>
          <Ledge disabled onPress={press("disabled")} faceClassName="p-[14px]">
            <ThemedText type="body">Disabled — never moves</ThemedText>
          </Ledge>
          <Ledge faceClassName="p-[14px]">
            <ThemedText type="body">Static — no slab, no travel</ThemedText>
          </Ledge>
          <Ledge family="action" tone="solid" faceClassName="p-[14px]">
            <ThemedText type="body" className={FAMILY.action.onText}>
              Static solid
            </ThemedText>
          </Ledge>
        </View>

        <Heading>Depths · sm 4, control 6, card 10</Heading>
        <View className="flex-row gap-3">
          <Ledge
            family="action"
            tone="solid"
            depth="sm"
            onPress={press("depth sm")}
            className="flex-1"
            faceClassName="items-center py-4"
          >
            <ThemedText type="label" className={FAMILY.action.onText}>
              sm
            </ThemedText>
          </Ledge>
          <Ledge
            family="action"
            tone="solid"
            depth="control"
            onPress={press("depth control")}
            className="flex-1"
            faceClassName="items-center py-4"
          >
            <ThemedText type="label" className={FAMILY.action.onText}>
              control
            </ThemedText>
          </Ledge>
          <Ledge
            family="action"
            tone="solid"
            depth="card"
            onPress={press("depth card")}
            className="flex-1"
            faceClassName="items-center py-4"
          >
            <ThemedText type="label" className={FAMILY.action.onText}>
              card
            </ThemedText>
          </Ledge>
        </View>

        <Heading>Button shape · 56 high, radius 24</Heading>
        <View className="gap-3">
          <Ledge
            family="action"
            tone="solid"
            radius="button"
            haptic="press"
            onPress={press("continue")}
            testID="primitives-continue"
            faceClassName="min-h-14 items-center justify-center px-4"
          >
            <ThemedText type="button" className={FAMILY.action.onText}>
              Continue
            </ThemedText>
          </Ledge>
          <Ledge
            family="done"
            tone="solid"
            radius="button"
            haptic="press"
            onPress={press("mark done")}
            faceClassName="min-h-14 items-center justify-center px-4"
          >
            <ThemedText type="button" className={FAMILY.done.onText}>
              Mark as done
            </ThemedText>
          </Ledge>
        </View>

        <Heading>Long labels</Heading>
        <View className="gap-3">
          <Ledge
            onPress={press("three lines")}
            testID="primitives-three-lines"
            faceClassName="p-[14px]"
          >
            <ThemedText type="body">{THREE_LINES}</ThemedText>
          </Ledge>
          <View className="flex-row gap-3">
            <Ledge
              family="action"
              tone="soft"
              onPress={press("sixty")}
              className="flex-1"
              faceClassName="p-[14px]"
            >
              <ThemedText type="label" className={FAMILY.action.inkText}>
                {SIXTY}
              </ThemedText>
            </Ledge>
            {/* Stretched to its taller neighbour: the face grows, the slab
                still shows only its depth. */}
            <Ledge
              family="done"
              tone="solid"
              radius="button"
              onPress={press("stretched")}
              className="flex-1"
              faceClassName="justify-center p-[14px]"
            >
              <ThemedText type="label" className={FAMILY.done.onText}>
                Stretched by its row
              </ThemedText>
            </Ledge>
          </View>
          <Ledge
            family="done"
            tone="solid"
            radius="pill"
            depth="sm"
            haptic="select"
            onPress={press("sixty pill")}
            faceClassName="px-6 py-2"
          >
            <ThemedText type="caption" className={FAMILY.done.onText}>
              {SIXTY}
            </ThemedText>
          </Ledge>
        </View>

        <Heading>32px piece · hitSlop to 44</Heading>
        <View className="flex-row items-center gap-3">
          <Ledge
            family="neutral"
            tone="soft"
            depth="sm"
            radius="pill"
            haptic="select"
            onPress={press("32px pill")}
            testID="primitives-small-piece"
            faceClassName="h-7 justify-center px-3"
          >
            <ThemedText type="caption">32px</ThemedText>
          </Ledge>
          <ThemedText
            type="caption"
            className="flex-1 text-content-muted dark:text-content-muted-dark"
          >
            Face 28 + slab 4. Tap 6pt above or below it and it still fires.
          </ThemedText>
        </View>

        <ThemedText type="subhead" className="mt-10">
          Buttons
        </ThemedText>

        <Heading>Intent × variant</Heading>
        <View className="gap-1">
          {INTENTS.map((intent) => (
            <View key={intent} className="gap-1">
              {VARIANTS.map((variant) => (
                <Button
                  key={variant}
                  intent={intent}
                  variant={variant}
                  onPress={press(`${intent} ${variant}`)}
                >
                  {`${intent} · ${variant}`}
                </Button>
              ))}
            </View>
          ))}
        </View>

        <Heading>Filled · disabled, dimmed, loading</Heading>
        <View className="gap-1">
          {INTENTS.map((intent) => (
            <View key={intent} className="gap-1">
              <Button
                intent={intent}
                disabled
                onPress={press(`${intent} disabled`)}
              >
                {`${intent} · disabled`}
              </Button>
              <Button
                intent={intent}
                dimmed
                onPress={press(`${intent} dimmed`)}
              >
                {`${intent} · dimmed`}
              </Button>
              <Button intent={intent} loading onPress={press(`${intent} loading`)}>
                {`${intent} · loading`}
              </Button>
            </View>
          ))}
        </View>

        <Heading>Loading · tap, 100 ms vs 1.5 s</Heading>
        <View className="gap-1">
          <LoadingDemo ms={100} label="Fast write: no spinner" />
          <LoadingDemo ms={1500} label="Slow write: spinner after 150 ms" />
        </View>

        <Heading>Three-line label · icon</Heading>
        <View className="gap-1">
          <Button onPress={press("three-line button")}>{THREE_LINES}</Button>
          <Button
            variant="outline"
            icon={<ThemedText type="button">+</ThemedText>}
            onPress={press("icon left")}
          >
            Icon on the left
          </Button>
        </View>

        <Heading>Sign-in stack · Apple, Google, filled</Heading>
        <View>
          {Platform.OS === "ios" ? (
            <AppleButton onPress={press("apple")} />
          ) : null}
          <GoogleButton label="Continue with Google" onPress={press("google")} />
          <Button onPress={press("stack filled")}>Continue with email</Button>
        </View>

        <Heading>IconButton · on paper, on navy</Heading>
        <View className="flex-row items-start gap-6">
          <IconButton
            name="back"
            accessibilityLabel="Back"
            onPress={press("icon back")}
          />
          <IconButton
            name="x"
            accessibilityLabel="Close"
            onPress={press("icon close")}
          />
          <View className="flex-row items-start gap-[24px] rounded-card bg-navy p-[16px]">
            <IconButton
              onNavy
              name="back"
              accessibilityLabel="Back"
              onPress={press("icon back navy")}
            />
            <IconButton
              onNavy
              name="x"
              accessibilityLabel="Close"
              onPress={press("icon close navy")}
            />
          </View>
        </View>

        <ThemedText type="subhead" className="mt-10">
          Options, fields, cards
        </ThemedText>

        <Heading>OptionRow · radio</Heading>
        <View className="gap-2">
          {[
            ["a", "Rarely"],
            ["b", "Sometimes (selected)"],
            ["c", "Most days"],
          ].map(([k, label]) => (
            <OptionRow
              key={k}
              role="radio"
              label={label}
              selected={radio === k}
              onPress={() => {
                setRadio(k);
                setLast(`radio ${k}`);
              }}
            />
          ))}
        </View>

        <Heading>OptionRow · checkbox, long label</Heading>
        <View className="gap-2">
          {[
            ["a", "Listening without fixing"],
            ["b", OPTION_LONG],
            ["c", "Saying thank you out loud"],
          ].map(([k, label]) => (
            <OptionRow
              key={k}
              role="checkbox"
              label={label}
              selected={checks.includes(k)}
              onPress={() => {
                toggle(k);
                setLast(`check ${k}`);
              }}
            />
          ))}
        </View>

        <Heading>Fields · blurred, focused (tap), error, multiline</Heading>
        <View className="gap-3">
          <TextInput
            value={text}
            onChange={setText}
            placeholder="Blurred; tap to focus (multiline)"
          />
          <NumberInput value={age} onChange={setAge} placeholder="Number, tabular" />
          <NumberInput
            value={age}
            onChange={setAge}
            placeholder="Number in error"
            error="Enter a number between 18 and 99."
          />
          <TextInput
            value="Something they asked me to stop doing"
            onChange={setText}
            error="Tell us a little more."
          />
        </View>

        <Heading>Card · flat, radius 20</Heading>
        <Card className="gap-2">
          <ThemedText type="subhead">A flat white card</ThemedText>
          <ThemedText
            type="body"
            className="text-content-muted dark:text-content-muted-dark"
          >
            No slab and no outline: a slab means it presses.
          </ThemedText>
        </Card>

        <Heading>NavyCard · the anchor</Heading>
        <NavyCard>
          <ThemedText type="overline" className="text-navy-muted dark:text-navy-muted-dark">
            Chosen for you
          </ThemedText>
          <ThemedText type="heading">Seven days of showing up</ThemedText>
          <ThemedText type="body" className="text-navy-muted dark:text-navy-muted-dark">
            Text on navy reads the navy ink; a button on it follows.
          </ThemedText>
          <Button onPress={press("navy filled")}>Start here</Button>
          <Button variant="outline" intent="neutral" onPress={press("navy outline")}>
            Outline on navy
          </Button>
          <Link onPress={press("navy link")}>A link on navy</Link>
        </NavyCard>

        <Heading>Pill · plain, selectable, selected</Heading>
        <View className="flex-row flex-wrap gap-2">
          <Pill>Plain badge</Pill>
          {PILLS.map((p) => (
            <Pill
              key={p}
              selected={pill === p}
              onPress={() => {
                setPill(p);
                setLast(`pill ${p}`);
              }}
            >
              {p}
            </Pill>
          ))}
        </View>

        <Heading>Wrap row · self-start and items-start, with fit</Heading>
        <WrapRepro />

        <Heading>White surfaces on navy · Card and Ledge reset the ink</Heading>
        <WhiteOnNavy />

        <Heading>Section · label and gap, no rule</Heading>
        <Section label="Your focus" meta={<Link onPress={press("section meta")}>See all</Link>}>
          <Card>
            <ThemedText type="body">Inside a section</ThemedText>
          </Card>
        </Section>

        <ThemedText type="subhead" className="mt-10">
          State views
        </ThemedText>

        <Heading>Error · with action</Heading>
        <StateView
          kind="error"
          heading="Couldn't load today's action."
          body="Your streak is safe. Try again in a moment."
          action={{ label: "Try again", onPress: press("state retry") }}
        />
        <Heading>Offline · loading action, notice</Heading>
        <StateView
          kind="offline"
          heading="Plans aren't available right now."
          body="Check your connection and try again."
          action={{ label: "Try again", onPress: press("state offline"), loading: true }}
          notice="Still offline."
        />
        <Heading>Empty</Heading>
        <StateView
          kind="empty"
          heading="No program yet"
          body="Finish the quiz and we'll build your first week."
          action={{ label: "Finish the quiz", onPress: press("state empty") }}
        />
        <Heading>Empty · inside a card, no action</Heading>
        <Card>
          <StateView
            kind="empty"
            heading="Your six dimensions"
            body="They appear here once you finish the quiz."
          />
        </Card>

        <Heading>Skeleton group</Heading>
        <View className="gap-3">
          <Skeleton className="h-[20px] w-[40%]" />
          <Skeleton className="h-[120px] w-full rounded-[20px]" />
          <View className="flex-row gap-3">
            <Skeleton className="h-[56px] flex-1" />
            <Skeleton className="h-[56px] w-[56px] rounded-[999px]" />
          </View>
        </View>

        <DimensionPieces />
        <DayPieces press={press} />

        <Heading>Table · question card (flat, outlined) and a card back</Heading>
        <QuestionCard>
          <ThemedText type="heading">What is your living situation?</ThemedText>
          <ThemedText type="body">Answers go here.</ThemedText>
        </QuestionCard>
        <View className="h-[210px] w-[150px]">
          <CardBack />
        </View>
      </ScrollView>
    </View>
  );
}
