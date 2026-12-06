// The Me tab as one pure reading (11 §5.1): every hook's value in, what the tab shows out. No component decides
// what to show. Pure: imports `@/` only as types, F2's rules and `fill` by relative path. Checked by
// me-model.check.mjs, which carries the two bugs' guards (#42 and #51; "120 years") by name.
import type { Copy } from "@/constants/copy";
import type { Account } from "@/hooks/account-of";
import type { Clock, DayKey, DimensionId, Instant, LivingSituation, Scores } from "@/types/domain";
import type { Dimension } from "@/utils/sanity/types/app-config";
import { fill } from "../../utils/fill.ts";
import { hiddenEmail, needsConfirm } from "../../utils/loop/account.ts";
import { bandOf, blindSpotFact, together } from "../../utils/loop/me-facts.ts";
import { gains as gainsOf, lowest, strongest } from "../../utils/loop/scores.ts";
import { clock, mondayOf } from "../../utils/loop/time.ts";

/** This week's target where there is no position (between programs). */
export const ME_WEEK_TARGET = 5;
/** Above this nothing is printed for time together: the server's bound on `relationship_age_months` (Rulings §9). */
export const ME_MAX_TOGETHER_MONTHS = 1200;

/** `claimCode` and `claimAddress`: the claim sheet opened on its code or its address step (ruling 30). */
export type MeSheet = "signout" | "signoutOthers" | "delete" | "letter" | "claimCode" | "claimAddress" | null;
export type Permission = "granted" | "denied" | "undetermined";

export type MeInputs = {
  status: "loading" | "error" | "ready";
  scores: Scores | null;
  baseline: Scores | null;
  key: DayKey;
  sinceKey: DayKey | null;
  /** Every run's. */
  completions: { dayKey: DayKey }[];
  /** The run in hand's primary dimension. */
  focus: DimensionId | null;
  living: LivingSituation | null;
  months: number | null;
  blindspot: DimensionId | null;
  settings: { morning: Clock; evening: Clock; morningChangedOn: DayKey | null; offers: boolean };
  account: Account | null;
  permission: Permission;
  premium: boolean;
  entLoading: boolean;
  letter: { text: string | null; sealedAt: Instant | null; openedAt: Instant | null };
  dimensions: Dimension[];
  target: number | null;
};

export type GraphPoint = { id: DimensionId; name: string; score: number };

export type MeModel = {
  kind: "loading" | "error" | "empty" | "full";
  heading: string | null;
  line: string | null;
  pro: boolean;
  stats: {
    done: string;
    week: string;
    /** `week` split around the count: the lab sets the count at 26 Black and the rest at 15 Bold. */
    weekParts: WeekParts;
    focus: DimensionId | null;
    focusName: string;
  };
  confirm: boolean;
  graph: { points: GraphPoint[]; gains: Partial<Scores>; ghost: Scores | null; label: string } | null;
  insights: { id: DimensionId; label: string; line: string }[];
  letterRow: { date: string } | null;
  morning: { value: string; sub: string };
  evening: { value: string; sub: string };
  offers: { on: boolean; inert: boolean };
  notificationLine: "turnOn" | "openSettings" | null;
  manage: boolean;
  subscriberWarning: boolean;
  signOutLoses: boolean;
  /** "Sign out other devices" is in the foot: an account that can be signed in on another device. */
  signOutOthers: boolean;
};

/** Whether the scores cover every dimension the config names. A gap is a contract break: the error state, never
 *  "no scores" and never a throw at render (review 11, finding 1). */
function covers(scores: Scores, dimensions: Dimension[]): boolean {
  return dimensions.length > 0 && dimensions.every((d) => typeof scores[d.id] === "number" && Number.isFinite(scores[d.id]));
}

export type WeekParts = { before: string; value: string; after: string };

/** A template split around one placeholder, the rest filled. Without the placeholder the whole line is the value. */
export function fillAround(template: string, key: string, vars: Record<string, string | number>): WeekParts {
  const mark = `{${key}}`;
  const at = template.indexOf(mark);
  if (at < 0) return { before: "", value: fill(template, vars), after: "" };
  return {
    before: fill(template.slice(0, at), vars),
    value: String(vars[key]),
    after: fill(template.slice(at + mark.length), vars),
  };
}

export function meModel(i: MeInputs, copy: Copy): MeModel {
  const kept = copy.me.kept;
  const settled = !i.entLoading;
  const kind: MeModel["kind"] =
    i.status === "loading"
      ? "loading"
      : i.status === "error"
        ? "error"
        : i.scores === null
          ? "empty"
          : covers(i.scores, i.dimensions)
            ? "full"
            : "error";
  const full = kind === "full" && i.scores !== null;
  const nameOf = (id: DimensionId) => i.dimensions.find((d) => d.id === id)?.name ?? "";

  let graph: MeModel["graph"] = null;
  let insights: MeModel["insights"] = [];
  if (full && i.scores) {
    const scores = i.scores;
    const points = i.dimensions.map((d) => ({ id: d.id, name: d.name, score: scores[d.id] }));
    const gains = i.baseline ? gainsOf(scores, i.baseline) : {};
    const moved = Object.keys(gains).length > 0;
    graph = { points, gains, ghost: moved ? i.baseline : null, label: chartLabel(points, gains, copy) };
    insights = insightsOf(scores, i.dimensions, i.blindspot, copy);
  }

  const weekVars = { n: thisWeekCount(i.completions, i.key), target: i.target ?? ME_WEEK_TARGET };

  const morningToday = i.settings.morningChangedOn !== null && i.settings.morningChangedOn === i.key;
  const granted = i.permission === "granted";
  const letterRow =
    full && i.letter.text && i.letter.openedAt
      ? { date: fill(copy.today.programEnd.letterDate, { date: longDate(i.letter.sealedAt ?? i.letter.openedAt) }) }
      : null;

  return {
    kind,
    heading: identityHeading(i.account, copy),
    line: identityLine({ living: i.living, months: i.months, sinceKey: i.sinceKey, key: i.key }, copy),
    pro: i.premium && settled,
    stats: full
      ? {
          done: String(i.completions.length),
          week: fill(copy.me.progress.statThisWeekValue, weekVars),
          weekParts: fillAround(copy.me.progress.statThisWeekValue, "n", weekVars),
          focus: i.focus,
          focusName: i.focus ? nameOf(i.focus) : kept.empty,
        }
      : {
          done: kept.empty,
          week: kept.empty,
          weekParts: { before: "", value: kept.empty, after: "" },
          focus: null,
          focusName: kept.empty,
        },
    confirm: needsConfirm(i.account),
    graph,
    insights,
    letterRow,
    morning: {
      value: clock(i.settings.morning),
      sub: morningToday ? copy.me.settings.morningFromTomorrow : copy.me.settings.morningSub,
    },
    evening: { value: clock(i.settings.evening), sub: copy.me.settings.eveningSub },
    offers: { on: granted && i.settings.offers, inert: !granted },
    notificationLine: notificationLine(i.permission),
    manage: i.premium && settled,
    subscriberWarning: i.premium && settled,
    signOutLoses: signOutLoses(i.account),
    signOutOthers: i.account !== null && !signOutLoses(i.account),
  };
}

/** Strongest and Where to grow on today's scores, then the blind spot when one was named (call 26). */
function insightsOf(scores: Scores, dimensions: Dimension[], blindspot: DimensionId | null, copy: Copy): MeModel["insights"] {
  const kept = copy.me.kept;
  const order = dimensions.map((d) => d.id);
  const dim = (id: DimensionId) => dimensions.find((d) => d.id === id) as Dimension;
  const rows: MeModel["insights"] = [];
  const top = strongest(scores, order);
  const low = lowest(scores, order);
  if (top) rows.push({ id: top, label: kept.strongest, line: insightOf(dim(top), scores[top], copy) });
  if (low) rows.push({ id: low, label: kept.grow, line: insightOf(dim(low), scores[low], copy) });
  const fact = blindSpotFact(blindspot, scores, order);
  if (fact && order.includes(fact.picked))
    rows.push({
      id: fact.picked,
      label: kept.blindSpot,
      line: fill(fact.kind === "match" ? kept.blindSpotMatch : kept.blindSpotDiffer, {
        picked: dim(fact.picked).name,
        lowest: dim(fact.lowest).name,
      }),
    });
  return rows;
}

/** Who this is: the address, or how they signed in where there is none worth showing. Null for a guest. */
export function identityHeading(account: Account | null, copy: Copy): string | null {
  if (!account || account.via === "guest") return null;
  const signedIn = copy.me.account.signedInWith;
  if (hiddenEmail(account)) return fill(signedIn, { provider: copy.me.account.providerApple });
  if (account.email) return account.email;
  if (account.via === "apple") return fill(signedIn, { provider: copy.me.account.providerApple });
  if (account.via === "google") return fill(signedIn, { provider: copy.me.account.providerGoogle });
  return null;
}

/** "Living together · 6 years": either part is left out when unknown, and a stored months value past the server's
 *  bound is never printed (the "120 years" guard). Null when both are unknown. */
export function identityLine(
  i: { living: LivingSituation | null; months: number | null; sinceKey: DayKey | null; key: DayKey },
  copy: Copy,
): string | null {
  const living = i.living ? copy.me.kept.living[i.living] : null;
  const sane = i.months !== null && i.months <= ME_MAX_TOGETHER_MONTHS ? i.months : null;
  const span = together({ months: sane, sinceKey: i.sinceKey, nowKey: i.key });
  const unit = {
    years: copy.me.kept.yearsTogether,
    year: copy.me.kept.yearTogether,
    months: copy.me.identity.monthsTogether,
    month: copy.me.identity.monthTogether,
  };
  const time = span ? fill(unit[span.unit], { n: span.n }) : null;
  if (living && time) return fill(copy.me.identity.identityLine, { living, together: time });
  return living ?? time;
}

/** Completions on or after the Monday of `key`'s week, across runs, uncapped (M §4.3). */
export function thisWeekCount(completions: { dayKey: DayKey }[], key: DayKey): number {
  const monday = mondayOf(key);
  return completions.filter((c) => c.dayKey >= monday).length;
}

/** A dimension's line: its band's copy after its name, or the name alone where the bands leave a gap. */
export function insightOf(d: Dimension, score: number, copy: Copy): string {
  const band = bandOf(d.bands, score);
  return band ? fill(copy.me.progress.insightLine, { dimension: d.name, band: band.copy }) : d.name;
}

/** The graph, said once: every dimension with its score, and "up n" only where it grew. */
export function chartLabel(points: GraphPoint[], gains: Partial<Scores>, copy: Copy): string {
  const values = points
    .map((p) => {
      const n = gains[p.id];
      return n && n > 0
        ? fill(copy.me.progress.chartValueGainA11y, { name: p.name, score: p.score, n })
        : fill(copy.me.kept.chartValueA11y, { name: p.name, score: p.score });
    })
    .join(", ");
  return fill(copy.me.kept.chartA11y, { values });
}

/** What sits under the settings for each permission state. */
export function notificationLine(p: Permission): "turnOn" | "openSettings" | null {
  return p === "undetermined" ? "turnOn" : p === "denied" ? "openSettings" : null;
}

/** Signing out loses the account: an email never confirmed, or a guest. Cancel is then the main button. */
export function signOutLoses(account: Account | null): boolean {
  return needsConfirm(account) || account?.via === "guest";
}

/** "6 December": the local day an instant falls on, en-GB. */
export function longDate(at: Instant): string {
  return new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "long" });
}
