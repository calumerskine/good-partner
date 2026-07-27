import { View } from 'react-native'
import { Trophy } from 'lucide-react-native'
import { Screen } from '@/components/screen'
import { ThemedText } from '@/components/themed-text'
import { Button } from '@/components/ui/button'
import { TokenHex } from '@/constants/theme'
import { useColorScheme } from '@/hooks/use-color-scheme'
import type { EventScreenProps } from './event-screen-props'
import type { WeekCompletePayload } from '@/utils/supabase/types/event-queue'

export function WeekCompleteEvent({ event, onDismiss, isLast }: EventScreenProps) {
  const payload = event.payload as WeekCompletePayload
  const { week_number: weekNumber, program_name: programName } = payload
  const scheme = useColorScheme()
  const tokens = scheme === 'dark' ? TokenHex.dark : TokenHex.light

  return (
    <Screen padding={{ top: 32, x: 24, bottom: 24 }}>
      <View className="flex-1 items-center justify-center gap-5">
        <View className="rounded-full bg-success-soft dark:bg-success-soft-dark p-5">
          <Trophy size={48} color={tokens.success} />
        </View>
        <ThemedText type="cardTitle" className="text-center">
          Week {weekNumber} complete
        </ThemedText>
        <ThemedText className="text-content-muted dark:text-content-muted-dark text-center">
          Five days running on {programName}. Consistency is the whole trick.
        </ThemedText>
      </View>

      <Button onPress={onDismiss}>{isLast ? 'Done' : 'Continue'}</Button>
    </Screen>
  )
}
