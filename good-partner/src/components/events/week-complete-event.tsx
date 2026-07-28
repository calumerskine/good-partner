import { View } from 'react-native'
import { Trophy } from 'lucide-react-native'
import { Screen } from '@/components/screen'
import { ThemedText } from '@/components/themed-text'
import { Button } from '@/components/ui/button'
import { Copy } from '@/constants/copy'
import { TokenHex } from '@/constants/theme'
import { useColorScheme } from '@/hooks/use-color-scheme'
import { useTodayPage } from '@/hooks/use-pages'
import { fill } from '@/utils/fill'
import type { EventScreenProps } from './event-screen-props'
import type { WeekCompletePayload } from '@/utils/supabase/types/event-queue'

/** Matches the week length the day-advance trigger assumes. */
const DAYS_PER_WEEK = 5

export function WeekCompleteEvent({ event, onDismiss, isLast }: EventScreenProps) {
  const payload = event.payload as WeekCompletePayload
  const { week_number: weekNumber, program_name: programName } = payload
  const scheme = useColorScheme()
  const tokens = scheme === 'dark' ? TokenHex.dark : TokenHex.light
  // Today mounted this overlay, so react-query already has the page cached —
  // no extra request and no loading flash behind an opaque screen.
  const { data: page } = useTodayPage()

  const state = page?.weekCompleteState
  const vars = { week: weekNumber, program: programName, days: DAYS_PER_WEEK }

  return (
    <Screen padding={{ top: 32, x: 24, bottom: 24 }}>
      <View className="flex-1 items-center justify-center gap-5">
        <View className="rounded-full bg-success-soft dark:bg-success-soft-dark p-5">
          <Trophy size={48} color={tokens.success} />
        </View>
        <ThemedText type="cardTitle" className="text-center">
          {fill(state?.heading ?? Copy.celebration.weekComplete.heading, vars)}
        </ThemedText>
        <ThemedText className="text-content-muted dark:text-content-muted-dark text-center">
          {fill(state?.body ?? Copy.celebration.weekComplete.body, vars)}
        </ThemedText>
      </View>

      <Button onPress={onDismiss}>
        {isLast
          ? (page?.celebrationFinalCta ?? Copy.celebration.finalCta)
          : (page?.celebrationContinueCta ?? Copy.celebration.continueCta)}
      </Button>
    </Screen>
  )
}
