// good-partner/src/utils/supabase/types/database.ts
//
// Hand-maintained on purpose. `supabase gen types typescript --local` widens
// every check-constrained column to `string` and every jsonb to `Json`; the
// narrowed unions below are what the app relies on.
//
// Written against supabase/migrations/20261205000001_v1_revision.sql on
// 2026-12-05; 20261205000002 changes no public table (diffed 2026-12-05). The diff rule: generate to a temp file outside the repo
//   supabase gen types typescript --local > "$TMPDIR/database.generated.ts"
// (from the repo root) and compare. Every table and column there appears here
// with the same nullability and the same Insert optionality; a type may only be
// narrowed, never widened or changed. Never pipe the generated file over this one.
// `Update` lists only what a client may change (RLS and the freeze triggers
// refuse the rest). Generated Functions left out on purpose: take_analysis_call
// (20261205000002; the service role's, for the edge function; the app cannot
// execute it). Helpers and triggers live in the `private` schema, which the API
// does not expose.
// The check lists themselves are in ./values.ts, checked against the SQL.

import type {
  DayState,
  DimensionId,
  Feedback,
  LivingSituation,
  ProfileKey,
  RelationshipState,
  Scores,
  SwapReason,
} from '@/types/domain'

export type Json = string | number | boolean | null | { [key: string]: Json } | Json[]

type RunStatus = 'active' | 'completed' | 'abandoned'
type SubscriptionStatus = 'free' | 'paid'
type SwapKind = 'backup' | 'alternate'
type ClosedBy = 'user' | 'notification'
type EventType = 'stage_complete' | 'program_complete'

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          living_situation: LivingSituation | null
          relationship_state: RelationshipState | null
          baseline_scores: Scores | null
          blindspot_dimension: DimensionId | null
          relationship_age_months: number | null
          onboarding_completed_at: string | null
          onboarding_free_text: string | null
          sealed_letter: string | null
          sealed_letter_at: string | null
          sealed_letter_opened_at: string | null
          sealed_letter_asked_at: string | null
          morning_time: string
          morning_time_changed_on: string | null
          evening_time: string
          offers_opt_in: boolean
          notification_asks: number
          soft_offer_seen_at: string | null
          paywall_first_seen_at: string | null
          subscription_status: SubscriptionStatus
          created_at: string
        }
        Insert: {
          id: string
          living_situation?: LivingSituation | null
          relationship_state?: RelationshipState | null
          baseline_scores?: Scores | null
          blindspot_dimension?: DimensionId | null
          relationship_age_months?: number | null
          onboarding_completed_at?: string | null
          onboarding_free_text?: string | null
          sealed_letter?: string | null
          sealed_letter_at?: string | null
          sealed_letter_opened_at?: string | null
          sealed_letter_asked_at?: string | null
          morning_time?: string
          morning_time_changed_on?: string | null
          evening_time?: string
          offers_opt_in?: boolean
          notification_asks?: number
          soft_offer_seen_at?: string | null
          paywall_first_seen_at?: string | null
          subscription_status?: SubscriptionStatus
          created_at?: string
        }
        // Every column but id and created_at. baseline_scores is write-once (GP201).
        Update: {
          living_situation?: LivingSituation | null
          relationship_state?: RelationshipState | null
          baseline_scores?: Scores | null
          blindspot_dimension?: DimensionId | null
          relationship_age_months?: number | null
          onboarding_completed_at?: string | null
          onboarding_free_text?: string | null
          sealed_letter?: string | null
          sealed_letter_at?: string | null
          sealed_letter_opened_at?: string | null
          sealed_letter_asked_at?: string | null
          morning_time?: string
          morning_time_changed_on?: string | null
          evening_time?: string
          offers_opt_in?: boolean
          notification_asks?: number
          soft_offer_seen_at?: string | null
          paywall_first_seen_at?: string | null
          subscription_status?: SubscriptionStatus
        }
        Relationships: []
      }
      user_programs: {
        Row: {
          id: string
          user_id: string
          program_id: number
          program_name: string
          profile: ProfileKey
          sequence: string[]
          status: RunStatus
          enrolled_on: string
          enrolled_at: string
          completed_at: string | null
        }
        Insert: {
          id?: string
          user_id: string
          program_id: number
          program_name: string
          profile: ProfileKey
          sequence: string[]
          status?: RunStatus
          enrolled_on: string
          enrolled_at?: string
          completed_at?: string | null
        }
        // No update policy: only the definer triggers change a run.
        Update: Record<string, never>
        Relationships: [
          {
            foreignKeyName: 'user_programs_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      user_action_completions: {
        Row: {
          id: string
          user_id: string
          user_program_id: string
          slot: number
          action_id: string
          dimension: DimensionId
          day_key: string
          pulled_forward: boolean
          feedback: Feedback | null
          note: string | null
          celebration_line: string | null
          completed_at: string
        }
        Insert: {
          id?: string
          user_id?: string
          user_program_id: string
          slot: number
          action_id: string
          dimension: DimensionId
          day_key: string
          pulled_forward?: boolean
          feedback?: Feedback | null
          note?: string | null
          celebration_line?: string | null
          completed_at?: string
        }
        // The freeze trigger (GP010) refuses every other column.
        Update: {
          feedback?: Feedback | null
          note?: string | null
          celebration_line?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'user_action_completions_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'user_action_completions_user_program_id_fkey'
            columns: ['user_program_id']
            isOneToOne: false
            referencedRelation: 'user_programs'
            referencedColumns: ['id']
          },
        ]
      }
      user_days: {
        Row: {
          user_program_id: string
          day_key: string
          user_id: string
          state: DayState
          slot: number
          remind_at: string | null
          on_it_at: string | null
          closed_by: ClosedBy | null
          one_more: boolean
        }
        Insert: {
          user_program_id: string
          day_key: string
          user_id?: string
          state?: DayState
          slot: number
          remind_at?: string | null
          on_it_at?: string | null
          closed_by?: ClosedBy | null
          one_more?: boolean
        }
        // Every column but the key (user_program_id, day_key) and the owner.
        Update: {
          state?: DayState
          slot?: number
          remind_at?: string | null
          on_it_at?: string | null
          closed_by?: ClosedBy | null
          one_more?: boolean
        }
        Relationships: [
          {
            foreignKeyName: 'user_days_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'user_days_user_program_id_fkey'
            columns: ['user_program_id']
            isOneToOne: false
            referencedRelation: 'user_programs'
            referencedColumns: ['id']
          },
        ]
      }
      user_swaps: {
        Row: {
          user_program_id: string
          slot: number
          user_id: string
          program_id: number
          profile: ProfileKey
          original_action_id: string
          replacement_action_id: string
          kind: SwapKind
          reason: SwapReason | null
          created_at: string
        }
        Insert: {
          user_program_id: string
          slot: number
          user_id?: string
          program_id: number
          profile: ProfileKey
          original_action_id: string
          replacement_action_id: string
          kind: SwapKind
          reason?: SwapReason | null
          created_at?: string
        }
        // Insert-only: no update policy.
        Update: Record<string, never>
        Relationships: [
          {
            foreignKeyName: 'user_swaps_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'user_swaps_user_program_id_fkey'
            columns: ['user_program_id']
            isOneToOne: false
            referencedRelation: 'user_programs'
            referencedColumns: ['id']
          },
        ]
      }
      user_event_queue: {
        Row: {
          id: string
          user_id: string
          event_type: EventType
          payload: { user_program_id: string; slot: number }
          created_at: string
          processed_at: string | null
        }
        Insert: {
          id?: string
          user_id: string
          event_type: EventType
          payload: { user_program_id: string; slot: number }
          created_at?: string
          processed_at?: string | null
        }
        // The freeze trigger (GP202) refuses every other column.
        Update: {
          processed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'user_event_queue_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
    }
    Views: Record<string, never>
    Functions: {
      /** Ruling 34: the held guest's own session arms its claim just before the code is sent (migration 20261206000002). */
      arm_claim: { Args: Record<string, never>; Returns: undefined }
      delete_account: { Args: Record<string, never>; Returns: undefined }
    }
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}

type Tables = Database['public']['Tables']
export type Row<T extends keyof Tables> = Tables[T]['Row']
export type Insert<T extends keyof Tables> = Tables[T]['Insert']
export type Update<T extends keyof Tables> = Tables[T]['Update']
