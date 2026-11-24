import { View } from 'react-native'
import { Image } from 'expo-image'
import { StatusBar } from 'expo-status-bar'
import { Rise } from '@/components/animation'
import { ScreenShell } from '@/components/onboarding/screen-shell'
import { useStepHud } from '@/components/onboarding/step-hud'
import { ThemedText } from '@/components/themed-text'
import { Copy } from '@/constants/copy'
import { useColorScheme } from '@/hooks/use-color-scheme'
import type { StepScreenProps } from '../step-types'

/** The logo is drawn at 216 — where the splash leaves it (spec §14 Q8). */
const LOGO = 216
const logo = require('@/assets/images/splash-icon.png')

/**
 * The first night (spec §1.3): navy ground, the logo, the promise, "Get
 * started" and the way in for a returning user. The ambient field and glow
 * (`welcome-ambient`) are a later task; this is the screen they will sit on.
 */
export function WelcomeStepScreen({ step, onNext, onSkipToSignIn }: StepScreenProps) {
  const scheme = useColorScheme()
  const s = step._type === 'welcomeStep' ? step : undefined

  // Every hook runs before the early return below.
  useStepHud({
    showBack: false,
    showBar: false,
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
    <ScreenShell night>
      {/* Light glyphs on the navy ground; dark mode already has them. */}
      {scheme !== 'dark' ? <StatusBar style="light" /> : null}
      <Rise index={0}>
        <View className="h-[300px] items-center justify-center">
          <Image
            source={logo}
            contentFit="contain"
            style={{ width: LOGO, height: LOGO }}
            accessibilityIgnoresInvertColors
          />
        </View>
      </Rise>
      <Rise index={1}>
        <View className="gap-[12px]">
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
