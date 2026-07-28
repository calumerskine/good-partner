import { View } from 'react-native'
import { Award } from 'lucide-react-native'
import { Screen } from '@/components/screen'
import { ThemedText } from '@/components/themed-text'
import { Button } from '@/components/ui/button'
import { Copy } from '@/constants/copy'
import { TokenHex } from '@/constants/theme'
import { useColorScheme } from '@/hooks/use-color-scheme'
import { useTodayPage } from '@/hooks/use-pages'
import { fill } from '@/utils/fill'
import type { EventScreenProps } from './event-screen-props'
import type { ProgramCompletePayload } from '@/utils/supabase/types/event-queue'

export function ProgramCompleteEvent({ event, onDismiss }: EventScreenProps) {
  const payload = event.payload as ProgramCompletePayload
  const programName = payload.program_name
  const scheme = useColorScheme()
  const tokens = scheme === 'dark' ? TokenHex.dark : TokenHex.light
  const { data: page } = useTodayPage()

  const state = page?.programCompleteEventState
  const vars = { program: programName }

  return (
    <Screen padding={{ top: 32, x: 24, bottom: 24 }}>
      <View className="flex-1 items-center justify-center gap-5">
        <View className="rounded-full bg-success-soft dark:bg-success-soft-dark p-6">
          <Award size={56} color={tokens.success} />
        </View>
        <ThemedText type="cardTitle" className="text-center">
          {fill(state?.heading ?? Copy.celebration.programComplete.heading, vars)}
        </ThemedText>
        <ThemedText className="text-content-muted dark:text-content-muted-dark text-center">
          {fill(state?.body ?? Copy.celebration.programComplete.body, vars)}
        </ThemedText>
      </View>

      {/* Always the last event the trigger emits, so never "Continue". */}
      <Button onPress={onDismiss}>
        {page?.celebrationFinalCta ?? Copy.celebration.finalCta}
      </Button>
    </Screen>
  )
}
