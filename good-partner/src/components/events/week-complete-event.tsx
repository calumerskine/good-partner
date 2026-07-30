import { useCallback } from "react";
import { Copy } from '@/constants/copy'
import { RulerProgress } from "@/components/ui/ruler-progress";
import { useTodayPage } from '@/hooks/use-pages'
import { useUserProgress } from "@/hooks/use-user-progress";
import { fill } from '@/utils/fill'
import { haptics } from "@/utils/haptics";
import { Celebration } from './celebration'
import type { EventScreenProps } from './event-screen-props'
import type { WeekCompletePayload } from '@/utils/supabase/types/event-queue'

/** Matches the week length the day-advance trigger assumes. */
const DAYS_PER_WEEK = 5

export function WeekCompleteEvent({ event, onDismiss, isLast }: EventScreenProps) {
  const payload = event.payload as WeekCompletePayload
  const { week_number: weekNumber, program_name: programName } = payload
  // Today mounted this overlay, so react-query already has the page cached —
  // no extra request and no loading flash behind an opaque screen.
  const { data: page } = useTodayPage()

  // Today mounted this overlay, so react-query already has progress cached —
  // no extra request and no loading flash behind an opaque screen. No event
  // payload carries the program's length, which is the only reason this hook
  // is here.
  const { data: progress } = useUserProgress();

  const onSettled = useCallback(() => haptics.success(), []);

  const state = page?.weekCompleteState
  const vars = { week: weekNumber, program: programName, days: DAYS_PER_WEEK }

  return (
    <Celebration
      visual={
        progress ? (
          <RulerProgress
            currentStep={weekNumber * DAYS_PER_WEEK}
            totalSteps={progress.totalActions}
            weekLength={DAYS_PER_WEEK}
            reveal={{ kind: "week", week: weekNumber }}
            onRevealSettled={onSettled}
          />
        ) : null
      }
      numeral={String(weekNumber)}
      heading={fill(state?.heading ?? Copy.celebration.weekComplete.heading, vars)}
      body={fill(state?.body ?? Copy.celebration.weekComplete.body, vars)}
      cta={
        isLast
          ? (page?.celebrationFinalCta ?? Copy.celebration.finalCta)
          : (page?.celebrationContinueCta ?? Copy.celebration.continueCta)
      }
      onDismiss={onDismiss}
    />
  )
}
