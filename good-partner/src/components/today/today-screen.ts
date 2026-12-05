// Which body Today draws, which controls it offers and in what order (07 §5.1). Pure: imports `@/` only as types and
// its siblings by relative path. Checked by today-screen.check.mjs, which drives F2's `today()` for every row of M §4.2.
import type { NavIntent } from "@/components/shell/nav";
import type { DayKey, DayState, WallMs } from "@/types/domain";
import type { TodayView } from "@/utils/loop/types";

export type Body =
  "skeleton" | "error" | "noProgram" | "card" | "done" | "rest" | "locked";

/** The body for the loop's status and view (07 §4.2). */
export function bodyOf(
  status: "loading" | "error" | "ready",
  view: TodayView,
): Body {
  if (status === "loading") return "skeleton";
  if (status === "error") return "error";
  switch (view.kind) {
    case "pending":
      return "skeleton";
    case "no-program":
      return "noProgram";
    case "card":
      return "card";
    case "locked":
      return "locked";
    case "done":
      return view.final ? "rest" : "done";
    case "complete":
      return "rest";
  }
}

export type CardLink = "notToday" | "swap" | "remindMe" | "didItAfterAll";
export type CardControls = {
  main: "imOnIt" | "didIt" | null;
  links: CardLink[];
  above: "carriedOver" | null;
};

/** The card body's pinned controls, left to right (07 §4.3). */
export function cardControls(i: {
  state: DayState;
  carried: boolean;
  swapShown: boolean;
  remindShown: boolean;
}): CardControls {
  const above = i.carried && i.state !== "closed" ? "carriedOver" : null;
  if (i.state === "closed")
    return { main: null, links: ["didItAfterAll"], above };
  const links: CardLink[] = [];
  if (i.state === "active" && i.remindShown) links.push("remindMe");
  links.push("notToday");
  if (i.swapShown) links.push("swap");
  return { main: i.state === "active" ? "didIt" : "imOnIt", links, above };
}

/** The swap link: a swap left, this slot not swapped yet, and something to swap to (risk 6). */
export function swapShown(i: {
  perProgram: number;
  swapsUsed: number;
  slotSwapped: boolean;
  target: string | null;
}): boolean {
  return i.perProgram - i.swapsUsed > 0 && !i.slotSwapped && i.target !== null;
}

/** Swaps left before this one: what the link shows. */
export function swapsLeft(i: {
  perProgram: number;
  swapsUsed: number;
}): number {
  return Math.max(0, i.perProgram - i.swapsUsed);
}

export type DoneBlock =
  "card" | "score" | "stageMoment" | "note" | "nextLine" | "tail";

/** Done's blocks, top to bottom, after the header (round 4 §3). */
export function doneBlocks(i: {
  slot: number;
  hasNote: boolean;
  nextSlot: number | null;
}): DoneBlock[] {
  const out: DoneBlock[] = ["card", i.slot % 5 === 0 ? "stageMoment" : "score"];
  if (i.hasNote) out.push("note");
  if (i.nextSlot !== null && i.nextSlot <= 20) out.push("nextLine");
  out.push("tail");
  return out;
}

/** Done's button section, in order. */
export function tailItems(i: {
  notice: boolean;
  canOneMore: boolean;
  hasNote: boolean;
}): ("notice" | "oneMore" | "addNote")[] {
  const out: ("notice" | "oneMore" | "addNote")[] = [];
  if (i.notice) out.push("notice");
  if (i.canOneMore) out.push("oneMore");
  if (!i.hasNote) out.push("addNote");
  return out;
}

/** Later today is offered only when its page would hold something. */
export function laterShown(i: { options: number; custom: boolean }): boolean {
  return i.options > 0 || i.custom;
}

const CUSTOM_ROOM = 45 * 60_000;

/** Custom is offered while the next morning is more than 45 minutes away. */
export function customShown(now: WallMs, nextMorning: WallMs): boolean {
  return nextMorning - now > CUSTOM_ROOM;
}

/** What to do with the evening notification's Did it, on this render (07 §4.8). */
export function intentStep(i: {
  intent: NavIntent | null;
  status: "loading" | "error" | "ready";
  view: TodayView;
  /** A write is out or a beat waits at its gate: the intent waits for it rather than being spent. */
  busy?: boolean;
}): "none" | "wait" | "run" | "drop" {
  if (!i.intent) return "none";
  if (i.status !== "ready" || i.view.kind === "pending" || i.busy)
    return "wait";
  return i.view.kind === "card" ? "run" : "drop";
}

export type DealKind = "arrive" | "oneMore" | "swap" | "fade" | "none";
export type DealCause = "mount" | "coldStart" | "oneMore" | "swap" | "return";

/** The device mark of a dealt card: one deal per card per day. */
export const dealMark = (key: DayKey, slot: number): string => `${key}:${slot}`;

/** How the card on screen arrives (07 §4.4). Reduce Motion turns every flight into a fade, and a fade into nothing. */
export function dealKindOf(i: {
  mark: string | null;
  key: DayKey;
  slot: number;
  cause: DealCause;
  reduced: boolean;
}): DealKind {
  let kind: DealKind;
  if (i.cause === "oneMore") kind = "oneMore";
  else if (i.cause === "swap") kind = "swap";
  else if (i.mark !== dealMark(i.key, i.slot)) kind = "arrive";
  else kind = i.cause === "coldStart" ? "fade" : "none";
  if (!i.reduced) return kind;
  return kind === "fade" || kind === "none" ? "none" : "fade";
}

/**
 * `today-ring-pulse` (07 §4.4): which header tile pulses once for a deal, and after how long from the deal's start.
 * The current tile, at `at.arrive` on an arrive and `at.dealt` (contact + 10) after One more today; nothing on a swap
 * (07: "no ring pulse"), a fade (Reduce Motion) or no deal.
 */
export function ringPulseOf(
  kind: DealKind,
  tiles: { n: number; state: string }[],
  at: { arrive: number; dealt: number },
): { tile: number; delay: number } | null {
  const delay = kind === "arrive" ? at.arrive : kind === "oneMore" ? at.dealt : null;
  const current = tiles.find((t) => t.state === "current");
  return delay === null || !current ? null : { tile: current.n, delay };
}
