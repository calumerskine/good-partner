import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
} from 'react-native-reanimated'
import { useEffect } from 'react'
import { Motion } from '@/constants/motion'

type FadeInProps = {
  children: React.ReactNode
  delay?: number
  slide?: boolean
}

export function FadeIn({ children, delay = 0, slide = true }: FadeInProps) {
  const progress = useSharedValue(0)

  useEffect(() => {
    progress.value = 0
    progress.value = withDelay(delay, withTiming(1, { duration: Motion.duration.base }))
  }, [delay])

  const style = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: slide
      ? [{ translateY: (1 - progress.value) * Motion.slideDistance }]
      : [],
  }))

  return <Animated.View style={style}>{children}</Animated.View>
}

type SlideUpProps = {
  children: React.ReactNode
  delay?: number
}

export function SlideUp({ children, delay = 0 }: SlideUpProps) {
  const progress = useSharedValue(0)

  useEffect(() => {
    progress.value = 0
    progress.value = withDelay(delay, withTiming(1, { duration: Motion.duration.slow }))
  }, [delay])

  const style = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: (1 - progress.value) * Motion.slideDistanceLarge }],
  }))

  return <Animated.View style={style}>{children}</Animated.View>
}
