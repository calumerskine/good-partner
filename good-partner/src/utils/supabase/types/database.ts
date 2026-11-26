// good-partner/src/utils/supabase/types/database.ts
//
// Hand-maintained on purpose. `supabase gen types typescript --local` widens
// every check-constrained column to `string` and `dimension_scores` to `Json`;
// the narrowed unions below are what the app actually relies on.
//
// Verified column-for-column against the generated output and
// supabase/migrations/20260521000001_initial_schema.sql on 2026-07-27.
// When the schema changes, re-diff against the generated file rather than
// overwriting this one.

export type Json = string | number | boolean | null | { [key: string]: Json } | Json[]

/** Mirrors the `reflection` check constraint on user_action_completions. */
export type Reflection = 'easy' | 'insightful' | 'challenging'

export type DimensionScores = {
  presence: number
  expression: number
  initiative: number
  resilience: number
  curiosity: number
  reliability: number
}

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          living_situation: 'cohabitants' | 'separated' | 'ldr' | null
          relationship_state: 'thriving' | 'drifting' | 'strained' | null
          blindspot_dimension: string | null
          dimension_scores: DimensionScores | null
          relationship_age_months: number | null
          onboarding_completed_at: string | null
          subscription_status: 'free' | 'trial' | 'paid' | 'cancelled'
          subscription_expires_at: string | null
          onboarding_note: string | null
          onboarding_note_at: string | null
          onboarding_note_opened_at: string | null
          created_at: string
        }
        Insert: {
          id: string
          living_situation?: 'cohabitants' | 'separated' | 'ldr' | null
          relationship_state?: 'thriving' | 'drifting' | 'strained' | null
          blindspot_dimension?: string | null
          dimension_scores?: DimensionScores | null
          relationship_age_months?: number | null
          onboarding_completed_at?: string | null
          subscription_status?: 'free' | 'trial' | 'paid' | 'cancelled'
          subscription_expires_at?: string | null
          onboarding_note?: string | null
          onboarding_note_at?: string | null
          onboarding_note_opened_at?: string | null
          created_at?: string
        }
        Update: {
          living_situation?: 'cohabitants' | 'separated' | 'ldr' | null
          relationship_state?: 'thriving' | 'drifting' | 'strained' | null
          blindspot_dimension?: string | null
          dimension_scores?: DimensionScores | null
          relationship_age_months?: number | null
          onboarding_completed_at?: string | null
          subscription_status?: 'free' | 'trial' | 'paid' | 'cancelled'
          subscription_expires_at?: string | null
          onboarding_note?: string | null
          onboarding_note_at?: string | null
          onboarding_note_opened_at?: string | null
        }
        Relationships: []
      }
      user_programs: {
        Row: {
          id: string
          user_id: string
          program_id: number
          program_name: string
          week_theme: string | null
          current_day: number
          total_days: number
          status: 'active' | 'completed' | 'abandoned'
          enrolled_at: string
          completed_at: string | null
          swaps: Record<string, string> | null
        }
        Insert: {
          id?: string
          user_id: string
          program_id: number
          program_name: string
          week_theme?: string | null
          current_day?: number
          total_days?: number
          status?: 'active' | 'completed' | 'abandoned'
          enrolled_at?: string
          completed_at?: string | null
          swaps?: Record<string, string> | null
        }
        Update: {
          week_theme?: string | null
          current_day?: number
          status?: 'active' | 'completed' | 'abandoned'
          completed_at?: string | null
          swaps?: Record<string, string> | null
        }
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
          program_id: number
          day_number: number
          action_id: string
          completed_at: string
          reflection: Reflection | null
          note: string | null
        }
        Insert: {
          id?: string
          user_id: string
          program_id: number
          day_number: number
          action_id: string
          completed_at?: string
          reflection?: Reflection | null
          note?: string | null
        }
        // Only `reflection` and `note` are updatable — a BEFORE UPDATE trigger
        // rejects any change to the other columns.
        Update: {
          reflection?: Reflection | null
          note?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'user_action_completions_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      user_extra_completions: {
        Row: {
          id: string
          user_id: string
          action_id: string
          day: string
          done_at: string | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          action_id: string
          day: string
          done_at?: string | null
          created_at?: string
        }
        Update: {
          action_id?: string
          day?: string
          done_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'user_extra_completions_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      user_check_ins: {
        Row: {
          id: string
          user_id: string
          program_id: number
          week_number: number
          dimension: string
          answers: Json
          score: number
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          program_id: number
          week_number: number
          dimension: string
          answers: Json
          score: number
          created_at?: string
        }
        // Insert-only: there is no update policy.
        Update: Record<string, never>
        Relationships: [
          {
            foreignKeyName: 'user_check_ins_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      user_event_queue: {
        Row: {
          id: string
          user_id: string
          event_type: 'action_complete' | 'week_complete' | 'program_complete'
          payload: Json
          created_at: string
          processed_at: string | null
        }
        Insert: {
          id?: string
          user_id: string
          event_type: 'action_complete' | 'week_complete' | 'program_complete'
          payload?: Json
          created_at?: string
          processed_at?: string | null
        }
        Update: {
          id?: string
          user_id?: string
          event_type?: 'action_complete' | 'week_complete' | 'program_complete'
          payload?: Json
          created_at?: string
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
    Functions: Record<string, never>
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}
