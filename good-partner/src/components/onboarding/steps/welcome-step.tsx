import { useRef, useState } from 'react'
import { StyleSheet, View, type LayoutRectangle } from 'react-native'
import { Image } from 'expo-image'
import { StatusBar } from 'expo-status-bar'
import { Rise } from '@/components/animation'
import { ScreenShell } from '@/components/onboarding/screen-shell'
import { useStepHud } from '@/components/onboarding/step-hud'
import { WelcomeField, WelcomeGlow } from '@/components/table/welcome-field'
import { ThemedText } from '@/components/themed-text'
import { Copy } from '@/constants/copy'
import { Motion } from '@/constants/motion'
import { useColorScheme } from '@/hooks/use-color-scheme'
import type { StepScreenProps } from '../step-types'

/** The logo is drawn at 216 — where the splash leaves it (spec §14 Q8). */
const LOGO = 216
const logo = require('@/assets/images/splash-icon.png')

/**
 * The first night (spec §1.3): navy ground, the logo, the promise, "Get
 * started" and the way in for a returning user, with the ambient field over
 * the whole screen and the glow behind the logo (`welcome-ambient`). The field
 * keeps clear of the copy: its quiet zone is the copy block as laid out.
 */
export function WelcomeStepScreen({ step, onNext, onSkipToSignIn }: StepScreenProps) {
  const scheme = useColorScheme()
  const s = step._type === 'welcomeStep' ? step : undefined
  // The field's box and the copy block, measured in the window: the copy's
  // place in the field is the field's quiet zone.
  const fieldBox = useRef<View>(null)
  const copyBox = useRef<View>(null)
  const [quiet, setQuiet] = useState<LayoutRectangle | null>(null)
  const measureQuiet = () => {
    const field = fieldBox.current
    const copy = copyBox.current
    if (!field || !copy) return
    field.measureInWindow((fx, fy) => {
      copy.measureInWindow((x, y, width, height) => {
        if (width === 0 || height === 0) return
        const next = { x: x - fx, y: y - fy, width, height }
        setQuiet((q) =>
          q && Math.abs(q.y - next.y) < 1 && Math.abs(q.height - next.height) < 1 ? q : next,
        )
      })
    })
  }

  // Every hook runs before the early return below.
  useStepHud({
    showBack: false,
    showTray: false,
    night: true,
    footer: s
      ? {
          label: s.controlsConfig?.ctaLabel || s.ctaText || Copy.welcome.ctaText,
          state: 'ready',
          onPress: onNext,
          link: onSkipToSignIn
            ? { label: s.signInPrompt || Copy.welcome.signInPrompt, onPress: onSkipToSignIn }
            : undefined,
        }
      : null,
  })

  if (!s) return null

  return (
    <ScreenShell
      night
      backdrop={
        <View ref={fieldBox} pointerEvents="none" style={StyleSheet.absoluteFill}>
          <WelcomeField tempoMs={Motion.welcome.tempo} quiet={quiet} />
        </View>
      }
    >
      {/* Light glyphs on the navy ground; dark mode already has them. */}
      {scheme !== 'dark' ? <StatusBar style="light" /> : null}
      <Rise index={0}>
        <View className="h-[300px] items-center justify-center">
          <WelcomeGlow />
          <Image
            source={logo}
            contentFit="contain"
            style={{ width: LOGO, height: LOGO }}
            accessibilityIgnoresInvertColors
          />
        </View>
      </Rise>
      <Rise index={1}>
        <View ref={copyBox} onLayout={measureQuiet} className="gap-[12px]">
          <ThemedText type="display">{s.title}</ThemedText>
          {s.subtitle ? (
            <ThemedText type="body" className="text-navy-muted dark:text-navy-muted-dark">
              {s.subtitle}
            </ThemedText>
          ) : null}
        </View>
      </Rise>
    </ScreenShell>
  )
}
