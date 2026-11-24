import type { ReactNode } from "react";
import { View } from "react-native";
import Animated, { useAnimatedStyle, type SharedValue } from "react-native-reanimated";
import { DimensionTile } from "@/components/ui/dimension-tile";
import { DimensionToken } from "@/components/ui/dimension-token";
import { Icon } from "@/components/ui/icon";
import { Motion } from "@/constants/motion";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Families } from "@/theme";
import { bookAt, leafAt } from "./program-pose";

type BookProps = {
  /** Days in the program: a mint tick each on the left page. */
  totalDays: number;
  /** The six dimensions, for the tokens on the right page. */
  dimensionIds: readonly string[];
  /** 1 at the reference's 300 × 190. */
  scale: number;
  /**
   * `celebrate-program` on the finale's clock: the closed book rises, the
   * cover opens and a page turns for each week (`weeks`: each week's
   * dimension, for its left page). Without it the book is drawn at rest.
   */
  motion?: { t: SharedValue<number>; weeks: readonly string[] };
};

/** `.book`: two 150 × 190 pages either side of the spine. */
const PAGE_W = 150;
const PAGE_H = 190;
/** `.mtg .mt`: 18px ticks, five a row, 5 apart, on a 2px slab. */
const TICK = 18;
const TICK_GAP = 5;
const TICK_SLAB = 2;
/** `.mts .mt`: a week page's five 30 × 26 ticks, 7 apart, on a 3px slab. */
const WEEK_TICK = { w: 30, h: 26, gap: 7, slab: 3, radius: 8, glyph: 15 };
/** `.tokg`: 34px tokens in two columns, 10 between rows and 16 between columns. */
const TOKEN = 34;
/** `leftPage`: the week's dimension tile. */
const WEEK_TILE = 92;
/** `.pg.cover .dkmark.big`. */
const COVER_MARK = 72;
const LEAVES = 5;

const P = Motion.program;

const PAGE =
  "items-center justify-center overflow-hidden border-[2px] border-card-ledge bg-card dark:border-navy-track-dark dark:bg-navy-2-dark";
const COVER =
  "items-center justify-center overflow-hidden border-[2px] border-navy-track bg-navy-2 dark:border-navy-track-dark dark:bg-navy-2-dark";

/** A page of the open book: the left one rounds its outer (left) corners, the right one its right. */
function Page({
  side,
  s,
  cover = false,
  children,
}: {
  side: "l" | "r";
  s: number;
  cover?: boolean;
  children: ReactNode;
}) {
  const outer = 16 * s;
  const inner = 4 * s;
  return (
    <View
      className={cover ? COVER : PAGE}
      style={{
        width: PAGE_W * s,
        height: PAGE_H * s,
        borderTopLeftRadius: side === "l" ? outer : inner,
        borderBottomLeftRadius: side === "l" ? outer : inner,
        borderTopRightRadius: side === "r" ? outer : inner,
        borderBottomRightRadius: side === "r" ? outer : inner,
      }}
    >
      {children}
    </View>
  );
}

/** A mint tick on its slab (`.mt`). */
function Tick({ w, h, slab, radius, glyph }: { w: number; h: number; slab: number; radius: number; glyph: number }) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  return (
    <View style={{ width: w, height: h + slab }}>
      <View
        className="absolute left-0 bg-done-ledge dark:bg-done-ledge-dark"
        style={{ top: slab, width: w, height: h, borderRadius: radius }}
      />
      <View
        className="items-center justify-center bg-done-face dark:bg-done-face-dark"
        style={{ width: w, height: h, borderRadius: radius }}
      >
        <Icon name="check" size={glyph} color={Families.done[scheme].on} />
      </View>
    </View>
  );
}

/** `finaleL`: every day kept, a small tick each. */
function KeptPage({ totalDays, s }: { totalDays: number; s: number }) {
  const tick = TICK * s;
  return (
    <Page side="l" s={s}>
      <View
        className="flex-row flex-wrap"
        style={{ width: (TICK * 5 + TICK_GAP * 4) * s, gap: TICK_GAP * s }}
      >
        {Array.from({ length: totalDays }, (_, i) => (
          <Tick
            key={i}
            w={tick}
            h={tick}
            slab={TICK_SLAB * s}
            radius={5 * s}
            glyph={Math.round(11 * s)}
          />
        ))}
      </View>
    </Page>
  );
}

/** `finaleR`: the six dimensions. */
function TokensPage({ dimensionIds, s }: { dimensionIds: readonly string[]; s: number }) {
  return (
    <Page side="r" s={s}>
      <View
        className="flex-row flex-wrap"
        style={{ width: (TOKEN * 2 + 16) * s, columnGap: 16 * s, rowGap: 10 * s }}
      >
        {dimensionIds.map((id) => (
          <DimensionToken key={id} dimensionId={id} size={TOKEN * s} />
        ))}
      </View>
    </Page>
  );
}

/** `leftPage`: a week's dimension, on the left of its spread. */
function WeekPage({ dimensionId, s }: { dimensionId: string; s: number }) {
  return (
    <Page side="l" s={s}>
      <DimensionTile dimensionId={dimensionId} size={WEEK_TILE * s} />
    </Page>
  );
}

/** `rightPage`: the week's five days, kept. */
function WeekDaysPage({ s }: { s: number }) {
  const k = WEEK_TICK;
  return (
    <Page side="r" s={s}>
      <View style={{ gap: k.gap * s }}>
        {Array.from({ length: 5 }, (_, i) => (
          <Tick
            key={i}
            w={k.w * s}
            h={k.h * s}
            slab={k.slab * s}
            radius={k.radius * s}
            glyph={Math.round(k.glyph * s)}
          />
        ))}
      </View>
    </Page>
  );
}

/** The navy cover with the two-shapes mark. */
function CoverPage({ s }: { s: number }) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  return (
    <Page side="r" s={s} cover>
      <Icon name="pair" size={Math.round(COVER_MARK * s)} color={Families.action[scheme].face} />
    </Page>
  );
}

/**
 * The program's book (`finaleL` / `finaleR` in `effects-table.js`): every day
 * kept as a mint tick on the left, the six dimensions on the right.
 *
 * At rest it lies open on that last spread. With `motion` it plays
 * `celebrate-program`'s book: it rises closed (only its cover, centred), the
 * cover opens as it slides to centre, and a page turns for each week — each
 * page's front the week's five days, its back the next week's dimension, the
 * last back the kept-days page. A leaf is two views, never one with a hidden
 * back face (unreliable nested in 3D on both platforms): its front on the
 * right half turning about the spine until 90°, then its back on the left
 * half turning down from 90°, each above the leaves under it.
 *
 * The pages are light surfaces on the night: paper in light, `navy-2` with a
 * `navy-track` edge in dark, where the dark card would read as a hole.
 * Decoration: the heading below says what it shows.
 */
export function Book({ totalDays, dimensionIds, scale: s, motion }: BookProps) {
  if (!motion) {
    return (
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        className="flex-row"
        style={{ width: PAGE_W * 2 * s, height: PAGE_H * s }}
      >
        <KeptPage totalDays={totalDays} s={s} />
        <TokensPage dimensionIds={dimensionIds} s={s} />
      </View>
    );
  }
  return <TurningBook totalDays={totalDays} dimensionIds={dimensionIds} s={s} motion={motion} />;
}

function TurningBook({
  totalDays,
  dimensionIds,
  s,
  motion,
}: {
  totalDays: number;
  dimensionIds: readonly string[];
  s: number;
  motion: NonNullable<BookProps["motion"]>;
}) {
  const { t, weeks } = motion;
  const bookStyle = useAnimatedStyle(() => {
    const b = bookAt(t.get(), P, Motion.spring.bounce, Motion.bezier.inOut);
    return {
      opacity: b.opacity,
      transform: [{ translateX: b.x * s }, { translateY: b.y * s }, { scale: b.scale }],
    };
  });
  const baseStyle = useAnimatedStyle(() => ({
    opacity: bookAt(t.get(), P, Motion.spring.bounce, Motion.bezier.inOut).base,
  }));
  const week = (i: number) => weeks[i] ?? weeks[weeks.length - 1] ?? "";

  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[{ width: PAGE_W * 2 * s, height: PAGE_H * s }, bookStyle]}
    >
      <Animated.View style={[{ position: "absolute", left: 0, top: 0 }, baseStyle]}>
        <KeptPage totalDays={totalDays} s={s} />
      </Animated.View>
      <View style={{ position: "absolute", left: PAGE_W * s, top: 0 }}>
        <TokensPage dimensionIds={dimensionIds} s={s} />
      </View>
      {Array.from({ length: LEAVES }, (_, k) => (
        <Leaf
          key={k}
          k={k}
          t={t}
          s={s}
          front={k === 0 ? <CoverPage s={s} /> : <WeekDaysPage s={s} />}
          back={
            k < LEAVES - 1 ? (
              <WeekPage dimensionId={week(k)} s={s} />
            ) : (
              <KeptPage totalDays={totalDays} s={s} />
            )
          }
        />
      ))}
    </Animated.View>
  );
}

/** One leaf: its front on the right of the spine, its back on the left. */
function Leaf({
  k,
  t,
  s,
  front,
  back,
}: {
  k: number;
  t: SharedValue<number>;
  s: number;
  front: ReactNode;
  back: ReactNode;
}) {
  const frontStyle = useAnimatedStyle(() => {
    const a = leafAt(t.get(), k, P, Motion.bezier.inOut);
    return {
      opacity: a < 90 ? 1 : 0,
      transform: [{ perspective: P.perspective }, { rotateY: `${-a}deg` }],
    };
  });
  const backStyle = useAnimatedStyle(() => {
    const a = leafAt(t.get(), k, P, Motion.bezier.inOut);
    return {
      opacity: a >= 90 ? 1 : 0,
      transform: [{ perspective: P.perspective }, { rotateY: `${180 - a}deg` }],
    };
  });
  return (
    <>
      <Animated.View
        style={[
          {
            position: "absolute",
            left: PAGE_W * s,
            top: 0,
            zIndex: 20 - k,
            transformOrigin: "left center",
          },
          frontStyle,
        ]}
      >
        {front}
      </Animated.View>
      <Animated.View
        style={[
          { position: "absolute", left: 0, top: 0, zIndex: 20 + k, transformOrigin: "right center" },
          backStyle,
        ]}
      >
        {back}
      </Animated.View>
    </>
  );
}
