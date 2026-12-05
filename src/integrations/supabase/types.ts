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
    PostgrestVersion: "14.17"
  }
  public: {
    Tables: {
      athlete_ai_insights: {
        Row: {
          athlete_id: string
          created_at: string
          data_snapshot: Json
          id: string
          insight_type: string
          recommendation: string | null
          summary: string
        }
        Insert: {
          athlete_id: string
          created_at?: string
          data_snapshot?: Json
          id?: string
          insight_type?: string
          recommendation?: string | null
          summary: string
        }
        Update: {
          athlete_id?: string
          created_at?: string
          data_snapshot?: Json
          id?: string
          insight_type?: string
          recommendation?: string | null
          summary?: string
        }
        Relationships: [
          {
            foreignKeyName: "athlete_ai_insights_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
        ]
      }
      athlete_bio_links: {
        Row: {
          athlete_id: string
          click_count: number
          created_at: string
          destination_app_url: string | null
          id: string
          is_published: boolean
          slug: string
          updated_at: string
        }
        Insert: {
          athlete_id: string
          click_count?: number
          created_at?: string
          destination_app_url?: string | null
          id?: string
          is_published?: boolean
          slug: string
          updated_at?: string
        }
        Update: {
          athlete_id?: string
          click_count?: number
          created_at?: string
          destination_app_url?: string | null
          id?: string
          is_published?: boolean
          slug?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "athlete_bio_links_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
        ]
      }
      athlete_fan_apps: {
        Row: {
          app_name: string | null
          athlete_id: string
          config: Json
          created_at: string
          id: string
          is_published: boolean
          published_at: string | null
          slug: string
          updated_at: string
          view_count: number
        }
        Insert: {
          app_name?: string | null
          athlete_id: string
          config?: Json
          created_at?: string
          id?: string
          is_published?: boolean
          published_at?: string | null
          slug: string
          updated_at?: string
          view_count?: number
        }
        Update: {
          app_name?: string | null
          athlete_id?: string
          config?: Json
          created_at?: string
          id?: string
          is_published?: boolean
          published_at?: string | null
          slug?: string
          updated_at?: string
          view_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "athlete_fan_apps_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: true
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
        ]
      }
      athlete_members: {
        Row: {
          athlete_id: string
          created_at: string
          user_id: string
        }
        Insert: {
          athlete_id: string
          created_at?: string
          user_id: string
        }
        Update: {
          athlete_id?: string
          created_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "athlete_members_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
        ]
      }
      athlete_registry: {
        Row: {
          athlete_id: string | null
          availability: string
          canonical_name: string
          event_types: string[]
          home_markets: string[]
          id: string
          is_active: boolean
          league: string | null
          needs_approval: boolean
          photo_url: string | null
          relationship: string
          source: string
          source_url: string | null
          sport: string | null
          team: string | null
          topics: string[]
          updated_at: string
        }
        Insert: {
          athlete_id?: string | null
          availability?: string
          canonical_name: string
          event_types?: string[]
          home_markets?: string[]
          id?: string
          is_active?: boolean
          league?: string | null
          needs_approval?: boolean
          photo_url?: string | null
          relationship?: string
          source?: string
          source_url?: string | null
          sport?: string | null
          team?: string | null
          topics?: string[]
          updated_at?: string
        }
        Update: {
          athlete_id?: string | null
          availability?: string
          canonical_name?: string
          event_types?: string[]
          home_markets?: string[]
          id?: string
          is_active?: boolean
          league?: string | null
          needs_approval?: boolean
          photo_url?: string | null
          relationship?: string
          source?: string
          source_url?: string | null
          sport?: string | null
          team?: string | null
          topics?: string[]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "athlete_registry_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
        ]
      }
      athlete_registry_private: {
        Row: {
          conflict_categories: string[]
          exclusivity_notes: string
          internal_notes: string
          manager_contact: string
          registry_id: string
          updated_at: string
        }
        Insert: {
          conflict_categories?: string[]
          exclusivity_notes?: string
          internal_notes?: string
          manager_contact?: string
          registry_id: string
          updated_at?: string
        }
        Update: {
          conflict_categories?: string[]
          exclusivity_notes?: string
          internal_notes?: string
          manager_contact?: string
          registry_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "athlete_registry_private_registry_id_fkey"
            columns: ["registry_id"]
            isOneToOne: true
            referencedRelation: "athlete_registry"
            referencedColumns: ["id"]
          },
        ]
      }
      athlete_themes: {
        Row: {
          accent_color: string
          accent_hover: string
          athlete_id: string
          background_image: string | null
          bg_solid: string
          button_bg: string
          button_border_radius: number
          button_text: string
          created_at: string
          fan_app_name: string | null
          gradient_from: string
          gradient_to: string
          gradient_via: string
          headline: string | null
          is_published: boolean
          logo_url: string | null
          subheadline: string | null
          tagline: string | null
          template_id: string
          updated_at: string
        }
        Insert: {
          accent_color?: string
          accent_hover?: string
          athlete_id: string
          background_image?: string | null
          bg_solid?: string
          button_bg?: string
          button_border_radius?: number
          button_text?: string
          created_at?: string
          fan_app_name?: string | null
          gradient_from?: string
          gradient_to?: string
          gradient_via?: string
          headline?: string | null
          is_published?: boolean
          logo_url?: string | null
          subheadline?: string | null
          tagline?: string | null
          template_id?: string
          updated_at?: string
        }
        Update: {
          accent_color?: string
          accent_hover?: string
          athlete_id?: string
          background_image?: string | null
          bg_solid?: string
          button_bg?: string
          button_border_radius?: number
          button_text?: string
          created_at?: string
          fan_app_name?: string | null
          gradient_from?: string
          gradient_to?: string
          gradient_via?: string
          headline?: string | null
          is_published?: boolean
          logo_url?: string | null
          subheadline?: string | null
          tagline?: string | null
          template_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "athlete_themes_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: true
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
        ]
      }
      athletes: {
        Row: {
          bio_short: string | null
          competition_level: string | null
          created_at: string
          display_name: string | null
          full_name: string
          gender: string | null
          id: string
          league: string | null
          onboarding_completed: boolean
          position: string | null
          profile_key: string | null
          profile_photo_url: string | null
          sport: string | null
          sport_icon: string | null
          team_or_league: string | null
          updated_at: string
        }
        Insert: {
          bio_short?: string | null
          competition_level?: string | null
          created_at?: string
          display_name?: string | null
          full_name: string
          gender?: string | null
          id?: string
          league?: string | null
          onboarding_completed?: boolean
          position?: string | null
          profile_key?: string | null
          profile_photo_url?: string | null
          sport?: string | null
          sport_icon?: string | null
          team_or_league?: string | null
          updated_at?: string
        }
        Update: {
          bio_short?: string | null
          competition_level?: string | null
          created_at?: string
          display_name?: string | null
          full_name?: string
          gender?: string | null
          id?: string
          league?: string | null
          onboarding_completed?: boolean
          position?: string | null
          profile_key?: string | null
          profile_photo_url?: string | null
          sport?: string | null
          sport_icon?: string | null
          team_or_league?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      brand_identities: {
        Row: {
          accent_color: string | null
          canonical_name: string
          domain: string
          logo_square: string | null
          logo_wordmark_dark: string | null
          logo_wordmark_light: string | null
          needs_review: boolean
          primary_color: string
          provenance: string
          provider_metadata: Json
          secondary_color: string | null
          synced_at: string
          updated_by: string | null
          verified: boolean
        }
        Insert: {
          accent_color?: string | null
          canonical_name: string
          domain: string
          logo_square?: string | null
          logo_wordmark_dark?: string | null
          logo_wordmark_light?: string | null
          needs_review?: boolean
          primary_color?: string
          provenance?: string
          provider_metadata?: Json
          secondary_color?: string | null
          synced_at?: string
          updated_by?: string | null
          verified?: boolean
        }
        Update: {
          accent_color?: string | null
          canonical_name?: string
          domain?: string
          logo_square?: string | null
          logo_wordmark_dark?: string | null
          logo_wordmark_light?: string | null
          needs_review?: boolean
          primary_color?: string
          provenance?: string
          provider_metadata?: Json
          secondary_color?: string | null
          synced_at?: string
          updated_by?: string | null
          verified?: boolean
        }
        Relationships: []
      }
      brand_invites: {
        Row: {
          accepted_at: string | null
          created_at: string
          email: string
          id: string
          invited_by: string
          org_id: string
        }
        Insert: {
          accepted_at?: string | null
          created_at?: string
          email: string
          id?: string
          invited_by: string
          org_id: string
        }
        Update: {
          accepted_at?: string | null
          created_at?: string
          email?: string
          id?: string
          invited_by?: string
          org_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "brand_invites_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "brand_organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      brand_members: {
        Row: {
          created_at: string
          org_id: string
          role: string
          user_id: string
        }
        Insert: {
          created_at?: string
          org_id: string
          role?: string
          user_id: string
        }
        Update: {
          created_at?: string
          org_id?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "brand_members_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "brand_organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      brand_organizations: {
        Row: {
          budget_range: string
          created_at: string
          created_by: string
          domain: string | null
          goals: string[]
          id: string
          industry: string
          markets: string[]
          name: string
          primary_color: string
          updated_at: string
        }
        Insert: {
          budget_range?: string
          created_at?: string
          created_by: string
          domain?: string | null
          goals?: string[]
          id?: string
          industry?: string
          markets?: string[]
          name: string
          primary_color?: string
          updated_at?: string
        }
        Update: {
          budget_range?: string
          created_at?: string
          created_by?: string
          domain?: string | null
          goals?: string[]
          id?: string
          industry?: string
          markets?: string[]
          name?: string
          primary_color?: string
          updated_at?: string
        }
        Relationships: []
      }
      brand_proposal_activity: {
        Row: {
          actor: string | null
          created_at: string
          from_status: string | null
          id: string
          proposal_id: string
          to_status: string
        }
        Insert: {
          actor?: string | null
          created_at?: string
          from_status?: string | null
          id?: string
          proposal_id: string
          to_status: string
        }
        Update: {
          actor?: string | null
          created_at?: string
          from_status?: string | null
          id?: string
          proposal_id?: string
          to_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "brand_proposal_activity_proposal_id_fkey"
            columns: ["proposal_id"]
            isOneToOne: false
            referencedRelation: "brand_proposals"
            referencedColumns: ["id"]
          },
        ]
      }
      brand_proposals: {
        Row: {
          athlete_ids: string[]
          athlete_names: string[]
          brief: string
          budget_max: number | null
          budget_min: number | null
          city: string
          concept: Json
          created_at: string
          created_by: string
          deliverables: string[]
          end_date: string | null
          goals: string[]
          groups: string[]
          id: string
          org_id: string
          published_event_id: string | null
          source_event_id: string | null
          start_date: string | null
          status: string
          tier: string
          title: string
          updated_at: string
        }
        Insert: {
          athlete_ids?: string[]
          athlete_names?: string[]
          brief?: string
          budget_max?: number | null
          budget_min?: number | null
          city?: string
          concept?: Json
          created_at?: string
          created_by: string
          deliverables?: string[]
          end_date?: string | null
          goals?: string[]
          groups?: string[]
          id?: string
          org_id: string
          published_event_id?: string | null
          source_event_id?: string | null
          start_date?: string | null
          status?: string
          tier?: string
          title: string
          updated_at?: string
        }
        Update: {
          athlete_ids?: string[]
          athlete_names?: string[]
          brief?: string
          budget_max?: number | null
          budget_min?: number | null
          city?: string
          concept?: Json
          created_at?: string
          created_by?: string
          deliverables?: string[]
          end_date?: string | null
          goals?: string[]
          groups?: string[]
          id?: string
          org_id?: string
          published_event_id?: string | null
          source_event_id?: string | null
          start_date?: string | null
          status?: string
          tier?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "brand_proposals_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "brand_organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "brand_proposals_published_event_id_fkey"
            columns: ["published_event_id"]
            isOneToOne: false
            referencedRelation: "circle_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "brand_proposals_source_event_id_fkey"
            columns: ["source_event_id"]
            isOneToOne: false
            referencedRelation: "circle_events"
            referencedColumns: ["id"]
          },
        ]
      }
      brand_provider_assets: {
        Row: {
          domain: string
          expires_at: string
          provider: Json
        }
        Insert: {
          domain: string
          expires_at: string
          provider: Json
        }
        Update: {
          domain?: string
          expires_at?: string
          provider?: Json
        }
        Relationships: []
      }
      brand_shortlist: {
        Row: {
          created_at: string
          id: string
          item_key: string
          label: string
          org_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          item_key: string
          label?: string
          org_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          item_key?: string
          label?: string
          org_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "brand_shortlist_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "brand_organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      circle_community_posts: {
        Row: {
          app_slug: string
          body: string
          created_at: string
          id: string
          status: string
          user_id: string
        }
        Insert: {
          app_slug: string
          body: string
          created_at?: string
          id?: string
          status?: string
          user_id: string
        }
        Update: {
          app_slug?: string
          body?: string
          created_at?: string
          id?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "circle_community_posts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      circle_event_approvals: {
        Row: {
          decided_at: string
          decided_by: string
          decision: string
          event_id: string
          id: string
          kind: string
          note: string | null
        }
        Insert: {
          decided_at?: string
          decided_by?: string
          decision: string
          event_id: string
          id?: string
          kind: string
          note?: string | null
        }
        Update: {
          decided_at?: string
          decided_by?: string
          decision?: string
          event_id?: string
          id?: string
          kind?: string
          note?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "circle_event_approvals_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "circle_events"
            referencedColumns: ["id"]
          },
        ]
      }
      circle_event_rsvps: {
        Row: {
          checked_in_at: string | null
          code: string
          created_at: string
          event_id: string
          id: string
          status: string
          ticket_tier: string
          user_id: string
        }
        Insert: {
          checked_in_at?: string | null
          code?: string
          created_at?: string
          event_id: string
          id?: string
          status?: string
          ticket_tier?: string
          user_id?: string
        }
        Update: {
          checked_in_at?: string | null
          code?: string
          created_at?: string
          event_id?: string
          id?: string
          status?: string
          ticket_tier?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "circle_event_rsvps_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "circle_events"
            referencedColumns: ["id"]
          },
        ]
      }
      circle_event_status_log: {
        Row: {
          changed_at: string
          changed_by: string | null
          event_id: string
          from_status: string | null
          id: string
          to_status: string
        }
        Insert: {
          changed_at?: string
          changed_by?: string | null
          event_id: string
          from_status?: string | null
          id?: string
          to_status: string
        }
        Update: {
          changed_at?: string
          changed_by?: string | null
          event_id?: string
          from_status?: string | null
          id?: string
          to_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "circle_event_status_log_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "circle_events"
            referencedColumns: ["id"]
          },
        ]
      }
      circle_events: {
        Row: {
          athlete_id: string
          capacity: number | null
          city: string
          cohost_athlete_ids: string[]
          created_at: string
          created_by: string
          description: string
          ends_at: string | null
          event_type: string
          giveaways: Json
          hero_image_url: string | null
          hero_video_url: string | null
          id: string
          lat: number | null
          lng: number | null
          min_age: number | null
          page: Json
          published_at: string | null
          review_note: string | null
          rsvp_required: boolean
          sponsorship_available: boolean
          starts_at: string | null
          status: string
          ticket_tiers: Json
          title: string
          updated_at: string
          venue: string
        }
        Insert: {
          athlete_id: string
          capacity?: number | null
          city?: string
          cohost_athlete_ids?: string[]
          created_at?: string
          created_by?: string
          description?: string
          ends_at?: string | null
          event_type?: string
          giveaways?: Json
          hero_image_url?: string | null
          hero_video_url?: string | null
          id?: string
          lat?: number | null
          lng?: number | null
          min_age?: number | null
          page?: Json
          published_at?: string | null
          review_note?: string | null
          rsvp_required?: boolean
          sponsorship_available?: boolean
          starts_at?: string | null
          status?: string
          ticket_tiers?: Json
          title: string
          updated_at?: string
          venue?: string
        }
        Update: {
          athlete_id?: string
          capacity?: number | null
          city?: string
          cohost_athlete_ids?: string[]
          created_at?: string
          created_by?: string
          description?: string
          ends_at?: string | null
          event_type?: string
          giveaways?: Json
          hero_image_url?: string | null
          hero_video_url?: string | null
          id?: string
          lat?: number | null
          lng?: number | null
          min_age?: number | null
          page?: Json
          published_at?: string | null
          review_note?: string | null
          rsvp_required?: boolean
          sponsorship_available?: boolean
          starts_at?: string | null
          status?: string
          ticket_tiers?: Json
          title?: string
          updated_at?: string
          venue?: string
        }
        Relationships: [
          {
            foreignKeyName: "circle_events_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
        ]
      }
      circle_members: {
        Row: {
          analytics_opt_in: boolean
          app_slug: string
          challenge_days: Json
          created_at: string
          goal: string
          interests: Json
          newsletter_opt_in: boolean
          notifications_opt_in: boolean
          onboarding_complete: boolean
          saved_content: Json
          terms_accepted_at: string | null
          user_id: string
          watch_progress: Json
        }
        Insert: {
          analytics_opt_in?: boolean
          app_slug: string
          challenge_days?: Json
          created_at?: string
          goal?: string
          interests?: Json
          newsletter_opt_in?: boolean
          notifications_opt_in?: boolean
          onboarding_complete?: boolean
          saved_content?: Json
          terms_accepted_at?: string | null
          user_id: string
          watch_progress?: Json
        }
        Update: {
          analytics_opt_in?: boolean
          app_slug?: string
          challenge_days?: Json
          created_at?: string
          goal?: string
          interests?: Json
          newsletter_opt_in?: boolean
          notifications_opt_in?: boolean
          onboarding_complete?: boolean
          saved_content?: Json
          terms_accepted_at?: string | null
          user_id?: string
          watch_progress?: Json
        }
        Relationships: [
          {
            foreignKeyName: "circle_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      circle_reports: {
        Row: {
          created_at: string
          id: string
          post_id: string
          reason: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          post_id: string
          reason: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          post_id?: string
          reason?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "circle_reports_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "circle_community_posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "circle_reports_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      fan_news_access: {
        Row: {
          app_slug: string
          consented_at: string
          country_code: string
          created_at: string
          id: string
          phone: string
          updated_at: string
        }
        Insert: {
          app_slug: string
          consented_at?: string
          country_code: string
          created_at?: string
          id?: string
          phone: string
          updated_at?: string
        }
        Update: {
          app_slug?: string
          consented_at?: string
          country_code?: string
          created_at?: string
          id?: string
          phone?: string
          updated_at?: string
        }
        Relationships: []
      }
      instagram_account_stats: {
        Row: {
          biography: string | null
          followers_count: number
          follows_count: number
          ig_user_id: string
          impressions: number
          last_synced_at: string
          media_count: number
          name: string | null
          profile_picture_url: string | null
          profile_views: number
          reach: number
          username: string | null
          website: string | null
        }
        Insert: {
          biography?: string | null
          followers_count?: number
          follows_count?: number
          ig_user_id: string
          impressions?: number
          last_synced_at?: string
          media_count?: number
          name?: string | null
          profile_picture_url?: string | null
          profile_views?: number
          reach?: number
          username?: string | null
          website?: string | null
        }
        Update: {
          biography?: string | null
          followers_count?: number
          follows_count?: number
          ig_user_id?: string
          impressions?: number
          last_synced_at?: string
          media_count?: number
          name?: string | null
          profile_picture_url?: string | null
          profile_views?: number
          reach?: number
          username?: string | null
          website?: string | null
        }
        Relationships: []
      }
      instagram_auth: {
        Row: {
          access_token: string
          athlete_id: string | null
          connected_at: string
          id: string
          ig_user_id: string
          page_id: string | null
          page_name: string | null
          token_expires_at: string | null
          username: string | null
        }
        Insert: {
          access_token: string
          athlete_id?: string | null
          connected_at?: string
          id?: string
          ig_user_id: string
          page_id?: string | null
          page_name?: string | null
          token_expires_at?: string | null
          username?: string | null
        }
        Update: {
          access_token?: string
          athlete_id?: string | null
          connected_at?: string
          id?: string
          ig_user_id?: string
          page_id?: string | null
          page_name?: string | null
          token_expires_at?: string | null
          username?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "instagram_auth_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
        ]
      }
      instagram_media: {
        Row: {
          caption: string | null
          comments_count: number
          ig_user_id: string
          impressions: number
          like_count: number
          media_id: string
          media_product_type: string | null
          media_type: string | null
          media_url: string | null
          permalink: string | null
          reach: number
          saved: number
          thumbnail_url: string | null
          timestamp: string | null
        }
        Insert: {
          caption?: string | null
          comments_count?: number
          ig_user_id: string
          impressions?: number
          like_count?: number
          media_id: string
          media_product_type?: string | null
          media_type?: string | null
          media_url?: string | null
          permalink?: string | null
          reach?: number
          saved?: number
          thumbnail_url?: string | null
          timestamp?: string | null
        }
        Update: {
          caption?: string | null
          comments_count?: number
          ig_user_id?: string
          impressions?: number
          like_count?: number
          media_id?: string
          media_product_type?: string | null
          media_type?: string | null
          media_url?: string | null
          permalink?: string | null
          reach?: number
          saved?: number
          thumbnail_url?: string | null
          timestamp?: string | null
        }
        Relationships: []
      }
      live_chat_messages: {
        Row: {
          body: string
          created_at: string
          id: string
          kind: string
          session_id: string
          username: string
        }
        Insert: {
          body: string
          created_at?: string
          id?: string
          kind?: string
          session_id: string
          username?: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          kind?: string
          session_id?: string
          username?: string
        }
        Relationships: [
          {
            foreignKeyName: "live_chat_messages_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "live_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      live_sessions: {
        Row: {
          athlete_id: string | null
          created_at: string
          created_by: string | null
          ended_at: string | null
          id: string
          pinned_items: Json
          scheduled_at: string | null
          started_at: string | null
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          athlete_id?: string | null
          created_at?: string
          created_by?: string | null
          ended_at?: string | null
          id?: string
          pinned_items?: Json
          scheduled_at?: string | null
          started_at?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Update: {
          athlete_id?: string | null
          created_at?: string
          created_by?: string | null
          ended_at?: string | null
          id?: string
          pinned_items?: Json
          scheduled_at?: string | null
          started_at?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "live_sessions_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
        ]
      }
      onboarding_state: {
        Row: {
          completed_at: string | null
          created_at: string
          has_completed_onboarding: boolean
          profile_key: string
          updated_at: string
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          has_completed_onboarding?: boolean
          profile_key: string
          updated_at?: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          has_completed_onboarding?: boolean
          profile_key?: string
          updated_at?: string
        }
        Relationships: []
      }
      platform_connections: {
        Row: {
          athlete_id: string | null
          connected: boolean
          created_at: string
          display_name: string
          follower_count: number | null
          handle: string | null
          id: string
          last_synced_at: string | null
          platform: string
          updated_at: string
        }
        Insert: {
          athlete_id?: string | null
          connected?: boolean
          created_at?: string
          display_name: string
          follower_count?: number | null
          handle?: string | null
          id?: string
          last_synced_at?: string | null
          platform: string
          updated_at?: string
        }
        Update: {
          athlete_id?: string | null
          connected?: boolean
          created_at?: string
          display_name?: string
          follower_count?: number | null
          handle?: string | null
          id?: string
          last_synced_at?: string | null
          platform?: string
          updated_at?: string
        }
        Relationships: []
      }
      platform_follower_snapshots: {
        Row: {
          athlete_id: string | null
          captured_on: string
          created_at: string
          follower_count: number
          id: string
          platform: string
        }
        Insert: {
          athlete_id?: string | null
          captured_on?: string
          created_at?: string
          follower_count: number
          id?: string
          platform: string
        }
        Update: {
          athlete_id?: string | null
          captured_on?: string
          created_at?: string
          follower_count?: number
          id?: string
          platform?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string
          created_at: string
          display_name: string
          id: string
        }
        Insert: {
          avatar_url?: string
          created_at?: string
          display_name?: string
          id: string
        }
        Update: {
          avatar_url?: string
          created_at?: string
          display_name?: string
          id?: string
        }
        Relationships: []
      }
      sponsor_assets: {
        Row: {
          accent_color: string
          approved_at: string | null
          approved_by: string | null
          backing: string
          brand_approval_reference: string
          brand_approver: string
          id: string
          logo_on_dark_svg: string
          logo_on_dark_url: string
          logo_on_light_svg: string
          logo_on_light_url: string
          logo_path: string
          logo_scale: number
          name: string
          official_source: string
          original_url: string
          palette_status: string
          primary_color: string
          provenance_notes: string
          status: string
          svg_markup: string
          text_color: string
          updated_at: string
          variant_source: string
          variants: Json
          verification: string
        }
        Insert: {
          accent_color: string
          approved_at?: string | null
          approved_by?: string | null
          backing?: string
          brand_approval_reference?: string
          brand_approver?: string
          id: string
          logo_on_dark_svg?: string
          logo_on_dark_url?: string
          logo_on_light_svg?: string
          logo_on_light_url?: string
          logo_path?: string
          logo_scale?: number
          name: string
          official_source?: string
          original_url?: string
          palette_status?: string
          primary_color: string
          provenance_notes?: string
          status?: string
          svg_markup?: string
          text_color?: string
          updated_at?: string
          variant_source?: string
          variants?: Json
          verification?: string
        }
        Update: {
          accent_color?: string
          approved_at?: string | null
          approved_by?: string | null
          backing?: string
          brand_approval_reference?: string
          brand_approver?: string
          id?: string
          logo_on_dark_svg?: string
          logo_on_dark_url?: string
          logo_on_light_svg?: string
          logo_on_light_url?: string
          logo_path?: string
          logo_scale?: number
          name?: string
          official_source?: string
          original_url?: string
          palette_status?: string
          primary_color?: string
          provenance_notes?: string
          status?: string
          svg_markup?: string
          text_color?: string
          updated_at?: string
          variant_source?: string
          variants?: Json
          verification?: string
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
      youtube_auth: {
        Row: {
          access_token: string
          athlete_id: string | null
          channel_id: string
          channel_title: string | null
          connected_at: string
          handle: string | null
          id: string
          refresh_token: string | null
          token_expires_at: string | null
        }
        Insert: {
          access_token: string
          athlete_id?: string | null
          channel_id: string
          channel_title?: string | null
          connected_at?: string
          handle?: string | null
          id?: string
          refresh_token?: string | null
          token_expires_at?: string | null
        }
        Update: {
          access_token?: string
          athlete_id?: string | null
          channel_id?: string
          channel_title?: string | null
          connected_at?: string
          handle?: string | null
          id?: string
          refresh_token?: string | null
          token_expires_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "youtube_auth_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
        ]
      }
      youtube_channel_stats: {
        Row: {
          athlete_id: string | null
          channel_id: string
          handle: string | null
          last_synced_at: string
          subscribers: number
          thumbnail_url: string | null
          title: string | null
          total_videos: number
          total_views: number
        }
        Insert: {
          athlete_id?: string | null
          channel_id: string
          handle?: string | null
          last_synced_at?: string
          subscribers?: number
          thumbnail_url?: string | null
          title?: string | null
          total_videos?: number
          total_views?: number
        }
        Update: {
          athlete_id?: string | null
          channel_id?: string
          handle?: string | null
          last_synced_at?: string
          subscribers?: number
          thumbnail_url?: string | null
          title?: string | null
          total_videos?: number
          total_views?: number
        }
        Relationships: [
          {
            foreignKeyName: "youtube_channel_stats_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
        ]
      }
      youtube_videos: {
        Row: {
          athlete_id: string | null
          channel_id: string
          comment_count: number
          description: string | null
          duration_seconds: number
          last_synced_at: string
          like_count: number
          published_at: string | null
          thumbnail_url: string | null
          title: string | null
          video_id: string
          view_count: number
        }
        Insert: {
          athlete_id?: string | null
          channel_id: string
          comment_count?: number
          description?: string | null
          duration_seconds?: number
          last_synced_at?: string
          like_count?: number
          published_at?: string | null
          thumbnail_url?: string | null
          title?: string | null
          video_id: string
          view_count?: number
        }
        Update: {
          athlete_id?: string | null
          channel_id?: string
          comment_count?: number
          description?: string | null
          duration_seconds?: number
          last_synced_at?: string
          like_count?: number
          published_at?: string | null
          thumbnail_url?: string | null
          title?: string | null
          video_id?: string
          view_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "youtube_videos_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_brand_invites: { Args: never; Returns: number }
      brand_event_totals: {
        Args: { _event_ids: string[] }
        Returns: {
          capacity: number
          checked_in: number
          event_id: string
          rsvps: number
        }[]
      }
      circle_check_in: { Args: { _code: string }; Returns: Json }
      circle_event_spots: { Args: { _event_id: string }; Returns: number }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_brand_member: {
        Args: { _org_id: string; _owner?: boolean; _user_id: string }
        Returns: boolean
      }
      manages_any_athlete: {
        Args: { _ids: string[]; _user_id: string }
        Returns: boolean
      }
      manages_athlete: {
        Args: { _athlete_id: string; _user_id: string }
        Returns: boolean
      }
      registry_conflicts: {
        Args: { _category: string }
        Returns: {
          conflicted: boolean
          registry_id: string
        }[]
      }
      registry_metrics: {
        Args: never
        Returns: {
          checked_in: number
          events: number
          followers: number
          registry_id: string
          rsvps: number
        }[]
      }
    }
    Enums: {
      app_role: "admin" | "athlete" | "brand"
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
      app_role: ["admin", "athlete", "brand"],
    },
  },
} as const
