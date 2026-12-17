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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      ad_conversion_uploads: {
        Row: {
          attempts: number
          automation_id: string | null
          contact_id: string | null
          conversion_id: string
          created_at: string
          currency: string | null
          deal_id: string | null
          dedupe_key: string
          enrollment_id: string | null
          event_time: string
          id: string
          last_attempt_at: string | null
          last_error: string | null
          next_retry_at: string
          payload: Json
          platform: string
          response: Json | null
          sent_at: string | null
          status: string
          value: number | null
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          automation_id?: string | null
          contact_id?: string | null
          conversion_id: string
          created_at?: string
          currency?: string | null
          deal_id?: string | null
          dedupe_key: string
          enrollment_id?: string | null
          event_time?: string
          id?: string
          last_attempt_at?: string | null
          last_error?: string | null
          next_retry_at?: string
          payload: Json
          platform: string
          response?: Json | null
          sent_at?: string | null
          status?: string
          value?: number | null
        }
        Update: {
          attempts?: number
          automation_id?: string | null
          contact_id?: string | null
          conversion_id?: string
          created_at?: string
          currency?: string | null
          deal_id?: string | null
          dedupe_key?: string
          enrollment_id?: string | null
          event_time?: string
          id?: string
          last_attempt_at?: string | null
          last_error?: string | null
          next_retry_at?: string
          payload?: Json
          platform?: string
          response?: Json | null
          sent_at?: string | null
          status?: string
          value?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "ad_conversion_uploads_automation_id_fkey"
            columns: ["automation_id"]
            isOneToOne: false
            referencedRelation: "automations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_conversion_uploads_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_conversion_uploads_conversion_id_fkey"
            columns: ["conversion_id"]
            isOneToOne: false
            referencedRelation: "ad_conversions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_conversion_uploads_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_conversion_uploads_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "automation_enrollments"
            referencedColumns: ["id"]
          },
        ]
      }
      ad_conversions: {
        Row: {
          created_at: string
          currency: string
          fixed_value: number
          google_conversion_action_id: string | null
          id: string
          is_active: boolean
          meta_event_name: string | null
          name: string
          updated_at: string
          value_mode: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          currency?: string
          fixed_value?: number
          google_conversion_action_id?: string | null
          id?: string
          is_active?: boolean
          meta_event_name?: string | null
          name: string
          updated_at?: string
          value_mode?: string
        }
        Update: {
          created_at?: string
          currency?: string
          fixed_value?: number
          google_conversion_action_id?: string | null
          id?: string
          is_active?: boolean
          meta_event_name?: string | null
          name?: string
          updated_at?: string
          value_mode?: string
        }
        Relationships: []
      }
      ad_integrations: {
        Row: {
          config: Json
          created_at: string
          is_active: boolean
          last_test_at: string | null
          last_test_message: string | null
          last_test_ok: boolean | null
          platform: string
          secret_hint: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          config?: Json
          created_at?: string
          is_active?: boolean
          last_test_at?: string | null
          last_test_message?: string | null
          last_test_ok?: boolean | null
          platform: string
          secret_hint?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          config?: Json
          created_at?: string
          is_active?: boolean
          last_test_at?: string | null
          last_test_message?: string | null
          last_test_ok?: boolean | null
          platform?: string
          secret_hint?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ad_integrations_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      api_keys: {
        Row: {
          created_at: string
          id: string
          key_hash: string
          key_prefix: string
          last_used_at: string | null
          name: string
          revoked_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          key_hash: string
          key_prefix: string
          last_used_at?: string | null
          name: string
          revoked_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          key_hash?: string
          key_prefix?: string
          last_used_at?: string | null
          name?: string
          revoked_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "api_keys_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      automation_enrollments: {
        Row: {
          automation_id: string
          completed_at: string | null
          contact_id: string
          context: Json
          created_at: string
          current_node_id: string | null
          error_message: string | null
          event_id: string | null
          id: string
          locked_at: string | null
          status: string
          updated_at: string
          wait_until: string | null
        }
        ComputedFields: never
        Insert: {
          automation_id: string
          completed_at?: string | null
          contact_id: string
          context?: Json
          created_at?: string
          current_node_id?: string | null
          error_message?: string | null
          event_id?: string | null
          id?: string
          locked_at?: string | null
          status?: string
          updated_at?: string
          wait_until?: string | null
        }
        Update: {
          automation_id?: string
          completed_at?: string | null
          contact_id?: string
          context?: Json
          created_at?: string
          current_node_id?: string | null
          error_message?: string | null
          event_id?: string | null
          id?: string
          locked_at?: string | null
          status?: string
          updated_at?: string
          wait_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "automation_enrollments_automation_id_fkey"
            columns: ["automation_id"]
            isOneToOne: false
            referencedRelation: "automations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "automation_enrollments_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "automation_enrollments_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "automation_events"
            referencedColumns: ["id"]
          },
        ]
      }
      automation_events: {
        Row: {
          contact_id: string | null
          created_at: string
          event_type: string
          id: string
          payload: Json
          processed_at: string | null
        }
        ComputedFields: never
        Insert: {
          contact_id?: string | null
          created_at?: string
          event_type: string
          id?: string
          payload?: Json
          processed_at?: string | null
        }
        Update: {
          contact_id?: string | null
          created_at?: string
          event_type?: string
          id?: string
          payload?: Json
          processed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "automation_events_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      automation_step_logs: {
        Row: {
          detail: Json
          enrollment_id: string
          executed_at: string
          id: string
          node_id: string
          node_type: string
          status: string
        }
        ComputedFields: never
        Insert: {
          detail?: Json
          enrollment_id: string
          executed_at?: string
          id?: string
          node_id: string
          node_type: string
          status: string
        }
        Update: {
          detail?: Json
          enrollment_id?: string
          executed_at?: string
          id?: string
          node_id?: string
          node_type?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "automation_step_logs_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "automation_enrollments"
            referencedColumns: ["id"]
          },
        ]
      }
      automations: {
        Row: {
          allow_reentry: boolean
          created_at: string
          flow: Json
          id: string
          name: string
          status: string
          trigger_config: Json
          trigger_type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          allow_reentry?: boolean
          created_at?: string
          flow?: Json
          id?: string
          name: string
          status?: string
          trigger_config?: Json
          trigger_type: string
          updated_at?: string
        }
        Update: {
          allow_reentry?: boolean
          created_at?: string
          flow?: Json
          id?: string
          name?: string
          status?: string
          trigger_config?: Json
          trigger_type?: string
          updated_at?: string
        }
        Relationships: []
      }
      contact_list_members: {
        Row: {
          added_at: string
          contact_id: string
          list_id: string
        }
        ComputedFields: never
        Insert: {
          added_at?: string
          contact_id: string
          list_id: string
        }
        Update: {
          added_at?: string
          contact_id?: string
          list_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "contact_list_members_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contact_list_members_list_id_fkey"
            columns: ["list_id"]
            isOneToOne: false
            referencedRelation: "contact_lists"
            referencedColumns: ["id"]
          },
        ]
      }
      contact_lists: {
        Row: {
          created_at: string
          description: string | null
          id: string
          name: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          name: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          sort_order?: number
        }
        Relationships: []
      }
      contact_view_preferences: {
        Row: {
          config: Json
          updated_at: string
          user_id: string
          view_key: string
        }
        ComputedFields: never
        Insert: {
          config?: Json
          updated_at?: string
          user_id?: string
          view_key: string
        }
        Update: {
          config?: Json
          updated_at?: string
          user_id?: string
          view_key?: string
        }
        Relationships: []
      }
      contacts: {
        Row: {
          company: string | null
          created_at: string
          custom_fields: Json
          email: string | null
          id: string
          lead_source: string | null
          name: string
          phone: string | null
          score: number
          tags: string[]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          company?: string | null
          created_at?: string
          custom_fields?: Json
          email?: string | null
          id?: string
          lead_source?: string | null
          name: string
          phone?: string | null
          score?: number
          tags?: string[]
          updated_at?: string
        }
        Update: {
          company?: string | null
          created_at?: string
          custom_fields?: Json
          email?: string | null
          id?: string
          lead_source?: string | null
          name?: string
          phone?: string | null
          score?: number
          tags?: string[]
          updated_at?: string
        }
        Relationships: []
      }
      custom_field_definitions: {
        Row: {
          created_at: string
          entity: string
          field_type: string
          group_id: string | null
          id: string
          is_required: boolean
          key: string
          label: string
          options: Json | null
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          entity?: string
          field_type: string
          group_id?: string | null
          id?: string
          is_required?: boolean
          key: string
          label: string
          options?: Json | null
          sort_order?: number
        }
        Update: {
          created_at?: string
          entity?: string
          field_type?: string
          group_id?: string | null
          id?: string
          is_required?: boolean
          key?: string
          label?: string
          options?: Json | null
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "custom_field_definitions_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "custom_field_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      custom_field_groups: {
        Row: {
          created_at: string
          entity: string
          id: string
          name: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          entity?: string
          id?: string
          name: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          entity?: string
          id?: string
          name?: string
          sort_order?: number
        }
        Relationships: []
      }
      dashboard_widgets: {
        Row: {
          config: Json
          created_at: string
          id: string
          sort_order: number
          title: string
          user_id: string
          widget_type: string
        }
        ComputedFields: never
        Insert: {
          config?: Json
          created_at?: string
          id?: string
          sort_order?: number
          title: string
          user_id?: string
          widget_type?: string
        }
        Update: {
          config?: Json
          created_at?: string
          id?: string
          sort_order?: number
          title?: string
          user_id?: string
          widget_type?: string
        }
        Relationships: []
      }
      deal_stage_history: {
        Row: {
          deal_id: string
          entered_at: string
          id: string
          stage_id: string
        }
        ComputedFields: never
        Insert: {
          deal_id: string
          entered_at?: string
          id?: string
          stage_id: string
        }
        Update: {
          deal_id?: string
          entered_at?: string
          id?: string
          stage_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "deal_stage_history_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_stage_history_stage_id_fkey"
            columns: ["stage_id"]
            isOneToOne: false
            referencedRelation: "pipeline_stages"
            referencedColumns: ["id"]
          },
        ]
      }
      deals: {
        Row: {
          closed_at: string | null
          contact_id: string | null
          created_at: string
          custom_fields: Json
          expected_close_date: string | null
          id: string
          pipeline_id: string
          stage_id: string
          status: string
          title: string
          updated_at: string
          value: number
        }
        ComputedFields: never
        Insert: {
          closed_at?: string | null
          contact_id?: string | null
          created_at?: string
          custom_fields?: Json
          expected_close_date?: string | null
          id?: string
          pipeline_id: string
          stage_id: string
          status?: string
          title: string
          updated_at?: string
          value?: number
        }
        Update: {
          closed_at?: string | null
          contact_id?: string | null
          created_at?: string
          custom_fields?: Json
          expected_close_date?: string | null
          id?: string
          pipeline_id?: string
          stage_id?: string
          status?: string
          title?: string
          updated_at?: string
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "deals_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deals_pipeline_id_fkey"
            columns: ["pipeline_id"]
            isOneToOne: false
            referencedRelation: "pipelines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deals_stage_id_fkey"
            columns: ["stage_id"]
            isOneToOne: false
            referencedRelation: "pipeline_stages"
            referencedColumns: ["id"]
          },
        ]
      }
      email_campaign_recipients: {
        Row: {
          bounced_at: string | null
          campaign_id: string
          clicked_at: string | null
          complained_at: string | null
          contact_id: string | null
          created_at: string
          delivered_at: string | null
          email: string
          error_message: string | null
          id: string
          opened_at: string | null
          resend_email_id: string | null
          sent_at: string | null
          status: string
          unsubscribed_at: string | null
        }
        ComputedFields: never
        Insert: {
          bounced_at?: string | null
          campaign_id: string
          clicked_at?: string | null
          complained_at?: string | null
          contact_id?: string | null
          created_at?: string
          delivered_at?: string | null
          email: string
          error_message?: string | null
          id?: string
          opened_at?: string | null
          resend_email_id?: string | null
          sent_at?: string | null
          status?: string
          unsubscribed_at?: string | null
        }
        Update: {
          bounced_at?: string | null
          campaign_id?: string
          clicked_at?: string | null
          complained_at?: string | null
          contact_id?: string | null
          created_at?: string
          delivered_at?: string | null
          email?: string
          error_message?: string | null
          id?: string
          opened_at?: string | null
          resend_email_id?: string | null
          sent_at?: string | null
          status?: string
          unsubscribed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "email_campaign_recipients_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "email_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_campaign_recipients_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      email_campaigns: {
        Row: {
          audience_contact_id: string | null
          audience_list_id: string | null
          audience_type: string
          content: Json
          created_at: string
          created_by: string | null
          error_message: string | null
          from_email: string | null
          from_name: string | null
          id: string
          is_system: boolean
          name: string
          scheduled_at: string | null
          sent_at: string | null
          status: string
          subject: string
          template_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          audience_contact_id?: string | null
          audience_list_id?: string | null
          audience_type: string
          content?: Json
          created_at?: string
          created_by?: string | null
          error_message?: string | null
          from_email?: string | null
          from_name?: string | null
          id?: string
          is_system?: boolean
          name: string
          scheduled_at?: string | null
          sent_at?: string | null
          status?: string
          subject: string
          template_id?: string | null
          updated_at?: string
        }
        Update: {
          audience_contact_id?: string | null
          audience_list_id?: string | null
          audience_type?: string
          content?: Json
          created_at?: string
          created_by?: string | null
          error_message?: string | null
          from_email?: string | null
          from_name?: string | null
          id?: string
          is_system?: boolean
          name?: string
          scheduled_at?: string | null
          sent_at?: string | null
          status?: string
          subject?: string
          template_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_campaigns_audience_contact_id_fkey"
            columns: ["audience_contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_campaigns_audience_list_id_fkey"
            columns: ["audience_list_id"]
            isOneToOne: false
            referencedRelation: "contact_lists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_campaigns_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "email_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      email_events: {
        Row: {
          campaign_id: string
          created_at: string
          event_type: string
          id: string
          link_url: string | null
          occurred_at: string
          recipient_id: string
          resend_event_id: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          created_at?: string
          event_type: string
          id?: string
          link_url?: string | null
          occurred_at: string
          recipient_id: string
          resend_event_id: string
        }
        Update: {
          campaign_id?: string
          created_at?: string
          event_type?: string
          id?: string
          link_url?: string | null
          occurred_at?: string
          recipient_id?: string
          resend_event_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_events_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "email_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_events_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "email_campaign_recipients"
            referencedColumns: ["id"]
          },
        ]
      }
      email_metric_widgets: {
        Row: {
          config: Json
          created_at: string
          id: string
          sort_order: number
          title: string
          user_id: string
          widget_type: string
        }
        ComputedFields: never
        Insert: {
          config?: Json
          created_at?: string
          id?: string
          sort_order?: number
          title: string
          user_id?: string
          widget_type?: string
        }
        Update: {
          config?: Json
          created_at?: string
          id?: string
          sort_order?: number
          title?: string
          user_id?: string
          widget_type?: string
        }
        Relationships: []
      }
      email_suppressions: {
        Row: {
          contact_id: string | null
          created_at: string
          email: string
          id: string
          reason: string
        }
        ComputedFields: never
        Insert: {
          contact_id?: string | null
          created_at?: string
          email: string
          id?: string
          reason: string
        }
        Update: {
          contact_id?: string | null
          created_at?: string
          email?: string
          id?: string
          reason?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_suppressions_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      email_templates: {
        Row: {
          content: Json
          created_at: string
          id: string
          name: string
          subject: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          content?: Json
          created_at?: string
          id?: string
          name: string
          subject?: string
          updated_at?: string
        }
        Update: {
          content?: Json
          created_at?: string
          id?: string
          name?: string
          subject?: string
          updated_at?: string
        }
        Relationships: []
      }
      pipeline_stages: {
        Row: {
          color: string
          created_at: string
          id: string
          name: string
          pipeline_id: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string
          id?: string
          name: string
          pipeline_id: string
          sort_order?: number
        }
        Update: {
          color?: string
          created_at?: string
          id?: string
          name?: string
          pipeline_id?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "pipeline_stages_pipeline_id_fkey"
            columns: ["pipeline_id"]
            isOneToOne: false
            referencedRelation: "pipelines"
            referencedColumns: ["id"]
          },
        ]
      }
      pipelines: {
        Row: {
          created_at: string
          id: string
          is_default: boolean
          name: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_default?: boolean
          name: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          id?: string
          is_default?: boolean
          name?: string
          sort_order?: number
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          email: string
          full_name: string | null
          id: string
          role: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          full_name?: string | null
          id: string
          role?: string
        }
        Update: {
          created_at?: string
          email?: string
          full_name?: string | null
          id?: string
          role?: string
        }
        Relationships: []
      }
      scoring_rules: {
        Row: {
          created_at: string
          field_key: string | null
          field_source: string
          id: string
          is_active: boolean
          name: string
          operator: string
          points: number
          sort_order: number
          value: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          field_key?: string | null
          field_source: string
          id?: string
          is_active?: boolean
          name: string
          operator: string
          points?: number
          sort_order?: number
          value?: string | null
        }
        Update: {
          created_at?: string
          field_key?: string | null
          field_source?: string
          id?: string
          is_active?: boolean
          name?: string
          operator?: string
          points?: number
          sort_order?: number
          value?: string | null
        }
        Relationships: []
      }
      scoring_tiers: {
        Row: {
          color: string
          created_at: string
          id: string
          label: string
          min_score: number
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string
          id?: string
          label: string
          min_score?: number
          sort_order?: number
        }
        Update: {
          color?: string
          created_at?: string
          id?: string
          label?: string
          min_score?: number
          sort_order?: number
        }
        Relationships: []
      }
      tags: {
        Row: {
          color: string
          created_at: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          color?: string
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      tasks: {
        Row: {
          assigned_to: string | null
          completed_at: string | null
          contact_id: string | null
          created_at: string
          deal_id: string | null
          description: string | null
          due_date: string | null
          id: string
          status: string
          title: string
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          completed_at?: string | null
          contact_id?: string | null
          created_at?: string
          deal_id?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          status?: string
          title: string
        }
        Update: {
          assigned_to?: string | null
          completed_at?: string | null
          contact_id?: string | null
          created_at?: string
          deal_id?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          status?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "tasks_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
        ]
      }
      webhook_deliveries: {
        Row: {
          attempts: number
          created_at: string
          event_id: string | null
          event_type: string
          id: string
          last_attempt_at: string | null
          next_retry_at: string
          payload: Json
          response_status: number | null
          status: string
          subscription_id: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          created_at?: string
          event_id?: string | null
          event_type: string
          id?: string
          last_attempt_at?: string | null
          next_retry_at?: string
          payload: Json
          response_status?: number | null
          status?: string
          subscription_id: string
        }
        Update: {
          attempts?: number
          created_at?: string
          event_id?: string | null
          event_type?: string
          id?: string
          last_attempt_at?: string | null
          next_retry_at?: string
          payload?: Json
          response_status?: number | null
          status?: string
          subscription_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "webhook_deliveries_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "automation_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "webhook_deliveries_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "webhook_subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      webhook_subscriptions: {
        Row: {
          created_at: string
          events: string[]
          id: string
          is_active: boolean
          name: string
          secret: string
          updated_at: string
          url: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          events?: string[]
          id?: string
          is_active?: boolean
          name: string
          secret: string
          updated_at?: string
          url: string
        }
        Update: {
          created_at?: string
          events?: string[]
          id?: string
          is_active?: boolean
          name?: string
          secret?: string
          updated_at?: string
          url?: string
        }
        Relationships: []
      }
      whatsapp_conversations: {
        Row: {
          contact_id: string | null
          created_at: string
          id: string
          instance_id: string
          last_message_at: string | null
          last_message_direction: string | null
          last_message_preview: string | null
          phone: string | null
          phone_key: string | null
          push_name: string | null
          remote_jid: string
          unread_count: number
        }
        ComputedFields: never
        Insert: {
          contact_id?: string | null
          created_at?: string
          id?: string
          instance_id: string
          last_message_at?: string | null
          last_message_direction?: string | null
          last_message_preview?: string | null
          phone?: string | null
          phone_key?: never
          push_name?: string | null
          remote_jid: string
          unread_count?: number
        }
        Update: {
          contact_id?: string | null
          created_at?: string
          id?: string
          instance_id?: string
          last_message_at?: string | null
          last_message_direction?: string | null
          last_message_preview?: string | null
          phone?: string | null
          phone_key?: never
          push_name?: string | null
          remote_jid?: string
          unread_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_conversations_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_conversations_instance_id_fkey"
            columns: ["instance_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_instances"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_instances: {
        Row: {
          connected_at: string | null
          created_at: string
          created_by: string | null
          id: string
          instance_name: string
          name: string
          owner_id: string | null
          phone_number: string | null
          profile_name: string | null
          status: string
          status_changed_at: string | null
          updated_at: string
          webhook_token: string
        }
        ComputedFields: never
        Insert: {
          connected_at?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          instance_name: string
          name: string
          owner_id?: string | null
          phone_number?: string | null
          profile_name?: string | null
          status?: string
          status_changed_at?: string | null
          updated_at?: string
          webhook_token?: string
        }
        Update: {
          connected_at?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          instance_name?: string
          name?: string
          owner_id?: string | null
          phone_number?: string | null
          profile_name?: string | null
          status?: string
          status_changed_at?: string | null
          updated_at?: string
          webhook_token?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_instances_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_instances_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_messages: {
        Row: {
          attempts: number
          automation_id: string | null
          body: string | null
          contact_id: string | null
          conversation_id: string
          created_at: string
          direction: string
          enrollment_id: string | null
          error: string | null
          id: string
          instance_id: string
          message_type: string
          next_retry_at: string
          sent_at: string | null
          sent_by: string | null
          source: string
          status: string
          wa_message_id: string | null
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          automation_id?: string | null
          body?: string | null
          contact_id?: string | null
          conversation_id: string
          created_at?: string
          direction: string
          enrollment_id?: string | null
          error?: string | null
          id?: string
          instance_id: string
          message_type?: string
          next_retry_at?: string
          sent_at?: string | null
          sent_by?: string | null
          source?: string
          status?: string
          wa_message_id?: string | null
        }
        Update: {
          attempts?: number
          automation_id?: string | null
          body?: string | null
          contact_id?: string | null
          conversation_id?: string
          created_at?: string
          direction?: string
          enrollment_id?: string | null
          error?: string | null
          id?: string
          instance_id?: string
          message_type?: string
          next_retry_at?: string
          sent_at?: string | null
          sent_by?: string | null
          source?: string
          status?: string
          wa_message_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_messages_automation_id_fkey"
            columns: ["automation_id"]
            isOneToOne: false
            referencedRelation: "automations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_messages_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_messages_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "automation_enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_messages_instance_id_fkey"
            columns: ["instance_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_instances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_messages_sent_by_fkey"
            columns: ["sent_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      add_contact_tags: {
        Args: { p_contact_id: string; p_tags: string[] }
        Returns: {
          company: string | null
          created_at: string
          custom_fields: Json
          email: string | null
          id: string
          lead_source: string | null
          name: string
          phone: string | null
          score: number
          tags: string[]
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "contacts"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      claim_automation_events: {
        Args: { p_limit?: number }
        Returns: {
          contact_id: string | null
          created_at: string
          event_type: string
          id: string
          payload: Json
          processed_at: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "automation_events"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      compute_contact_score: {
        Args: {
          p_company: string
          p_custom: Json
          p_email: string
          p_name: string
          p_phone: string
          p_tags: string[]
        }
        Returns: number
      }
      detect_lead_source: { Args: { p_custom: Json }; Returns: string }
      get_ad_integration_secret: {
        Args: { p_platform: string }
        Returns: string
      }
      recalculate_all_contact_scores: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      remove_contact_tag: { Args: { tag_name: string }; Returns: undefined }
      remove_contact_tags: {
        Args: { p_contact_id: string; p_tags: string[] }
        Returns: {
          company: string | null
          created_at: string
          custom_fields: Json
          email: string | null
          id: string
          lead_source: string | null
          name: string
          phone: string | null
          score: number
          tags: string[]
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "contacts"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      rename_contact_tag: {
        Args: { new_name: string; old_name: string }
        Returns: undefined
      }
      set_ad_integration_secret: {
        Args: { p_platform: string; p_secret: string }
        Returns: undefined
      }
      whatsapp_bump_conversation: {
        Args: {
          p_at: string
          p_conversation_id: string
          p_direction: string
          p_preview: string
          p_unread: boolean
        }
        Returns: undefined
      }
      whatsapp_find_contact: { Args: { p_phone: string }; Returns: string }
      whatsapp_phone_key: { Args: { p: string }; Returns: string }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
