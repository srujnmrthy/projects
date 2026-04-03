// types/supabase.ts
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      geofences: {
        Row: {
          id: string
          name: string
          city: string | null
          country: string | null
          location_category: string | null
          coordinates: [number, number][]
          risk: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          city?: string | null
          country?: string | null
          location_category?: string | null
          coordinates: [number, number][]
          risk?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          city?: string | null
          country?: string | null
          location_category?: string | null
          coordinates?: [number, number][]
          risk?: boolean
          created_at?: string
          updated_at?: string
        }
      }
      locations: {
        Row: {
          id: string
          location: string
          coordinates: [number, number][]
          location_type: string | null
          country: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          location: string
          coordinates: [number, number][]
          location_type?: string | null
          country: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          location?: string
          coordinates?: [number, number][]
          location_type?: string | null
          country?: string
          created_at?: string
          updated_at?: string
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
  }
}