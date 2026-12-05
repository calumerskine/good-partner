/**
 * __DEV__ gallery of the design system's parts, drawn in every state they come
 * in: the place to judge a part on device before any screen uses it (05 §4.13).
 * Opened from the UI capture list (`primitives.all`). Dev-only copy: none of
 * these strings ship. Every Replay forgets the spider's plays and remounts.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Appearance, Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Sheet } from "@/components/sheet";
import { StateView } from "@/components/state-view";
import { CardBack } from "@/components/table/card-back";
import { objectType, ThemedText, type ObjectType, type TextVariant } from "@/components/themed-text";
import { AppleButton } from "@/components/ui/apple-button";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ChoiceRow } from "@/components/ui/choice-row";
import { ClockStepper } from "@/components/ui/clock-stepper";
import { DimensionLabel, DimensionToken } from "@/components/ui/dimension-token";
import { DimensionTile } from "@/components/ui/dimension-tile";
import { EffortMeter } from "@/components/ui/effort-meter";
import { GoogleButton } from "@/components/ui/google-button";
import { Icon, type IconName } from "@/components/ui/icon";
import { IconButton } from "@/components/ui/icon-button";
import { InlineNotice } from "@/components/ui/inline-notice";
import { Ledge } from "@/components/ui/ledge";
import { LetterPaper } from "@/components/ui/letter-paper";
import { LinedField } from "@/components/ui/lined-field";
import { Link, LinkRow } from "@/components/ui/link";
import { MetaRow } from "@/components/ui/meta-row";
import { NavyCard, NavyScreen } from "@/components/ui/navy";
import { Notice } from "@/components/ui/notice";
import { NumberStepper } from "@/components/ui/number-stepper";
import { PickRow } from "@/components/ui/pick-row";
import { Pill } from "@/components/ui/pill";
import { ScoreDelta } from "@/components/ui/score-delta";
import { Section } from "@/components/ui/section";
import { Segmented } from "@/components/ui/segmented";
import { SheetHeader } from "@/components/ui/sheet-header";
import { Skeleton } from "@/components/ui/skeleton";
import { forgetSpiderPlays, Spider } from "@/components/ui/spider";
import { StageRow } from "@/components/ui/stage-row";
import { StageTiles } from "@/components/ui/stage-tiles";
import { StatTiles } from "@/components/ui/stat-tiles";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Colors } from "@/theme";
import type { Clock, DimensionId, Scores } from "@/types/domain";
import type { TileState } from "@/utils/loop/types";
import { FAMILY, FamilyNames } from "@/utils/theme/family";

// ── Sample values ───────────────────────────────────────────────────────────

const DIMS: { id: DimensionId; name: string }[] = [
  { id: "presence", name: "Presence" },
  { id: "expression", name: "Expression" },
  { id: "initiative", name: "Initiative" },
  { id: "resilience", name: "Resilience" },
  { id: "curiosity", name: "Curiosity" },
  { id: "reliability", name: "Reliability" },
];
const SCORES: Scores = { presence: 62, expression: 54, initiative: 71, resilience: 48, curiosity: 38, reliability: 66 };
const START: Scores = { presence: 55, expression: 47, initiative: 64, resilience: 45, curiosity: 34, reliability: 60 };
const MOVED: Scores = { ...SCORES, expression: 56 };
const chartLabel = (s: Scores) => DIMS.map((d) => `${d.name} ${s[d.id]}`).join(", ");
const plus = (n: number) => `+${n}`;

const tiles = (states: TileState[], first = 6) => states.map((state, i) => ({ n: first + i, state }));
const LIVE = tiles(["done", "done", "current", "later", "later"]);
const ALL_DONE = tiles(["done", "done", "done", "done", "done"], 1);
const LATER = tiles(["later", "later", "later", "later", "later"], 11);
const tileLabel = (n: number, state: TileState) => `Action ${n} of 20, ${state === "current" ? "today's" : state}`;

const THREE_LINES =
  "Put your phone in another room for dinner tonight, and tell them why before you sit down, so the quiet reads as a gift.";
const SIXTY = "Ask what made them laugh today and then hear the whole story";
const INTENTS = ["primary", "success", "destructive", "neutral"] as const;
const VARIANTS = ["filled", "outline", "text"] as const;
const PILLS = ["Morning", "Lunch", "Evening", "Late"] as const;
const NOTICES = ["Saved for tomorrow.", "We'll remind you at 7:30.", "Moved to this evening."];

/** Every icon, held complete by the type: a name missing here does not compile. */
const ICONS = {
  leaf: 1, heart: 1, lightning: 1, zap: 1, shield: 1, compass: 1, anchor: 1, circle: 1, calendar: 1, user: 1,
  check: 1, flip: 1, clock: 1, star: 1, chev: 1, lock: 1, back: 1, mail: 1, x: 1, warn: 1, offline: 1,
  sparkle: 1, bell: 1, trophy: 1, retry: 1, calfill: 1, userfill: 1, chat: 1, note: 1, shuffle: 1, minus: 1,
  plus: 1, swap: 1, arrow: 1, pair: 1,
} satisfies Record<IconName, 1>;

const TYPE_ROWS: { type: TextVariant; size: string }[] = [
  { type: "todayTitle", size: "Today title · 26/32 ExtraBold" },
  { type: "display", size: "Display · 32/38 ExtraBold" },
  { type: "subhead", size: "Subhead · 20/26 ExtraBold" },
  { type: "overline", size: "Overline · 14/20 Medium, muted" },
  { type: "body", size: "Body · 16/24 Regular" },
  { type: "meta", size: "Meta · 13/18 Medium, muted" },
  { type: "label", size: "Label · 16/22 Medium" },
  { type: "button", size: "Button · 19/24 Bold" },
  { type: "ledgerNumber", size: "Ledger number · 14/20 SemiBold tabular" },
];

// ── Small helpers ───────────────────────────────────────────────────────────

function Group({ title }: { title: string }) {
  return (
    <ThemedText type="subhead" className="mt-10">
      {title}
    </ThemedText>
  );
}

function Heading({ children }: { children: string }) {
  return (
    <ThemedText type="overline" className="mb-3 mt-8">
      {children}
    </ThemedText>
  );
}

/** A quiet text button for the gallery's own controls. */
function Control({ label, onPress }: { label: string; onPress: () => void }) {
  return <Link tone="quiet" onPress={onPress}>{label}</Link>;
}

/** Remounts its children with a new key, after forgetting the spider's plays. */
function Replayable({ children }: { children: (key: number) => ReactNode }) {
  const [key, setKey] = useState(0);
  return (
    <View className="gap-2">
      {children(key)}
      <Control
        label="Replay"
        onPress={() => {
          forgetSpiderPlays();
          setKey((k) => k + 1);
        }}
      />
    </View>
  );
}

// ── Groups ──────────────────────────────────────────────────────────────────

function TypeGroup() {
  return (
    <>
      <Group title="Type" />
      <Heading>The nine styles on paper</Heading>
      <View className="gap-3">
        {TYPE_ROWS.map((r) => (
          <View key={r.type}>
            <ThemedText type={r.type}>The stage of small things</ThemedText>
            <ThemedText type="meta">{r.size}</ThemedText>
          </View>
        ))}
      </View>
      <Heading>The same in a NavyCard</Heading>
      <NavyCard>
        {TYPE_ROWS.map((r) => (
          <View key={r.type}>
            <ThemedText type={r.type}>The stage of small things</ThemedText>
            <ThemedText type="meta">{r.size}</ThemedText>
          </View>
        ))}
      </NavyCard>
      <Heading>Object type</Heading>
      <View className="gap-2">
        {(Object.keys(objectType) as ObjectType[]).map((k) => (
          <View key={k} className="flex-row items-baseline gap-3">
            <ThemedText className={objectType[k]}>54 Aa</ThemedText>
            <ThemedText type="meta">{k}</ThemedText>
          </View>
        ))}
      </View>
    </>
  );
}

function IconGroup() {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  return (
    <>
      <Group title="Icons" />
      <Heading>Every IconName at 22</Heading>
      <View className="flex-row flex-wrap gap-4">
        {(Object.keys(ICONS) as IconName[]).map((name) => (
          <View key={name} className="w-[64px] items-center gap-1">
            <Icon name={name} size={22} color={Colors[scheme].content} />
            <ThemedText type="meta">{name}</ThemedText>
          </View>
        ))}
      </View>
    </>
  );
}

/** Today's Done strip: nothing moves until the Feedback closes, then the point steps and the score lands. */
function TodayStrip() {
  const [open, setOpen] = useState(false);
  return (
    <View className="gap-3">
      <View className="flex-row items-center gap-4 rounded-[20px] bg-card px-4 py-3 dark:bg-card-dark">
        <View className="w-[92px]">
          <Spider
            dimensions={DIMS}
            scores={SCORES}
            size={92}
            labels={false}
            step={{ dimension: "expression", from: 54, to: 56 }}
            active={open}
            delay={300}
            accessibilityLabel={chartLabel(MOVED)}
          />
        </View>
        <ScoreDelta name="Expression" from={54} to={56} tone="success" play={open} delay={520} />
      </View>
      {open ? null : <Control label="Close the Feedback" onPress={() => setOpen(true)} />}
    </View>
  );
}

function SpiderGroup() {
  return (
    <>
      <Group title="Spider" />
      <Heading>1 · Results: 330, printed, Start here on Curiosity, draws</Heading>
      <Replayable>
        {(k) => (
          <Spider
            key={k}
            dimensions={DIMS}
            scores={SCORES}
            size={330}
            printed
            mark="curiosity"
            markLabel="Start here"
            draw
            accessibilityLabel={chartLabel(SCORES)}
          />
        )}
      </Replayable>

      <Heading>2 · Me: 330, printed, ghost and legend, gains on two</Heading>
      <Spider
        dimensions={DIMS}
        scores={SCORES}
        size={330}
        printed
        ghost={START}
        ghostLabel="Where you started"
        gains={{ presence: 7, initiative: 7 }}
        gainLabel={plus}
        accessibilityLabel={chartLabel(SCORES)}
      />

      <Heading>3 · Today strip: 92, Expression 54 to 56 when the Feedback closes</Heading>
      <Replayable>{(k) => <TodayStrip key={k} />}</Replayable>

      <Heading>4 · Stage moment: 290, printed, ghost, draws then steps</Heading>
      <Replayable>
        {(k) => (
          <View key={k} className="items-center rounded-[20px] bg-card px-3 pb-4 pt-3 dark:bg-card-dark">
            <Spider
              dimensions={DIMS}
              scores={SCORES}
              size={290}
              printed
              ghost={START}
              draw
              step={{ dimension: "expression", from: 54, to: 56 }}
              accessibilityLabel={chartLabel(MOVED)}
            />
          </View>
        )}
      </Replayable>

      <Heading>5 · Program moment: 330 on the night ground, step and bonus</Heading>
      <Replayable>
        {(k) => (
          <NavyCard key={k}>
            <Spider
              dimensions={DIMS}
              scores={SCORES}
              size={330}
              printed
              ghost={START}
              ghostLabel="Where you started"
              step={{ dimension: "curiosity", from: 38, to: 44 }}
              delay={1200}
              accessibilityLabel={chartLabel({ ...SCORES, curiosity: 44 })}
            />
            <View className="items-center">
              <ScoreDelta name="Curiosity" from={38} to={44} tone="mint" play delay={1200} />
            </View>
          </NavyCard>
        )}
      </Replayable>

      <Heading>6 · Return baseline: 84</Heading>
      <View className="flex-row items-center gap-[14px] rounded-[20px] bg-card py-3 pl-3 pr-[18px] dark:bg-card-dark">
        <View className="w-[84px]">
          <Spider dimensions={DIMS} scores={SCORES} size={84} labels={false} accessibilityLabel={chartLabel(SCORES)} />
        </View>
        <View className="flex-1 gap-1">
          <ThemedText type="label">Your graph is kept</ThemedText>
          <ThemedText type="meta">Pick up where you left off.</ThemedText>
        </View>
      </View>
    </>
  );
}

function TilesGroup({ press }: { press: (name: string) => () => void }) {
  return (
    <>
      <Group title="Stage tiles" />
      <Heading>Today · 2 done, current, 2 later</Heading>
      <StageTiles variant="today" tiles={LIVE} label={tileLabel} onPressDone={(n) => press(`today tile ${n}`)()} />
      <Heading>Today · tile 5 lands after 340 ms</Heading>
      <Replayable>
        {(k) => <StageTiles key={k} variant="today" tiles={ALL_DONE} justDone={5} justDelay={340} label={tileLabel} />}
      </Replayable>
      <Heading>Today · tile 8, its ring pulses once at 420 ms</Heading>
      <Replayable>
        {(k) => <StageTiles key={k} variant="today" tiles={LIVE} pulse={8} pulseDelay={420} label={tileLabel} />}
      </Replayable>
      <Heading>Today · done tiles inert (no handler)</Heading>
      <StageTiles variant="today" tiles={LIVE} label={tileLabel} />
      <Heading>Program · 2 done, current, 2 later</Heading>
      <StageTiles variant="program" tiles={LIVE} label={tileLabel} onPressDone={(n) => press(`program tile ${n}`)()} />
      <Heading>Program · static done (no handler)</Heading>
      <StageTiles variant="program" tiles={LIVE} label={tileLabel} />
      <Heading>Program · locked</Heading>
      <StageTiles variant="program" tiles={LATER} locked label={tileLabel} />

      <Group title="Stage row" />
      <Heading>Live, live locked, preview locked with word, dividers</Heading>
      <View>
        <StageRow
          title="Noticing"
          intent="Small signs that you see them, every day."
          intensity="easy"
          intensityLabel="Easy"
          tiles={tiles(["done", "done", "done", "done", "done"], 1)}
          tileLabel={tileLabel}
          onPressDone={(n) => press(`row tile ${n}`)()}
        />
        <StageRow
          divider
          title="Saying it"
          intent="Putting into words what usually goes unsaid."
          intensity="moderate"
          intensityLabel="Moderate"
          tiles={LIVE}
          tileLabel={tileLabel}
          onPressDone={(n) => press(`row tile ${n}`)()}
        />
        <StageRow
          divider
          locked
          lockLabel="Locked"
          title="Going first"
          intent="Starting the hard conversation before it starts itself."
          intensity="vulnerable"
          intensityLabel="Vulnerable"
          tiles={LATER}
          tileLabel={tileLabel}
        />
        <StageRow
          divider
          locked
          preview
          lockLabel="Locked"
          title="Staying"
          intent="Holding steady when it gets uncomfortable."
          intensity="vulnerable"
          intensityWord="Vulnerable"
          tiles={tiles(["later", "later", "later", "later", "later"], 16)}
          tileLabel={tileLabel}
        />
      </View>
    </>
  );
}

function SteppersGroup() {
  const [free, setFree] = useState<Clock>("09:00");
  const [evening, setEvening] = useState<Clock>("19:45");
  const [late, setLate] = useState<Clock>("20:30");
  const [draft, setDraft] = useState<Clock | null>(null);
  const [years, setYears] = useState(0);
  const [months, setMonths] = useState(0);
  const unset = years === 0 && months === 0;
  const clockLabels = { earlier: "Earlier", later: "Later", field: "Time, on the 24-hour clock", done: "Done" };
  return (
    <>
      <Group title="Steppers" />
      <Heading>ClockStepper · free</Heading>
      <ClockStepper value={free} onChange={setFree} onDraft={setDraft} labels={clockLabels} />
      <ThemedText type="meta">Draft: {draft ?? "none"}</ThemedText>
      <Heading>ClockStepper · avoids 20:00</Heading>
      <ClockStepper value={evening} onChange={setEvening} avoid="20:00" labels={clockLabels} />
      <Heading>ClockStepper · refuses after 21:00 (plus greys at 21:00)</Heading>
      <ClockStepper value={late} onChange={setLate} accept={(t) => t <= "21:00"} labels={clockLabels} />
      <Heading>NumberStepper · years 0 to 70, months 0 to 11, unset until either moves</Heading>
      <View className="flex-row gap-2">
        <View className="flex-1">
          <NumberStepper
            value={years}
            min={0}
            max={70}
            unit="years"
            unset={unset}
            onChange={setYears}
            labels={{ fewer: "Fewer years", more: "More years", field: "Years", done: "Done" }}
          />
        </View>
        <View className="flex-1">
          <NumberStepper
            value={months}
            min={0}
            max={11}
            unit="months"
            unset={unset}
            onChange={setMonths}
            labels={{ fewer: "Fewer months", more: "More months", field: "Months" }}
          />
        </View>
      </View>
    </>
  );
}

function SmallPartsGroup() {
  const [living, setLiving] = useState<"together" | "apart" | "ldr" | null>(null);
  const [state, setState] = useState<"thriving" | "drifting" | "strained" | null>("drifting");
  const [notice, setNotice] = useState(0);
  const [page, setPage] = useState("");
  const [note, setNote] = useState("Talked on the walk home.");
  const [sheet, setSheet] = useState(false);
  return (
    <>
      <Group title="Segmented" />
      <Heading>None picked, one picked</Heading>
      <View className="gap-4">
        <Segmented<"together" | "apart" | "ldr">
          label="Where do you live?"
          options={[
            { value: "together", label: "Together" },
            { value: "apart", label: "Apart" },
            { value: "ldr", label: "Long distance" },
          ]}
          value={living}
          onChange={setLiving}
        />
        <Segmented<"thriving" | "drifting" | "strained">
          label="How are things?"
          options={[
            { value: "thriving", label: "Good" },
            { value: "drifting", label: "Drifting" },
            { value: "strained", label: "Hard" },
          ]}
          value={state}
          onChange={setState}
        />
      </View>

      <Group title="Notice" />
      <Heading>Each new text rises in place</Heading>
      <Notice text={NOTICES[notice % NOTICES.length]} />
      <Control label="Next notice" onPress={() => setNotice((n) => n + 1)} />
      <Heading>InlineNotice (a failure) for contrast</Heading>
      <InlineNotice message="Couldn't save. Check your connection." />

      <Group title="Lined field" />
      <Heading>Page, with counter</Heading>
      <LinedField
        value={page}
        onChange={setPage}
        placeholder="Anything else you'd like us to know"
        limit={500}
        accessibilityLabel="Anything else"
        counter={(left) => `${left} left`}
      />
      <Heading>Sheet</Heading>
      <LinedField value={note} onChange={setNote} placeholder="A note for later" limit={160} accessibilityLabel="Note" size="sheet" />

      <Group title="Letter paper" />
      <Heading>On paper</Heading>
      <LetterPaper
        date="Written on 4 December"
        title="What would you tell yourself at the start?"
        text="That the small things were the whole thing. Keep noticing."
        privacy="Only you can read this"
      />
      <Heading>In a NavyCard</Heading>
      <NavyCard>
        <LetterPaper
          date="Written on 4 December"
          title="What would you tell yourself?"
          text="That the small things were the whole thing."
          privacy="Only you can read this"
        />
      </NavyCard>

      <Group title="Score delta" />
      <Replayable>
        {(k) => (
          <View key={k} className="gap-4">
            <ScoreDelta name="Expression" from={54} to={56} tone="success" play delay={300} />
            <ScoreDelta name="Expression" from={54} to={56} tone="success" />
            <ScoreDelta name="Expression" from={54} to={56} tone="success" play={false} />
            <NavyCard>
              <ScoreDelta name="Curiosity" from={38} to={44} tone="mint" play delay={300} />
            </NavyCard>
          </View>
        )}
      </Replayable>

      <Group title="Sheet header" />
      <Heading>Title only, title and sub</Heading>
      <View className="gap-4">
        <SheetHeader title="Later today" />
        <SheetHeader title="When should it arrive?" sub="Your action comes at this time each morning." />
      </View>
      <Control label="Open a sheet" onPress={() => setSheet(true)} />
      <Sheet open={sheet} onClose={() => setSheet(false)} accessibilityLabel="Later today">
        <SheetHeader title="Later today" sub="Pick a time and we'll remind you." />
        <View className="gap-2">
          <ChoiceRow label="In an hour" value="15:10" onPress={() => setSheet(false)} />
          <ChoiceRow label="This evening" value="19:00" onPress={() => setSheet(false)} />
        </View>
      </Sheet>
    </>
  );
}

function RowsGroup({ press }: { press: (name: string) => () => void }) {
  const [radio, setRadio] = useState("b");
  const [checks, setChecks] = useState<string[]>(["a"]);
  const toggle = (k: string) => setChecks((c) => (c.includes(k) ? c.filter((x) => x !== k) : [...c, k]));
  return (
    <>
      <Group title="Rows and links" />
      <Heading>PickRow · radio</Heading>
      <View className="gap-2">
        {[
          ["a", "They noticed"],
          ["b", "We talked about it"],
          ["c", "Nothing yet"],
        ].map(([k, label]) => (
          <PickRow key={k} kind="radio" label={label} selected={radio === k} onPress={() => setRadio(k)} />
        ))}
      </View>
      <Heading>PickRow · check, disabled</Heading>
      <View className="gap-2">
        <PickRow kind="check" label="A reminder at the time" selected={checks.includes("a")} onPress={() => toggle("a")} />
        <PickRow kind="check" label="A nudge in the evening" selected={checks.includes("b")} onPress={() => toggle("b")} />
        <PickRow kind="check" label="Not available here" selected={false} disabled onPress={() => undefined} />
      </View>
      <Heading>ChoiceRow · meta value, strong value with sub</Heading>
      <View className="gap-2">
        <ChoiceRow label="Now" onPress={press("choice now")} />
        <ChoiceRow label="Later today" value="18:30" onPress={press("choice later")} />
        <ChoiceRow label="Morning time" sub="When your action arrives" value="9:00" valueTone="strong" onPress={press("choice morning")} />
      </View>
      <Heading>MetaRow · paper and navy</Heading>
      <MetaRow text="5 min · On your own" intensity="moderate" intensityLabel="Moderate" />
      <NavyCard>
        <MetaRow text="10 min · Together" intensity="vulnerable" intensityLabel="Vulnerable" />
      </NavyCard>
      <Heading>Link · accent, quiet, danger, and a LinkRow</Heading>
      <View className="gap-3">
        <Link onPress={press("link accent")}>See all programs</Link>
        <LinkRow>
          <Link tone="quiet" onPress={press("link swap")}>Swap</Link>
          <Link tone="quiet" onPress={press("link later")}>Later today</Link>
          <Link tone="quiet" onPress={press("link not today")}>Not today</Link>
        </LinkRow>
        <LinkRow>
          <Link tone="quiet" onPress={press("link sign out")}>Sign out</Link>
          <Link tone="danger" onPress={press("link delete")}>Delete account</Link>
        </LinkRow>
      </View>
    </>
  );
}

// ── Kept parts (what D0 left) ───────────────────────────────────────────────

/** A button that loads for `ms` after a press, so `button-loading` can be felt. */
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

const DIMENSION_IDS = DIMS.map((d) => d.id);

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

function KeptGroup({ press }: { press: (name: string) => () => void }) {
  const [pill, setPill] = useState<string>("Evening");
  return (
    <>
      <Group title="Kept parts" />

      <Heading>Ledge · families, solid and soft</Heading>
      <View className="gap-3">
        {FamilyNames.map((family) => (
          <View key={family} className="flex-row gap-3">
            <Ledge family={family} tone="solid" onPress={press(`${family} solid`)} className="flex-1" faceClassName="px-4 py-3">
              <ThemedText type="label" className={FAMILY[family].onText}>
                {family}
              </ThemedText>
            </Ledge>
            <Ledge family={family} tone="soft" onPress={press(`${family} soft`)} className="flex-1" faceClassName="px-4 py-3">
              <ThemedText type="label" className={FAMILY[family].inkText}>
                {family}
              </ThemedText>
            </Ledge>
          </View>
        ))}
      </View>

      <Heading>Ledge · rest, selected, dimmed, disabled, static, inert</Heading>
      <View className="gap-3">
        <Ledge onPress={press("rest")} haptic="select" faceClassName="p-[14px]">
          <ThemedText>Rest</ThemedText>
        </Ledge>
        <Ledge selected onPress={press("selected")} haptic="select" faceClassName="p-[14px]">
          <ThemedText>Selected: stays raised, still travels</ThemedText>
        </Ledge>
        <Ledge dimmed onPress={press("dimmed")} faceClassName="p-[14px]">
          <ThemedText>Dimmed: travels, fires, no haptic</ThemedText>
        </Ledge>
        <Ledge disabled onPress={press("disabled")} faceClassName="p-[14px]">
          <ThemedText>Disabled: never moves</ThemedText>
        </Ledge>
        <Ledge faceClassName="p-[14px]">
          <ThemedText>Static: no slab, no travel</ThemedText>
        </Ledge>
        <Ledge inert family="action" tone="solid" faceClassName="p-[14px]">
          <ThemedText className={FAMILY.action.onText}>Inert: a slab, but it never presses</ThemedText>
        </Ledge>
      </View>

      <Heading>Buttons · intent × variant</Heading>
      <View className="gap-1">
        {INTENTS.map((intent) => (
          <View key={intent} className="gap-1">
            {VARIANTS.map((variant) => (
              <Button key={variant} intent={intent} variant={variant} onPress={press(`${intent} ${variant}`)}>
                {`${intent} · ${variant}`}
              </Button>
            ))}
          </View>
        ))}
      </View>
      <Heading>Buttons · disabled, dimmed, loading, slow write</Heading>
      <View className="gap-1">
        <Button disabled onPress={press("disabled button")}>Disabled</Button>
        <Button dimmed onPress={press("dimmed button")}>Dimmed</Button>
        <Button loading onPress={press("loading button")}>Loading</Button>
        <LoadingDemo ms={1500} label="Slow write: spinner after 150 ms" />
        <Button onPress={press("three-line button")}>{THREE_LINES}</Button>
      </View>
      <Heading>Sign-in stack · Apple (continue, sign in), Google</Heading>
      <View>
        {Platform.OS === "ios" ? (
          <>
            <AppleButton type="continue" onPress={press("apple continue")} />
            <AppleButton onPress={press("apple sign in")} />
          </>
        ) : null}
        <GoogleButton label="Continue with Google" onPress={press("google")} />
      </View>
      <Heading>IconButton · on paper, on navy</Heading>
      <View className="flex-row items-start gap-6">
        <IconButton name="back" accessibilityLabel="Back" onPress={press("icon back")} />
        <IconButton name="x" accessibilityLabel="Close" onPress={press("icon close")} />
        <View className="flex-row items-start gap-[24px] rounded-card bg-navy p-[16px]">
          <IconButton onNavy name="back" accessibilityLabel="Back" onPress={press("icon back navy")} />
          <IconButton onNavy name="x" accessibilityLabel="Close" onPress={press("icon close navy")} />
        </View>
      </View>

      <Heading>Card, NavyCard, Section</Heading>
      <Card className="gap-2">
        <ThemedText type="subhead">A flat white card</ThemedText>
        <ThemedText className="text-content-muted dark:text-content-muted-dark">No slab and no outline: a slab means it presses.</ThemedText>
      </Card>
      <View className="mt-3">
        <NavyCard>
          <ThemedText type="overline">Chosen for you</ThemedText>
          <ThemedText type="subhead">Seven days of showing up</ThemedText>
          <Button onPress={press("navy filled")}>Start here</Button>
          <Link onPress={press("navy link")}>A link on navy</Link>
        </NavyCard>
      </View>
      <View className="mt-3">
        <Section label="Your focus" meta={<Link onPress={press("section meta")}>See all</Link>}>
          <Card>
            <ThemedText>Inside a section</ThemedText>
          </Card>
        </Section>
      </View>

      <Heading>Pill · plain, selectable</Heading>
      <View className="flex-row flex-wrap gap-2">
        <Pill>Plain badge</Pill>
        {PILLS.map((p) => (
          <Pill key={p} selected={pill === p} onPress={() => setPill(p)}>
            {p}
          </Pill>
        ))}
      </View>
      <Ledge family="done" tone="solid" radius="pill" depth="sm" onPress={press("sixty pill")} faceClassName="px-6 py-2">
        <ThemedText type="meta" className={FAMILY.done.onText}>
          {SIXTY}
        </ThemedText>
      </Ledge>

      <Heading>Effort · v1 bars, paper and navy</Heading>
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

      <Heading>Dimension tokens, labels, tiles</Heading>
      <TokenRows />
      <NavyScreen className="mt-3 flex-none rounded-[20px] p-[18px]">
        <TokenRows />
      </NavyScreen>
      <View className="mt-3 flex-row flex-wrap gap-x-4 gap-y-2">
        {DIMS.map((d) => (
          <DimensionLabel key={d.id} dimensionId={d.id} name={d.name} />
        ))}
      </View>
      <View className="mt-3 flex-row flex-wrap gap-3">
        {DIMENSION_IDS.map((id) => (
          <DimensionTile key={id} dimensionId={id} size={92} />
        ))}
      </View>

      <Heading>Stat tiles</Heading>
      <NavyCard>
        <StatTiles
          items={[
            { label: "Actions done", value: "12" },
            { label: "Programs", value: "1" },
            { label: "Focus", value: "Curiosity" },
          ]}
        />
      </NavyCard>

      <Heading>State views</Heading>
      <StateView
        kind="error"
        heading="Couldn't load today's action."
        body="Try again in a moment."
        action={{ label: "Try again", onPress: press("state retry") }}
      />
      <StateView kind="offline" heading="You're offline." body="Check your connection." notice="Still offline." />
      <StateView kind="empty" heading="No program yet" body="Finish the quiz to start." />

      <Heading>Skeleton</Heading>
      <View className="gap-3">
        <Skeleton className="h-[20px] w-[40%]" />
        <Skeleton className="h-[120px] w-full rounded-[20px]" />
      </View>

      <Heading>Card back</Heading>
      <View className="h-[210px] w-[150px]">
        <CardBack />
      </View>
    </>
  );
}

// ── The gallery ─────────────────────────────────────────────────────────────

export function PrimitivesGallery() {
  const insets = useSafeAreaInsets();
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  // The last piece that fired `onPress`: a drag-off must leave it unchanged.
  const [last, setLast] = useState("nothing yet");
  const press = (name: string) => () => setLast(name);
  // The scheme the gallery forced, handed back when it closes.
  useEffect(() => () => Appearance.setColorScheme("unspecified"), []);

  return (
    <View className="flex-1 bg-canvas dark:bg-canvas-dark">
      <View
        className="border-b-2 border-border px-6 pb-3 dark:border-border-dark"
        style={{ paddingTop: insets.top + 8 }}
      >
        <View className="flex-row items-center justify-between">
          <ThemedText type="subhead">Parts</ThemedText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Toggle light and dark"
            onPress={() => Appearance.setColorScheme(scheme === "dark" ? "light" : "dark")}
            hitSlop={10}
          >
            <ThemedText type="overline">{scheme === "dark" ? "Dark" : "Light"} · switch</ThemedText>
          </Pressable>
        </View>
        <ThemedText type="meta" testID="primitives-last-press" className="mt-1">
          Last press: {last}
        </ThemedText>
      </View>
      <ScrollView
        className="flex-1"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: insets.bottom + 120, paddingHorizontal: 20 }}
      >
        <TypeGroup />
        <IconGroup />
        <SpiderGroup />
        <TilesGroup press={press} />
        <SteppersGroup />
        <SmallPartsGroup />
        <RowsGroup press={press} />
        <KeptGroup press={press} />
      </ScrollView>
    </View>
  );
}
