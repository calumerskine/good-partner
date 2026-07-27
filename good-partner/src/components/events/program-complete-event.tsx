import { View } from 'react-native'
import { Award } from 'lucide-react-native'
import { Screen } from '@/components/screen'
import { ThemedText } from '@/components/themed-text'
import { Button } from '@/components/ui/button'
import { TokenHex } from '@/constants/theme'
import { useColorScheme } from '@/hooks/use-color-scheme'
import type { EventScreenProps } from './event-screen-props'
import type { ProgramCompletePayload } from '@/utils/supabase/types/event-queue'

export function ProgramCompleteEvent({ event, onDismiss }: EventScreenProps) {
  const payload = event.payload as ProgramCompletePayload
  const programName = payload.program_name
  const scheme = useColorScheme()
  const tokens = scheme === 'dark' ? TokenHex.dark : TokenHex.light

  return (
    <Screen padding={{ top: 32, x: 24, bottom: 24 }}>
      <View className="flex-1 items-center justify-center gap-5">
        <View className="rounded-full bg-success-soft dark:bg-success-soft-dark p-6">
          <Award size={56} color={tokens.success} />
        </View>
        <ThemedText type="cardTitle" className="text-center">
          {programName} complete
        </ThemedText>
        <ThemedText className="text-content-muted dark:text-content-muted-dark text-center">
          Every day of it, done. Take a look at how your profile has shifted.
        </ThemedText>
      </View>

      <Button onPress={onDismiss}>Done</Button>
    </Screen>
  )
}
