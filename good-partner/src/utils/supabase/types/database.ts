// good-partner/src/utils/supabase/types/database.ts

export type Json = string | number | boolean | null | { [key: string]: Json } | Json[]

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
          onboarding_completed_at: string | null
          subscription_status: 'free' | 'trial' | 'paid' | 'cancelled'
          subscription_expires_at: string | null
          created_at: string
        }
        Insert: {
          id: string
          living_situation?: 'cohabitants' | 'separated' | 'ldr' | null
          relationship_state?: 'thriving' | 'drifting' | 'strained' | null
          blindspot_dimension?: string | null
          dimension_scores?: DimensionScores | null
          onboarding_completed_at?: string | null
          subscription_status?: 'free' | 'trial' | 'paid' | 'cancelled'
          subscription_expires_at?: string | null
          created_at?: string
        }
        Update: {
          living_situation?: 'cohabitants' | 'separated' | 'ldr' | null
          relationship_state?: 'thriving' | 'drifting' | 'strained' | null
          blindspot_dimension?: string | null
          dimension_scores?: DimensionScores | null
          onboarding_completed_at?: string | null
          subscription_status?: 'free' | 'trial' | 'paid' | 'cancelled'
          subscription_expires_at?: string | null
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
        }
        Update: {
          week_theme?: string | null
          current_day?: number
          status?: 'active' | 'completed' | 'abandoned'
          completed_at?: string | null
        }
        Relationships: []
      }
      user_action_completions: {
        Row: {
          id: string
          user_id: string
          program_id: number
          day_number: number
          action_id: string
          completed_at: string
        }
        Insert: {
          id?: string
          user_id: string
          program_id: number
          day_number: number
          action_id: string
          completed_at?: string
        }
        Update: {
          id?: never
        }
        Relationships: []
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
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}
