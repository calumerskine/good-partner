import Animated, {
  cancelAnimation,
  FadeOut,
  LinearTransition,
  useAnimatedReaction,
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  type EasingFunction,
  type EasingFunctionFactory,
  type EntryExitAnimationFunction,
  type SharedValue,
} from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { createContext, use, useEffect, useState, type ReactNode } from 'react'
import { View } from 'react-native'
import { Motion } from '@/constants/motion'
import { useReduceMotion } from '@/hooks/use-reduce-motion'

/**
 * The arrival's skip (catalogue `content-rise`, rule 6: "a touch-down anywhere
 * snaps the pending beats of an arrival"). `ArrivalScope` counts touch-downs
 * anywhere inside it without taking the touch; every arrival effect inside
 * snaps its own progress values to 1 when the count moves.
 */
const ArrivalCtx = createContext<SharedValue<number> | null>(null)

export function ArrivalScope({ children }: { children: ReactNode }) {
  const touches = useSharedValue(0)
  return (
    <ArrivalCtx value={touches}>
      {/* `onTouchStart` observes the touch; it never becomes the responder, so
          the press, the scroll and the field below all still get it. */}
      <View className="flex-1" onTouchStart={() => touches.set(touches.get() + 1)}>
        {children}
      </View>
    </ArrivalCtx>
  )
}

/**
 * Snaps every value to 1 on the next touch-down inside the nearest
 * `ArrivalScope`. For arrival progress values that run 0 → 1. Off a scope it
 * does nothing.
 */
export function useSnapOnTouch(values: SharedValue<number>[]) {
  const fallback = useSharedValue(0)
  const touches = use(ArrivalCtx) ?? fallback
  useAnimatedReaction(
    () => touches.get(),
    (now, before) => {
      if (before === null || now === before) return
      for (const v of values) {
        cancelAnimation(v)
        v.set(1)
      }
    },
  )
}

/**
 * Calls `onTouch` on the JS thread at each touch-down inside the nearest
 * `ArrivalScope`: for an arrival driven by a clip rather than progress values
 * (Today's `deal-in`, which a touch anywhere finishes). Off a scope it never
 * fires.
 */
export function useOnArrivalTouch(onTouch: () => void) {
  const fallback = useSharedValue(0)
  const touches = use(ArrivalCtx) ?? fallback
  useAnimatedReaction(
    () => touches.get(),
    (now, before) => {
      if (before === null || now === before) return
      scheduleOnRN(onTouch)
    },
  )
}

const RiseSettledCtx = createContext(false)

/**
 * Content that arrives already in place: every `Rise` mounted inside while
 * `settled` holds skips its rise (a step the camera pans to is on the table
 * already — `table-flow`). Read once, at the `Rise`'s mount.
 */
export function RiseSettled({ settled, children }: { settled: boolean; children: React.ReactNode }) {
  return <RiseSettledCtx value={settled}>{children}</RiseSettledCtx>
}

const RiseHoldCtx = createContext(false)

/**
 * Content whose arrival waits for its moment: every `Rise` inside holds at its
 * start (unseen, 12 px low) while `held`, and plays its own rise — delay and
 * all — once it clears. The next-program screen holds its entry deal until
 * the camera has landed on it, so the show plays on arrival, not under the
 * pan. A `Rise` mounted after it clears plays at once, as anywhere else.
 */
export function RiseHold({ held, children }: { held: boolean; children: React.ReactNode }) {
  return <RiseHoldCtx value={held}>{children}</RiseHoldCtx>
}

type RiseProps = {
  /** Position in reading order; later blocks arrive later, capped. */
  index?:   number
  /**
   * `full` (default): the arrival above. `quick`: a block dealt again in
   * place (the next-program offer, re-dealt when the answer changes, maybe
   * several times in a row): no lead-in, `stagger.item` apart, over
   * `duration.fast`, so the fifth block lands by 270 ms. Reduce Motion is the
   * same Fade either way.
   */
  pace?:    "full" | "quick"
  children: React.ReactNode
}

/**
 * `content-rise`: a block of content arrives 12 px low and eases up into
 * place over `Motion.duration.base`, cubic out. Delay is 100 ms plus 80 ms per
 * block, capped at the fifth (320 ms). Under Reduce Motion it is the Fade
 * form: opacity only, 100 ms, no travel and no delay. A touch-down anywhere in
 * the screen (`ArrivalScope`) lands every pending block at once. Wrap only the
 * blocks in the first viewport; the rest render in place.
 */
export function Rise({ index = 0, pace = "full", children }: RiseProps) {
  // Mounted already in place (`RiseSettled`): it stays there for good.
  const [settled] = useState(use(RiseSettledCtx))
  const held = use(RiseHoldCtx)
  const progress = useSharedValue(settled ? 1 : 0)
  const reduceMotion = useReduceMotion()
  useSnapOnTouch([progress])
  const quick = pace === "quick"
  // Reduce Motion is the Fade form with no stagger: every block lands together.
  const delay = reduceMotion
    ? 0
    : quick
      ? Math.min(Motion.stagger.item * index, Motion.stagger.item * 4)
      : 100 + Math.min(Motion.stagger.base * index, Motion.stagger.base * 4)
  const duration = reduceMotion
    ? Motion.reduce.fade
    : quick
      ? Motion.duration.fast
      : Motion.duration.base

  useEffect(() => {
    // Held (`RiseHold`): stays at its start until the hold clears.
    if (settled || held) return
    progress.set(
      withDelay(
        delay,
        withTiming(1, { duration, easing: Motion.easing.out }),
      ),
    )
  }, [settled, held, delay, duration, progress])

  const style = useAnimatedStyle(() => ({
    opacity: progress.get(),
    transform: reduceMotion
      ? []
      : [{ translateY: (1 - progress.get()) * Motion.distance.rise }],
  }))

  return <Animated.View style={style}>{children}</Animated.View>
}

const NUDGE = Motion.distance.nudge
const BASE = Motion.duration.base
const EASE_OUT = Motion.easing.out

/**
 * The arrival `field-error`'s message, `inline-notice` and `inline-reveal`
 * share: opacity 0 → 1 and 8px up into place over `dur-base`, ease-out. Under
 * Reduce Motion Reanimated lands it at once (the Snap form).
 */
export const nudgeIn: EntryExitAnimationFunction = () => {
  'worklet'
  return {
    initialValues: { opacity: 0, transform: [{ translateY: NUDGE }] },
    animations: {
      opacity: withTiming(1, { duration: BASE, easing: EASE_OUT }),
      transform: [{ translateY: withTiming(0, { duration: BASE, easing: EASE_OUT }) }],
    },
  }
}

/** Their leaving: a fade over `dur-fast`. */
export const fadeAway = FadeOut.duration(Motion.duration.fast)

/**
 * Siblings pushed by an inline arrival move on `spring-settle` (catalogue
 * `inline-reveal`, `field-error`, `inline-notice`) instead of jumping.
 */
export const settleLayout = LinearTransition.springify()
  .damping(Motion.spring.settle.damping)
  .stiffness(Motion.spring.settle.stiffness)
  .mass(Motion.spring.settle.mass)

type AnimProps = {
  children:  React.ReactNode
  delay?:    number
  duration?: number
  distance?: number
  easing?:   EasingFunction | EasingFunctionFactory
  visible?:  boolean
  className?: string
}

type FadeInProps = AnimProps & { slide?: boolean }

export function FadeIn({
  children,
  delay    = 0,
  duration = Motion.duration.base,
  distance = Motion.distance.rise,
  easing   = Motion.easing.out,
  slide    = true,
  visible  = true,
  className,
}: FadeInProps) {
  const progress = useSharedValue(0)
  const reduceMotion = useReduceMotion()
  useSnapOnTouch(visible ? [progress] : [])

  useEffect(() => {
    // Same end state, reached instantly: no delay, no travel — just the
    // outcome the animation was building toward.
    if (reduceMotion) {
      progress.set(visible ? 1 : 0)
      return
    }

    if (visible) {
      progress.set(0)
      progress.set(withDelay(delay, withTiming(1, { duration, easing })))
    } else {
      progress.set(withTiming(0, { duration, easing: Motion.easing.in }))
    }
  }, [visible, delay, duration, easing, progress, reduceMotion])

  const style = useAnimatedStyle(() => ({
    opacity: progress.get(),
    transform: slide
      ? [{ translateY: (1 - progress.get()) * distance }]
      : [],
  }))

  return <Animated.View className={className} style={style}>{children}</Animated.View>
}
