import { Copy } from '@/constants/copy'
import { useTodayPage } from '@/hooks/use-pages'
import { fill } from '@/utils/fill'
import { Celebration } from './celebration'
import type { EventScreenProps } from './event-screen-props'
import type { ProgramCompletePayload } from '@/utils/supabase/types/event-queue'

export function ProgramCompleteEvent({ event, onDismiss }: EventScreenProps) {
  const payload = event.payload as ProgramCompletePayload
  const programName = payload.program_name
  const { data: page } = useTodayPage()

  const state = page?.programCompleteEventState
  const vars = { program: programName }

  return (
    // No numeral: the program has no ordinal, and finishing it is the quantity.
    // Always the last event the trigger emits, so the CTA is never "Continue".
    <Celebration
      heading={fill(state?.heading ?? Copy.celebration.programComplete.heading, vars)}
      body={fill(state?.body ?? Copy.celebration.programComplete.body, vars)}
      cta={page?.celebrationFinalCta ?? Copy.celebration.finalCta}
      onDismiss={onDismiss}
    />
  )
}
