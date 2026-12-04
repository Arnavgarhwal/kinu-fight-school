export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      articles: {
        Row: {
          body: string
          cover_image_path: string | null
          created_at: string
          excerpt: string
          id: string
          published_at: string | null
          slug: string
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body: string
          cover_image_path?: string | null
          created_at?: string
          excerpt?: string
          id?: string
          published_at?: string | null
          slug: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          body?: string
          cover_image_path?: string | null
          created_at?: string
          excerpt?: string
          id?: string
          published_at?: string | null
          slug?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      audit_log: {
        Row: {
          action: string
          actor_id: string | null
          actor_label: string
          created_at: string
          details: NonNullable<Json>
          id: string
          target_id: string | null
          target_type: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          actor_label?: string
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          target_id?: string | null
          target_type?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          actor_label?: string
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          target_id?: string | null
          target_type?: string | null
        }
        Relationships: []
      }
      coaches: {
        Row: {
          bio: string | null
          certifications: string | null
          contact_email: string | null
          contact_phone: string | null
          created_at: string
          display_order: number
          experience: string | null
          id: string
          is_active: boolean
          name: string
          photo_url: string | null
          role: string
          specialization: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bio?: string | null
          certifications?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          display_order?: number
          experience?: string | null
          id?: string
          is_active?: boolean
          name: string
          photo_url?: string | null
          role?: string
          specialization?: string | null
          updated_at?: string
        }
        Update: {
          bio?: string | null
          certifications?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          display_order?: number
          experience?: string | null
          id?: string
          is_active?: boolean
          name?: string
          photo_url?: string | null
          role?: string
          specialization?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      complaints: {
        Row: {
          created_at: string
          email: string | null
          id: string
          kind: string
          message: string
          name: string
          phone: string | null
          resolved_at: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          id?: string
          kind?: string
          message: string
          name: string
          phone?: string | null
          resolved_at?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string | null
          id?: string
          kind?: string
          message?: string
          name?: string
          phone?: string | null
          resolved_at?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      dojo_class_slots: {
        Row: {
          coach_name: string | null
          created_at: string
          day_of_week: number
          dojo_id: string
          end_time: string
          id: string
          level: string
          note: string | null
          program: string
          start_time: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          coach_name?: string | null
          created_at?: string
          day_of_week: number
          dojo_id: string
          end_time: string
          id?: string
          level?: string
          note?: string | null
          program: string
          start_time: string
          updated_at?: string
        }
        Update: {
          coach_name?: string | null
          created_at?: string
          day_of_week?: number
          dojo_id?: string
          end_time?: string
          id?: string
          level?: string
          note?: string | null
          program?: string
          start_time?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "dojo_class_slots_dojo_id_fkey"
            columns: ["dojo_id"]
            isOneToOne: false
            referencedRelation: "dojos"
            referencedColumns: ["id"]
          },
        ]
      }
      dojo_notices: {
        Row: {
          created_at: string
          dojo_id: string
          ends_on: string | null
          id: string
          message: string
          starts_on: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dojo_id: string
          ends_on?: string | null
          id?: string
          message: string
          starts_on?: string | null
        }
        Update: {
          created_at?: string
          dojo_id?: string
          ends_on?: string | null
          id?: string
          message?: string
          starts_on?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "dojo_notices_dojo_id_fkey"
            columns: ["dojo_id"]
            isOneToOne: false
            referencedRelation: "dojos"
            referencedColumns: ["id"]
          },
        ]
      }
      dojo_slot_cancellations: {
        Row: {
          cancelled_on: string
          created_at: string
          dojo_id: string
          id: string
          slot_id: string
        }
        ComputedFields: never
        Insert: {
          cancelled_on: string
          created_at?: string
          dojo_id: string
          id?: string
          slot_id: string
        }
        Update: {
          cancelled_on?: string
          created_at?: string
          dojo_id?: string
          id?: string
          slot_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "dojo_slot_cancellations_dojo_id_fkey"
            columns: ["dojo_id"]
            isOneToOne: false
            referencedRelation: "dojos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dojo_slot_cancellations_slot_id_fkey"
            columns: ["slot_id"]
            isOneToOne: false
            referencedRelation: "dojo_class_slots"
            referencedColumns: ["id"]
          },
        ]
      }
      dojo_testimonials: {
        Row: {
          created_at: string
          display_order: number
          dojo_id: string
          id: string
          is_published: boolean
          quote: string
          student_name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_order?: number
          dojo_id: string
          id?: string
          is_published?: boolean
          quote: string
          student_name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_order?: number
          dojo_id?: string
          id?: string
          is_published?: boolean
          quote?: string
          student_name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "dojo_testimonials_dojo_id_fkey"
            columns: ["dojo_id"]
            isOneToOne: false
            referencedRelation: "dojos"
            referencedColumns: ["id"]
          },
        ]
      }
      dojos: {
        Row: {
          address: string
          area: string
          created_at: string
          deleted_at: string | null
          display_order: number
          id: string
          maps_url: string | null
          name: string
          phone: string | null
          photo_url: string | null
          pincode: string | null
          programs: string[]
          slug: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string
          area?: string
          created_at?: string
          deleted_at?: string | null
          display_order?: number
          id?: string
          maps_url?: string | null
          name: string
          phone?: string | null
          photo_url?: string | null
          pincode?: string | null
          programs?: string[]
          slug: string
          status?: string
          updated_at?: string
        }
        Update: {
          address?: string
          area?: string
          created_at?: string
          deleted_at?: string | null
          display_order?: number
          id?: string
          maps_url?: string | null
          name?: string
          phone?: string | null
          photo_url?: string | null
          pincode?: string | null
          programs?: string[]
          slug?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      invitations: {
        Row: {
          accepted_at: string | null
          created_at: string
          display_name: string
          email: string
          expires_at: string
          id: string
          invited_by: string | null
          permissions: NonNullable<Json>
          role: Database["public"]["Enums"]["app_role"]
          token_hash: string
          username: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          created_at?: string
          display_name?: string
          email: string
          expires_at: string
          id?: string
          invited_by?: string | null
          permissions?: NonNullable<Json>
          role: Database["public"]["Enums"]["app_role"]
          token_hash: string
          username?: string
        }
        Update: {
          accepted_at?: string | null
          created_at?: string
          display_name?: string
          email?: string
          expires_at?: string
          id?: string
          invited_by?: string | null
          permissions?: NonNullable<Json>
          role?: Database["public"]["Enums"]["app_role"]
          token_hash?: string
          username?: string
        }
        Relationships: []
      }
      kinu_inquiries: {
        Row: {
          created_at: string
          dojo_id: string | null
          dojo_name: string | null
          email: string | null
          guardian_name: string | null
          guardian_phone: string | null
          id: string
          is_minor: boolean
          message: string | null
          name: string
          notes: string | null
          phone: string
          program: string
          pt_discipline: string | null
          pt_goal: string | null
          pt_timing: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dojo_id?: string | null
          dojo_name?: string | null
          email?: string | null
          guardian_name?: string | null
          guardian_phone?: string | null
          id?: string
          is_minor?: boolean
          message?: string | null
          name: string
          notes?: string | null
          phone: string
          program: string
          pt_discipline?: string | null
          pt_goal?: string | null
          pt_timing?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          dojo_id?: string | null
          dojo_name?: string | null
          email?: string | null
          guardian_name?: string | null
          guardian_phone?: string | null
          id?: string
          is_minor?: boolean
          message?: string | null
          name?: string
          notes?: string | null
          phone?: string
          program?: string
          pt_discipline?: string | null
          pt_goal?: string | null
          pt_timing?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      login_attempts: {
        Row: {
          failures: number
          key: string
          locked_until: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          failures?: number
          key: string
          locked_until?: string | null
          updated_at?: string
        }
        Update: {
          failures?: number
          key?: string
          locked_until?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      mfa_backup_codes: {
        Row: {
          code_hash: string
          created_at: string
          id: string
          used_at: string | null
          used_session_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          code_hash: string
          created_at?: string
          id?: string
          used_at?: string | null
          used_session_id?: string | null
          user_id: string
        }
        Update: {
          code_hash?: string
          created_at?: string
          id?: string
          used_at?: string | null
          used_session_id?: string | null
          user_id?: string
        }
        Relationships: []
      }
      mfa_session_grants: {
        Row: {
          expires_at: string | null
          granted_at: string
          method: string
          session_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          expires_at?: string | null
          granted_at?: string
          method: string
          session_id: string
          user_id: string
        }
        Update: {
          expires_at?: string | null
          granted_at?: string
          method?: string
          session_id?: string
          user_id?: string
        }
        Relationships: []
      }
      owner_setup: {
        Row: {
          completed_at: string | null
          invitation_sent: boolean
          owner_email: string | null
          owner_user_id: string | null
          owner_username: string | null
          password_set_at: string | null
          setup_token_hash: string | null
          singleton: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          invitation_sent?: boolean
          owner_email?: string | null
          owner_user_id?: string | null
          owner_username?: string | null
          password_set_at?: string | null
          setup_token_hash?: string | null
          singleton?: boolean
          updated_at?: string
        }
        Update: {
          completed_at?: string | null
          invitation_sent?: boolean
          owner_email?: string | null
          owner_user_id?: string | null
          owner_username?: string | null
          password_set_at?: string | null
          setup_token_hash?: string | null
          singleton?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      popups: {
        Row: {
          button_link: string | null
          button_text: string | null
          created_at: string
          ends_at: string
          id: string
          image_url: string | null
          is_active: boolean
          message: string
          starts_at: string
          title: string
          type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          button_link?: string | null
          button_text?: string | null
          created_at?: string
          ends_at: string
          id?: string
          image_url?: string | null
          is_active?: boolean
          message: string
          starts_at: string
          title: string
          type?: string
          updated_at?: string
        }
        Update: {
          button_link?: string | null
          button_text?: string | null
          created_at?: string
          ends_at?: string
          id?: string
          image_url?: string | null
          is_active?: boolean
          message?: string
          starts_at?: string
          title?: string
          type?: string
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          contact_email: string | null
          created_at: string
          created_by: string | null
          display_name: string
          is_disabled: boolean
          last_login_at: string | null
          must_set_password: boolean
          user_id: string
          username: string
        }
        ComputedFields: never
        Insert: {
          contact_email?: string | null
          created_at?: string
          created_by?: string | null
          display_name?: string
          is_disabled?: boolean
          last_login_at?: string | null
          must_set_password?: boolean
          user_id: string
          username: string
        }
        Update: {
          contact_email?: string | null
          created_at?: string
          created_by?: string | null
          display_name?: string
          is_disabled?: boolean
          last_login_at?: string | null
          must_set_password?: boolean
          user_id?: string
          username?: string
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          key: string
          updated_at: string
          updated_by: string | null
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          updated_by?: string | null
          value: NonNullable<Json>
        }
        Update: {
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      staff_permissions: {
        Row: {
          granted: boolean
          permission: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          granted?: boolean
          permission: string
          user_id: string
        }
        Update: {
          granted?: boolean
          permission?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      waivers: {
        Row: {
          acknowledged: boolean
          created_at: string
          date_of_birth: string | null
          email: string | null
          emergency_contact: string | null
          full_name: string
          guardian_name: string | null
          guardian_phone: string | null
          health_notes: string | null
          id: string
          is_minor: boolean
          phone: string
          signed_at: string
          waiver_version: string
        }
        ComputedFields: never
        Insert: {
          acknowledged: boolean
          created_at?: string
          date_of_birth?: string | null
          email?: string | null
          emergency_contact?: string | null
          full_name: string
          guardian_name?: string | null
          guardian_phone?: string | null
          health_notes?: string | null
          id?: string
          is_minor?: boolean
          phone: string
          signed_at?: string
          waiver_version: string
        }
        Update: {
          acknowledged?: boolean
          created_at?: string
          date_of_birth?: string | null
          email?: string | null
          emergency_contact?: string | null
          full_name?: string
          guardian_name?: string | null
          guardian_phone?: string | null
          health_notes?: string | null
          id?: string
          is_minor?: boolean
          phone?: string
          signed_at?: string
          waiver_version?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      complete_initial_owner_setup: {
        Args: { _email: string; _token_hash: string; _user_id: string }
        Returns: boolean
      }
      has_permission: {
        Args: { _permission: string; _user_id: string }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_public_dojo: { Args: { _dojo_id: string }; Returns: boolean }
      is_super_admin: { Args: { _user_id: string }; Returns: boolean }
      mark_owner_password_setup: {
        Args: { _email: string; _token_hash: string; _user_id: string }
        Returns: boolean
      }
      mfa_enrolled: { Args: { _user_id: string }; Returns: boolean }
      mfa_verified: { Args: Record<PropertyKey, never>; Returns: boolean }
    }
    Enums: {
      app_role: "super_admin" | "admin" | "staff"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["super_admin", "admin", "staff"],
    },
  },
} as const
