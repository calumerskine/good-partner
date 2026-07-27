import { useEffect, useState } from 'react'
import { View } from 'react-native'
import { ThemedText } from '@/components/themed-text'
import { useEventQueue, useAcknowledgeEvent } from '@/hooks/use-event-queue'
import { EventScreen } from './event-registry'

type EventQueueConsumerProps = {
  onComplete: () => void
}

export function EventQueueConsumer({ onComplete }: EventQueueConsumerProps) {
  const { data: serverEvents, isLoading, isError } = useEventQueue()
  const [acknowledgedIds, setAcknowledgedIds] = useState<Set<string>>(new Set())
  const acknowledge = useAcknowledgeEvent()

  // Dismissing removes the event from `events`, so the next one is always the
  // head of the list — there is no cursor to advance. Keeping one would skip an
  // event per dismissal and strand the user on a blank overlay.
  const events = serverEvents?.filter(e => !acknowledgedIds.has(e.id)) ?? []
  const done = !isLoading && events.length === 0

  // The caller renders this over the whole screen, so an empty queue must hand
  // control back rather than render nothing.
  useEffect(() => {
    if (done) onComplete()
  }, [done, onComplete])

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center">
        <ThemedText>Loading events…</ThemedText>
      </View>
    )
  }

  if (isError) {
    return (
      <View className="flex-1 items-center justify-center gap-2 p-8">
        <ThemedText>Couldn&apos;t load your celebrations.</ThemedText>
        <ThemedText
          type="small"
          onPress={onComplete}
          className="text-primary dark:text-primary-dark"
        >
          Back to Today
        </ThemedText>
      </View>
    )
  }

  if (events.length === 0) return null

  const event = events[0]
  const isLast = events.length === 1

  return (
    <EventScreen
      event={event}
      onDismiss={() => {
        setAcknowledgedIds(prev => new Set(prev).add(event.id))

        acknowledge.mutate(event.id, {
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
