import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  type EasingFunction,
} from 'react-native-reanimated'
import { useEffect } from 'react'
import { Motion } from '@/constants/motion'

type AnimProps = {
  children:  React.ReactNode
  delay?:    number
  duration?: number
  distance?: number
  easing?:   EasingFunction
  visible?:  boolean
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
}: FadeInProps) {
  const progress = useSharedValue(visible ? 0 : 1)

  useEffect(() => {
    if (visible) {
      progress.value = 0
      progress.value = withDelay(delay, withTiming(1, { duration, easing }))
    } else {
      progress.value = withTiming(0, { duration, easing: Motion.easing.exit })
    }
  }, [visible, delay, duration, easing])

  const style = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: slide
      ? [{ translateY: (1 - progress.value) * distance }]
      : [],
  }))

  return <Animated.View style={style}>{children}</Animated.View>
}

export function SlideUp({
  children,
  delay    = 0,
  duration = Motion.duration.slow,
  distance = Motion.distance.lg,
  easing   = Motion.easing.enter,
  visible  = true,
}: AnimProps) {
  const progress = useSharedValue(visible ? 0 : 1)

  useEffect(() => {
    if (visible) {
      progress.value = 0
      progress.value = withDelay(delay, withTiming(1, { duration, easing }))
    } else {
      progress.value = withTiming(0, { duration, easing: Motion.easing.exit })
    }
  }, [visible, delay, duration, easing])

  const style = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: (1 - progress.value) * distance }],
  }))

  return <Animated.View style={style}>{children}</Animated.View>
}
