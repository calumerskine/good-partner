import { useEffect, useState } from 'react'
import { View } from 'react-native'
import { FadeIn } from '@/components/animation'
import { ThemedText } from '@/components/themed-text'
import { Motion } from '@/constants/motion'
import { Copy } from '@/constants/copy'
import { track } from '@/utils/analytics'
import { useEventQueue, useAcknowledgeEvent } from '@/hooks/use-event-queue'
import { useTodayPage } from '@/hooks/use-pages'
import { useReduceMotion } from '@/hooks/use-reduce-motion'
import { EventScreen } from './event-registry'
import { useChrome } from '@/hooks/use-app-config'

type EventQueueConsumerProps = {
  onComplete: () => void
}

export function EventQueueConsumer({ onComplete }: EventQueueConsumerProps) {
  const chrome = useChrome()
  const { data: serverEvents, isLoading, isError } = useEventQueue()
  const [acknowledgedIds, setAcknowledgedIds] = useState<Set<string>>(new Set())
  const acknowledge = useAcknowledgeEvent()
  const { data: page } = useTodayPage()
  const reduceMotion = useReduceMotion()
  // Same end-state guarantee as `Celebration`: duration 0 skips the cascade,
  // never the visibility.
  const crossFadeDuration = reduceMotion ? 0 : Motion.duration.base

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

  // One per celebration actually put on screen, keyed on the head of the queue
  // — which is also what decides what renders below. Day 5 enqueues two events,
  // and counting them separately is the only way that day's double celebration
  // (the case that has broken before) shows up as anything but one dismissal.
  const headId = events[0]?.id ?? null
  const headType = events[0]?.event_type ?? null
  useEffect(() => {
    if (!headId) return
    track('celebration_shown', { event_type: headType })
  }, [headId, headType])

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center">
        {/* Not CMS-driven: this renders while the CMS fetch is itself in flight. */}
        <ThemedText>{chrome.loading}</ThemedText>
      </View>
    )
  }

  if (isError) {
    const state = page?.celebrationErrorState
    return (
      <View className="flex-1 justify-center gap-2 px-5 py-6">
        <ThemedText type="heading">
          {state?.heading ?? Copy.celebration.errorState.heading}
        </ThemedText>
        {/* The only way out of the overlay — always rendered, CMS copy or not. */}
        <ThemedText
          type="overline"
          onPress={onComplete}
          accessibilityRole="button"
          className="text-accent dark:text-accent-dark"
        >
          {state?.cta ?? Copy.celebration.errorState.cta}
        </ThemedText>
      </View>
    )
  }

  if (events.length === 0) return null

  const event = events[0]
  const isLast = events.length === 1

  return (
    // Keyed by event id so a new event remounts and fades rather than swapping
    // its contents in place. Day 5 enqueues two.
    <FadeIn key={event.id} slide={false} duration={crossFadeDuration} className="flex-1">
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
    </FadeIn>
  )
}
