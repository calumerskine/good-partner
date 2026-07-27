import { useState } from 'react'
import { View } from 'react-native'
import { ThemedText } from '@/components/themed-text'
import { useEventQueue, useAcknowledgeEvent } from '@/hooks/use-event-queue'
import { EventScreen } from './event-registry'

type EventQueueConsumerProps = {
  onComplete: () => void
}

export function EventQueueConsumer({ onComplete }: EventQueueConsumerProps) {
  const { data: serverEvents, isLoading } = useEventQueue()
  const [currentIndex, setCurrentIndex] = useState(0)
  const [acknowledgedIds, setAcknowledgedIds] = useState<Set<string>>(new Set())
  const acknowledge = useAcknowledgeEvent()

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center">
        <ThemedText>Loading events…</ThemedText>
      </View>
    )
  }

  const events = serverEvents?.filter(e => !acknowledgedIds.has(e.id)) ?? []

  if (events.length === 0 || currentIndex >= events.length) {
    return null
  }

  const event = events[currentIndex]
  const isLast = currentIndex + 1 >= events.length

  return (
    <EventScreen
      event={event}
      onDismiss={() => {
        setAcknowledgedIds(prev => {
          const next = new Set(prev)
          next.add(event.id)
          return next
        })

        acknowledge.mutate(event.id, {
          onSuccess: () => {
            if (isLast) {
              onComplete()
            } else {
              setCurrentIndex(currentIndex + 1)
            }
          },
          onError: () => {
            setAcknowledgedIds(prev => {
              const next = new Set(prev)
              next.delete(event.id)
              return next
            })
          },
        })
      }}
      isLast={isLast}
    />
  )
}
