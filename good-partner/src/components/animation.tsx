import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  type EasingFunction,
  type EasingFunctionFactory,
} from 'react-native-reanimated'
import { useEffect } from 'react'
import { Motion } from '@/constants/motion'
import { useReduceMotion } from '@/hooks/use-reduce-motion'

type RiseProps = {
  /** Position in reading order; later blocks arrive later, capped. */
  index?:   number
  children: React.ReactNode
}

/**
 * `content-rise`: a block of content arrives 12 px low and eases up into
 * place over `Motion.duration.base`, cubic out. Delay is 100 ms plus 80 ms per
 * block, capped at the fifth (320 ms). Under Reduce Motion it is the Fade
 * form: opacity only, 100 ms, no travel and no delay.
 */
export function Rise({ index = 0, children }: RiseProps) {
  const progress = useSharedValue(0)
  const reduceMotion = useReduceMotion()
  // Reduce Motion is the Fade form with no stagger: every block lands together.
  const delay = reduceMotion
    ? 0
    : 100 + Math.min(Motion.stagger.base * index, Motion.stagger.base * 4)

  useEffect(() => {
    progress.set(
      withDelay(
        delay,
        withTiming(1, {
          duration: reduceMotion ? Motion.reduce.fade : Motion.duration.base,
          easing: Motion.easing.out,
        }),
      ),
    )
  }, [delay, reduceMotion, progress])

  const style = useAnimatedStyle(() => ({
    opacity: progress.get(),
    transform: reduceMotion
      ? []
      : [{ translateY: (1 - progress.get()) * Motion.distance.rise }],
  }))

  return <Animated.View style={style}>{children}</Animated.View>
}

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

  useEffect(() => {
    // Same end state, reached instantly: no delay, no travel — just the
    // outcome the animation was building toward.
    if (reduceMotion) {
      progress.value = visible ? 1 : 0
      return
    }

    if (visible) {
      progress.value = 0
      progress.value = withDelay(delay, withTiming(1, { duration, easing }))
    } else {
      progress.value = withTiming(0, { duration, easing: Motion.easing.in })
    }
  }, [visible, delay, duration, easing, progress, reduceMotion])

  const style = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: slide
      ? [{ translateY: (1 - progress.value) * distance }]
      : [],
  }))

  return <Animated.View className={className} style={style}>{children}</Animated.View>
}
