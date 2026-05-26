import { View } from 'react-native'
import { ThemedText } from '@/components/themed-text'
import { Button } from '@/components/ui/button'
import type { EventScreenProps } from './event-screen-props'

export function PlaceholderEvent({ event, onDismiss }: EventScreenProps) {
  return (
    <View className="flex-1 items-center justify-center gap-4 p-8">
      <ThemedText type="subtitle">Unknown Event</ThemedText>
      <ThemedText className="text-content-muted dark:text-content-muted-dark">
        [Unknown event type: {event.event_type}]
      </ThemedText>
      <Button onPress={onDismiss}>Dismiss</Button>
    </View>
  )
}
