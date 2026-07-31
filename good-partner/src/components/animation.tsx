import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  type EasingFunction,
} from 'react-native-reanimated'
import { useEffect } from 'react'
import { Motion } from '@/constants/motion'
import { useReduceMotion } from '@/hooks/use-reduce-motion'

type AnimProps = {
  children:  React.ReactNode
  delay?:    number
  duration?: number
  distance?: number
  easing?:   EasingFunction
  visible?:  boolean
  className?: string
}

type FadeInProps = AnimProps & { slide?: boolean }

export function FadeIn({
  children,
  delay    = 0,
  duration = Motion.duration.base,
  distance = Motion.distance.base,
  easing   = Motion.easing.enter,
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
      progress.value = withTiming(0, { duration, easing: Motion.easing.exit })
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
