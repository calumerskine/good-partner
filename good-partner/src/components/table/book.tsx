import { View } from "react-native";
import { DimensionToken } from "@/components/ui/dimension-token";
import { Icon } from "@/components/ui/icon";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Families } from "@/theme";

type BookProps = {
  /** Days in the program: a mint tick each on the left page. */
  totalDays: number;
  /** The six dimensions, for the tokens on the right page. */
  dimensionIds: readonly string[];
  /** 1 at the reference's 300 × 190. */
  scale: number;
};

/** `.book`: two 150 × 190 pages either side of the spine. */
const PAGE_W = 150;
const PAGE_H = 190;
/** `.mtg .mt`: 18px ticks, five a row, 5 apart, on a 2px slab. */
const TICK = 18;
const TICK_GAP = 5;
const TICK_SLAB = 2;
/** `.tokg`: 34px tokens in two columns, 10 between rows and 16 between columns. */
const TOKEN = 34;

/**
 * The program's book, open on its last spread (`finaleL` / `finaleR` in
 * `effects-table.js`): every day kept as a mint tick on the left, the six
 * dimensions on the right. At rest — the cover and the four week pages have
 * turned. Task 26 gathers the board into it closed, opens the cover and turns
 * a page per week; the cover and week spreads are drawn then.
 *
 * The pages are light surfaces on the night: paper in light, `navy-2` with a
 * `navy-track` edge in dark, where the dark card would read as a hole.
 * Decoration: the heading below says what it shows.
 */
export function Book({ totalDays, dimensionIds, scale: s }: BookProps) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const done = Families.done[scheme];
  const tick = TICK * s;
  const page = "items-center justify-center border-[2px] border-card-ledge bg-card dark:border-navy-track-dark dark:bg-navy-2-dark";

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className="flex-row"
      style={{ width: PAGE_W * 2 * s, height: PAGE_H * s }}
    >
      <View
        className={page}
        style={{
          width: PAGE_W * s,
          height: PAGE_H * s,
          borderTopLeftRadius: 16 * s,
          borderBottomLeftRadius: 16 * s,
          borderTopRightRadius: 4 * s,
          borderBottomRightRadius: 4 * s,
        }}
      >
        <View
          className="flex-row flex-wrap"
          style={{ width: (TICK * 5 + TICK_GAP * 4) * s, gap: TICK_GAP * s }}
        >
          {Array.from({ length: totalDays }, (_, i) => (
            <View key={i} style={{ width: tick, height: tick + TICK_SLAB * s }}>
              <View
                className="absolute left-0 bg-done-ledge dark:bg-done-ledge-dark"
                style={{ top: TICK_SLAB * s, width: tick, height: tick, borderRadius: 5 * s }}
              />
              <View
                className="items-center justify-center bg-done-face dark:bg-done-face-dark"
                style={{ width: tick, height: tick, borderRadius: 5 * s }}
              >
                <Icon name="check" size={Math.round(11 * s)} color={done.on} />
              </View>
            </View>
          ))}
        </View>
      </View>
      <View
        className={page}
        style={{
          width: PAGE_W * s,
          height: PAGE_H * s,
          borderTopLeftRadius: 4 * s,
          borderBottomLeftRadius: 4 * s,
          borderTopRightRadius: 16 * s,
          borderBottomRightRadius: 16 * s,
        }}
      >
        <View
          className="flex-row flex-wrap"
          style={{ width: (TOKEN * 2 + 16) * s, columnGap: 16 * s, rowGap: 10 * s }}
        >
          {dimensionIds.map((id) => (
            <DimensionToken key={id} dimensionId={id} size={TOKEN * s} />
          ))}
        </View>
      </View>
    </View>
  );
}
