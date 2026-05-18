import { ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Button } from '@expo/ui'
import { FadeIn } from '@/components/animation'
import { BottomTabInset } from '@/constants/theme'
import { useTheme } from '@/hooks/use-theme'

type ScreenShellProps = {
  children: React.ReactNode
  onNext: () => void
  onBack?: () => void
  isFirst?: boolean
  isLast?: boolean
  nextLabel?: string
  background?: React.ReactNode
}

export function ScreenShell({
  children,
  onNext,
  onBack,
  isFirst = false,
  isLast = false,
  nextLabel,
  background,
}: ScreenShellProps) {
  const theme = useTheme()
  const insets = useSafeAreaInsets()
  const bottomPad = insets.bottom + BottomTabInset + 16

  return (
    <View className="flex-1" style={{ backgroundColor: theme.background }}>
      {background && (
        <View className="absolute inset-0" pointerEvents="none">
          {background}
        </View>
      )}
      <ScrollView
        className="flex-1"
        contentInset={{
          top: insets.top,
          left: insets.left,
          right: insets.right,
          bottom: bottomPad,
        }}
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{ padding: 24, gap: 24 }}
      >
        <FadeIn>{children}</FadeIn>
      </ScrollView>
      <View
        className="flex-row justify-between px-6 pt-2"
        style={{ paddingBottom: bottomPad }}
      >
        {!isFirst && onBack ? (
          <Button label="Back" onPress={onBack} variant="text" />
        ) : (
          <View />
        )}
        <Button
          label={nextLabel ?? (isLast ? 'Get Started' : 'Continue')}
          onPress={onNext}
        />
      </View>
    </View>
  )
}
