import { StatusBar } from "expo-status-bar";
import { useWindowDimensions, View } from "react-native";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import { Book } from "@/components/table/book";
import { Emblem } from "@/components/table/emblem";
import { ThemedText } from "@/components/themed-text";
import { Board } from "@/components/ui/board";
import { OnNavyProvider } from "@/components/ui/navy";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Families, ScreenGutter } from "@/theme";
import { resolveDimension } from "@/utils/theme/dimension-style";
import type { TileState } from "@/utils/program/tile-state";

type ProgramEndProps = {
  heading: string;
  body: string;
  /** The board as one element: "20 days, every one kept". */
  boardLabel: string;
  dimensionIds: readonly string[];
  board: {
    day: number;
    keptToday: boolean;
    totalDays: number;
    tileLabel: (day: number, state: TileState) => string;
    weekLabel: (week: number) => string;
  };
};

/** `.bookarea`: 350 × 290, the book at (25, 34), the emblem at (120, 74). */
const AREA_W = 350;
const AREA_H = 290;
const BOOK_X = 25;
const BOOK_Y = 34;
const EMBLEM_X = 120;
const EMBLEM_Y = 74;
const EMBLEM = 110;
/** `FIG6`: the six faces standing round the book, one per dimension: left, top, size. */
const FACES: readonly [number, number, number][] = [
  [2, 30, 48],
  [300, 22, 52],
  [-6, 176, 42],
  [306, 168, 46],
  [44, 238, 30],
  [276, 240, 34],
];

/**
 * `celebrate-program` at rest, on the night board (`r-night`): the book open
 * on its last spread with the emblem standing out of the fold, the six faces
 * standing round it, "{Program}, complete", and the board laid back out, every
 * tile mint. The ground is navy (the scene has set the night) and the status
 * bar's glyphs go light with it. "See how you've changed" is the scene's
 * footer.
 *
 * Task 26 plays it: the pull-out, the board gathered into the book, the pages
 * turning, the emblem standing up, the confetti.
 */
export function ProgramEnd({ heading, body, boardLabel, dimensionIds, board }: ProgramEndProps) {
  const { width } = useWindowDimensions();
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const s = Math.min(1, (width - ScreenGutter * 2) / AREA_W);

  return (
    <OnNavyProvider value>
      <StatusBar style="light" />
      <ScreenShell>
        <View className="gap-[16px]">
          <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            className="self-center"
            style={{ width: AREA_W * s, height: AREA_H * s }}
          >
            {FACES.map(([left, top, size], i) => (
              <View
                key={i}
                style={{
                  position: "absolute",
                  left: left * s,
                  top: top * s,
                  width: size * s,
                  height: size * s,
                  borderRadius: 999,
                  backgroundColor:
                    Families[resolveDimension(dimensionIds[i]).family][scheme].face,
                }}
              />
            ))}
            <View style={{ position: "absolute", left: BOOK_X * s, top: BOOK_Y * s }}>
              <Book totalDays={board.totalDays} dimensionIds={dimensionIds} scale={s} />
            </View>
            {/* The emblem's box includes its ring, so it is offset by the ring. */}
            <View style={{ position: "absolute", left: EMBLEM_X * s - 6, top: EMBLEM_Y * s - 6 }}>
              <Emblem size={EMBLEM * s} />
            </View>
          </View>
          <View className="items-center gap-[4px]">
            <ThemedText type="display" accessibilityRole="header" className="text-center">
              {heading}
            </ThemedText>
            <ThemedText type="body" className="text-center text-navy-muted dark:text-navy-muted-dark">
              {body}
            </ThemedText>
          </View>
          <View accessible accessibilityLabel={boardLabel}>
            <Board {...board} />
          </View>
        </View>
      </ScreenShell>
    </OnNavyProvider>
  );
}
