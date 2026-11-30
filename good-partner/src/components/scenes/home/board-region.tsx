import { useState, type ReactNode } from "react";
import { View } from "react-native";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import { useRegionHeading } from "@/components/stage/region";
import { HUD_ROW, useHudInsets } from "@/components/stage/stage";
import { ThemedText } from "@/components/themed-text";
import { Board } from "@/components/ui/board";
import { DiaryList, type DiaryRow } from "@/components/ui/diary-list";
import { FutureWeekSheet, type FutureCard } from "@/components/ui/future-week-sheet";
import { useActionSummaries } from "@/hooks/use-action";
import { fill } from "@/utils/fill";
import { tileState } from "@/utils/program/tile-state";
import type { CheckInOffer } from "@/utils/scoring/check-in";
import { tileLabelFor, type TodayController } from "./today-controller";

/**
 * The board: the region one screen below Today, where the week's celebration
 * drops the camera and the program's finale lays out the 4 × 5 board (spec §9).
 *
 * The whole program as it stands, from Today's controller — the same day, the
 * same kept tiles, the same kept-day sheet behind a tap. Under the program's
 * name and a title it draws the board with a theme line above each week (a
 * future week's opens a sheet of its five cards), then the diary: the days
 * kept, newest first, which moved here from Today (spec §6.6). It scrolls.
 *
 * The Board piece on Today pans the camera here, and a celebration drops it
 * here to draw its own end state instead: the week's pop-up page, or the
 * program's night board. Kept once visited, like Today and Profile.
 *
 * The HUD's back icon floats over the top of the region (`topFloats`), so the
 * content starts below its row (`HUD_ROW`) and scrolls through it. A
 * celebration's end state has no back icon over it and lays out as it always
 * has.
 *
 * A week whose check-in waits has a "Check in" text button on its theme line:
 * the check-in plays here, over the board (spec §6.7).
 */
export function BoardRegion({
  today,
  celebration,
  onCheckIn,
}: {
  today: TodayController;
  celebration?: ReactNode;
  /** A week's "Check in": the check-in plays in this region. */
  onCheckIn: (offer: CheckInOffer) => void;
}) {
  const heading = useRegionHeading();
  const hud = useHudInsets();
  // The week whose sheet is up. The week stays while the sheet leaves, so its
  // content doesn't vanish under the dismissal.
  const [sheet, setSheet] = useState<{ week: number; open: boolean } | null>(null);
  // Every future week's cards in one fetch, so a sheet opens with its content
  // on frame 0 (nothing loads on a press).
  const { copy, program, board } = today;
  // The weeks whose sheet opens: the current week and those ahead.
  const futureIds = board.weeks.flatMap((w) =>
    w.state !== "kept" ? (board.plans[w.week - 1]?.actionIds ?? []) : [],
  );
  const summariesQ = useActionSummaries(futureIds);
  // A celebration takes the region: nothing of the board's own stays up.
  if (celebration && sheet?.open) setSheet({ ...sheet, open: false });
  if (celebration) return <>{celebration}</>;
  if (!program || today.totalDays === 0) return <View className="flex-1" />;
  const label = tileLabelFor(copy);
  const futureLabel = (week: number, theme: string, firstDay: number) =>
    fill(copy.futureWeekA11y, { week, theme, day: firstDay });

  const diary: DiaryRow[] = today.history;

  const open = sheet === null ? null : board.weeks[sheet.week - 1];
  const plan = sheet === null ? null : board.plans[sheet.week - 1];
  // The board's day: one past the end once every day is kept.
  const boardDay = today.kind === "program-complete" ? today.totalDays + 1 : today.day;
  const cards: FutureCard[] = (plan?.actionIds ?? []).map((id, i) => {
    const summary = summariesQ.data?.[id];
    const n = (open?.firstDay ?? 1) + i;
    const state = tileState(n, boardDay, today.keptToday);
    return {
      face:
        state === "kept" || state === "just" ? "kept" : state === "today" ? "today" : "down",
      title: summary?.title ?? "",
      dayLabel: label(n, state),
      key: id,
      dimensionId: summary?.dimension ?? null,
      dimensionName: board.dimensionName(summary?.dimension),
      minutes:
        summary?.minutes !== undefined && summary.minutes > 0
          ? `${summary.minutes} ${copy.minutesUnit}`
          : null,
    };
  });

  return (
    <View className="flex-1">
      <ScreenShell topInset={hud.top + HUD_ROW}>
        <View className="gap-[4px]">
          <ThemedText
            type="overline"
            numberOfLines={1}
            className="text-content-muted dark:text-content-muted-dark"
          >
            {program.name}
          </ThemedText>
          <ThemedText ref={heading} type="display" accessibilityRole="header">
            {copy.boardTitle}
          </ThemedText>
          <ThemedText type="caption" className="text-content-muted dark:text-content-muted-dark">
            {fill(copy.boardMeta, { weeks: board.weeks.length, days: today.totalDays })}
          </ThemedText>
        </View>
        <View className="py-[8px]">
          <Board
            day={today.kind === "program-complete" ? today.totalDays + 1 : today.day}
            keptToday={today.keptToday}
            totalDays={today.totalDays}
            tileLabel={label}
            weekLabel={(week) => fill(copy.boardWeekLabel, { week })}
            weeks={board.weeks}
            weekLines={{
              nowLabel: copy.nowLabel,
              checkInLabel: copy.checkInRow,
              futureLabel: (w) => futureLabel(w.week, w.theme, w.firstDay),
              onPressFuture: (week) => {
                if (today.busy) return;
                setSheet({ week, open: true });
              },
              onPressCheckIn: (week) => {
                if (today.busy) return;
                const offer = today.checkIn.board(week);
                if (offer) onCheckIn(offer);
              },
              disabled: today.busy,
            }}
            onPressKept={today.openKept}
          />
        </View>
        <DiaryList
          label={copy.diaryLabel}
          rows={diary}
          onPress={today.openKept}
          disabled={today.busy}
          extraLabel={copy.diaryExtra}
          noteLabel={copy.diaryNoteA11y}
          dayLabel={copy.historyRowLabel}
        />
      </ScreenShell>
      <FutureWeekSheet
        open={sheet?.open ?? false}
        onClose={() => setSheet((s) => (s === null ? s : { ...s, open: false }))}
        accessibilityLabel={
          open === null
            ? ""
            : open.state === "future"
              ? futureLabel(open.week, open.theme, open.firstDay)
              : `${open.theme}, ${copy.nowLabel}`
        }
        theme={open?.theme ?? ""}
        outcome={plan?.outcome}
        cards={cards}
        note={copy.futureSheetNote}
      />
    </View>
  );
}
