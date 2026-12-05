export type DimensionId = 'presence' | 'expression' | 'initiative' | 'resilience' | 'curiosity' | 'reliability'
export type Scores = Record<DimensionId, number>
export type RelationshipState = 'thriving' | 'drifting' | 'strained'
export type LivingSituation = 'cohabitants' | 'ldr' | 'separated'
export type ProfileKey = 'canonical' | 'ldr' | 'separated' | 'drifting' | 'ldr-drifting' | 'separated-drifting'
export type Intensity = 'easy' | 'moderate' | 'vulnerable'
export type Moment = 'solo' | 'presence' | 'conversation' | 'all'
export type FeedbackType = 'reaction' | 'feeling'
export type Feedback = 'noticed' | 'smiled' | 'talked' | 'nothing_yet' | 'lighter' | 'clearer' | 'not_sure'
export type SwapReason = 'not_for_us' | 'too_much' | 'already_do'
export type DayState = 'waiting' | 'active' | 'closed'
/** "YYYY-MM-DD": the device's local day, by the morning time (M 4.1). */
export type DayKey = string
/** "HH:MM", 24-hour. */
export type Clock = string
/** Local wall-clock time written as if it were UTC milliseconds. Every rule in utils/loop takes
 *  and returns this, as the lab does. Only `toWall` and `fromWall` know the device's zone. */
export type WallMs = number
/** ISO 8601 with offset, as Postgres writes a timestamptz. */
export type Instant = string
