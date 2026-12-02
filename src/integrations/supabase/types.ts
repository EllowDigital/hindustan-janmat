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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      article_media: {
        Row: {
          article_id: string
          created_at: string
          display_order: number
          media_asset_id: string
          purpose: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          article_id: string
          created_at?: string
          display_order?: number
          media_asset_id: string
          purpose: string
          updated_at?: string
        }
        Update: {
          article_id?: string
          created_at?: string
          display_order?: number
          media_asset_id?: string
          purpose?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "article_media_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "article_media_media_asset_id_fkey"
            columns: ["media_asset_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      article_tags: {
        Row: {
          article_id: string
          created_at: string
          tag_id: string
        }
        ComputedFields: never
        Insert: {
          article_id: string
          created_at?: string
          tag_id: string
        }
        Update: {
          article_id?: string
          created_at?: string
          tag_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "article_tags_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "article_tags_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "tags"
            referencedColumns: ["id"]
          },
        ]
      }
      article_translation_groups: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "article_translation_groups_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      article_view_stats: {
        Row: {
          article_id: string
          created_at: string
          id: string
          updated_at: string
          view_count: number
          view_date: string
        }
        ComputedFields: never
        Insert: {
          article_id: string
          created_at?: string
          id?: string
          updated_at?: string
          view_count?: number
          view_date?: string
        }
        Update: {
          article_id?: string
          created_at?: string
          id?: string
          updated_at?: string
          view_count?: number
          view_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "article_view_stats_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
        ]
      }
      articles: {
        Row: {
          archived_at: string | null
          author_id: string | null
          category_id: string
          content: NonNullable<Json>
          created_at: string
          created_by: string
          excerpt: string | null
          featured_media_id: string | null
          id: string
          is_breaking: boolean
          is_featured: boolean
          language: string
          location_city: string | null
          location_scope: string
          location_state: string | null
          published_at: string | null
          scheduled_at: string | null
          search_vector: unknown
          seo_description: string | null
          seo_title: string | null
          slug: string
          social_media_id: string | null
          status: Database["public"]["Enums"]["article_status"]
          subtitle: string | null
          title: string
          translation_group_id: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          author_id?: string | null
          category_id: string
          content?: NonNullable<Json>
          created_at?: string
          created_by?: string
          excerpt?: string | null
          featured_media_id?: string | null
          id?: string
          is_breaking?: boolean
          is_featured?: boolean
          language: string
          location_city?: string | null
          location_scope?: string
          location_state?: string | null
          published_at?: string | null
          scheduled_at?: string | null
          search_vector?: never
          seo_description?: string | null
          seo_title?: string | null
          slug: string
          social_media_id?: string | null
          status?: Database["public"]["Enums"]["article_status"]
          subtitle?: string | null
          title: string
          translation_group_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          archived_at?: string | null
          author_id?: string | null
          category_id?: string
          content?: NonNullable<Json>
          created_at?: string
          created_by?: string
          excerpt?: string | null
          featured_media_id?: string | null
          id?: string
          is_breaking?: boolean
          is_featured?: boolean
          language?: string
          location_city?: string | null
          location_scope?: string
          location_state?: string | null
          published_at?: string | null
          scheduled_at?: string | null
          search_vector?: never
          seo_description?: string | null
          seo_title?: string | null
          slug?: string
          social_media_id?: string | null
          status?: Database["public"]["Enums"]["article_status"]
          subtitle?: string | null
          title?: string
          translation_group_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "articles_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "authors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "articles_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "articles_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "articles_featured_media_id_fkey"
            columns: ["featured_media_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "articles_social_media_id_fkey"
            columns: ["social_media_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "articles_translation_group_id_fkey"
            columns: ["translation_group_id"]
            isOneToOne: false
            referencedRelation: "article_translation_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "articles_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          entity_id: string
          entity_type: string
          id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          entity_id: string
          entity_type: string
          id?: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          entity_id?: string
          entity_type?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      authors: {
        Row: {
          avatar_media_id: string | null
          bio_en: string | null
          bio_hi: string | null
          created_at: string
          designation: string | null
          id: string
          is_active: boolean
          name_en: string
          name_hi: string
          profile_id: string | null
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_media_id?: string | null
          bio_en?: string | null
          bio_hi?: string | null
          created_at?: string
          designation?: string | null
          id?: string
          is_active?: boolean
          name_en: string
          name_hi: string
          profile_id?: string | null
          slug: string
          updated_at?: string
        }
        Update: {
          avatar_media_id?: string | null
          bio_en?: string | null
          bio_hi?: string | null
          created_at?: string
          designation?: string | null
          id?: string
          is_active?: boolean
          name_en?: string
          name_hi?: string
          profile_id?: string | null
          slug?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "authors_avatar_media_id_fkey"
            columns: ["avatar_media_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "authors_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      breaking_news: {
        Row: {
          created_at: string
          display_order: number
          expires_at: string | null
          id: string
          is_active: boolean
          link: string | null
          starts_at: string
          text_en: string | null
          text_hi: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_order?: number
          expires_at?: string | null
          id?: string
          is_active?: boolean
          link?: string | null
          starts_at?: string
          text_en?: string | null
          text_hi: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_order?: number
          expires_at?: string | null
          id?: string
          is_active?: boolean
          link?: string | null
          starts_at?: string
          text_en?: string | null
          text_hi?: string
          updated_at?: string
        }
        Relationships: []
      }
      categories: {
        Row: {
          created_at: string
          description_en: string | null
          description_hi: string | null
          display_order: number
          id: string
          is_active: boolean
          name_en: string
          name_hi: string
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description_en?: string | null
          description_hi?: string | null
          display_order?: number
          id?: string
          is_active?: boolean
          name_en: string
          name_hi: string
          slug: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description_en?: string | null
          description_hi?: string | null
          display_order?: number
          id?: string
          is_active?: boolean
          name_en?: string
          name_hi?: string
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      contact_messages: {
        Row: {
          created_at: string
          email: string
          id: string
          message: string
          name: string
          status: string
          subject: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          message: string
          name: string
          status?: string
          subject: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          message?: string
          name?: string
          status?: string
          subject?: string
          updated_at?: string
        }
        Relationships: []
      }
      daily_activity_counts: {
        Row: {
          activity: string
          activity_date: string
          event_count: number
        }
        ComputedFields: never
        Insert: {
          activity: string
          activity_date?: string
          event_count?: number
        }
        Update: {
          activity?: string
          activity_date?: string
          event_count?: number
        }
        Relationships: []
      }
      media_assets: {
        Row: {
          alt_text_en: string | null
          alt_text_hi: string | null
          bytes: number
          caption_en: string | null
          caption_hi: string | null
          cloudinary_asset_id: string
          cloudinary_public_id: string
          created_at: string
          credit: string | null
          delivery_type: string
          duration: number | null
          folder: string
          format: string
          height: number
          id: string
          resource_type: string
          secure_url: string
          status: Database["public"]["Enums"]["media_status"]
          updated_at: string
          uploaded_by: string | null
          version: number
          width: number
        }
        ComputedFields: never
        Insert: {
          alt_text_en?: string | null
          alt_text_hi?: string | null
          bytes: number
          caption_en?: string | null
          caption_hi?: string | null
          cloudinary_asset_id: string
          cloudinary_public_id: string
          created_at?: string
          credit?: string | null
          delivery_type?: string
          duration?: number | null
          folder: string
          format: string
          height: number
          id?: string
          resource_type: string
          secure_url: string
          status?: Database["public"]["Enums"]["media_status"]
          updated_at?: string
          uploaded_by?: string | null
          version: number
          width: number
        }
        Update: {
          alt_text_en?: string | null
          alt_text_hi?: string | null
          bytes?: number
          caption_en?: string | null
          caption_hi?: string | null
          cloudinary_asset_id?: string
          cloudinary_public_id?: string
          created_at?: string
          credit?: string | null
          delivery_type?: string
          duration?: number | null
          folder?: string
          format?: string
          height?: number
          id?: string
          resource_type?: string
          secure_url?: string
          status?: Database["public"]["Enums"]["media_status"]
          updated_at?: string
          uploaded_by?: string | null
          version?: number
          width?: number
        }
        Relationships: [
          {
            foreignKeyName: "media_assets_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      media_upload_requests: {
        Row: {
          completed_at: string | null
          created_at: string
          expected_public_id: string
          expires_at: string
          folder: string
          id: string
          media_asset_id: string | null
          requested_by: string
          resource_type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          expected_public_id: string
          expires_at: string
          folder: string
          id?: string
          media_asset_id?: string | null
          requested_by: string
          resource_type: string
          updated_at?: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          expected_public_id?: string
          expires_at?: string
          folder?: string
          id?: string
          media_asset_id?: string | null
          requested_by?: string
          resource_type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "media_upload_requests_media_asset_id_fkey"
            columns: ["media_asset_id"]
            isOneToOne: true
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "media_upload_requests_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_media_id: string | null
          created_at: string
          email: string | null
          full_name: string
          id: string
          is_active: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_media_id?: string | null
          created_at?: string
          email?: string | null
          full_name?: string
          id: string
          is_active?: boolean
          updated_at?: string
        }
        Update: {
          avatar_media_id?: string | null
          created_at?: string
          email?: string | null
          full_name?: string
          id?: string
          is_active?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_avatar_fk"
            columns: ["avatar_media_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      public_request_buckets: {
        Row: {
          created_at: string
          operation: string
          request_count: number
          slot: number
          updated_at: string
          window_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          operation: string
          request_count?: number
          slot: number
          updated_at?: string
          window_at: string
        }
        Update: {
          created_at?: string
          operation?: string
          request_count?: number
          slot?: number
          updated_at?: string
          window_at?: string
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          created_at: string
          favicon_media_id: string | null
          id: string
          logo_media_id: string | null
          setting_key: string
          setting_value: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          favicon_media_id?: string | null
          id?: string
          logo_media_id?: string | null
          setting_key: string
          setting_value?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          created_at?: string
          favicon_media_id?: string | null
          id?: string
          logo_media_id?: string | null
          setting_key?: string
          setting_value?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "site_settings_favicon_media_id_fkey"
            columns: ["favicon_media_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "site_settings_logo_media_id_fkey"
            columns: ["logo_media_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_bootstrap: {
        Row: {
          claim_id: string | null
          claimed_at: string | null
          completed_user_id: string | null
          created_at: string
          id: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          claim_id?: string | null
          claimed_at?: string | null
          completed_user_id?: string | null
          created_at?: string
          id?: boolean
          updated_at?: string
        }
        Update: {
          claim_id?: string | null
          claimed_at?: string | null
          completed_user_id?: string | null
          created_at?: string
          id?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      tags: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          name_en: string
          name_hi: string
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          name_en: string
          name_hi: string
          slug: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          name_en?: string
          name_hi?: string
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      allow_public_request: {
        Args: { _operation: string; _slot: number }
        Returns: boolean
      }
      begin_media_deletion: { Args: { _id: string }; Returns: undefined }
      can_edit_article: { Args: { _article_id: string }; Returns: boolean }
      claim_staff_bootstrap: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      complete_staff_bootstrap: {
        Args: { _claim: string; _email: string; _user: string }
        Returns: undefined
      }
      create_article_translation: { Args: { _source: string }; Returns: string }
      editorial_activity: {
        Args: { _from: string; _to: string }
        Returns: Json
      }
      editorial_analytics: {
        Args: { _from: string; _to: string }
        Returns: Json
      }
      editorial_total_views: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      finalize_news_upload: {
        Args: { _actor: string; _asset: Json; _request: string }
        Returns: string
      }
      increment_article_view: {
        Args: { _article_id: string }
        Returns: undefined
      }
      manage_staff_access: {
        Args: {
          _active: boolean
          _actor: string
          _role: Database["public"]["Enums"]["app_role"]
          _target: string
        }
        Returns: undefined
      }
      publish_due_articles: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      record_public_activity: {
        Args: { _activity: string; _slot: number }
        Returns: boolean
      }
      record_public_view: {
        Args: { _article: string; _slot: number }
        Returns: undefined
      }
      save_editorial_article: {
        Args: { _article: Json; _media: string[]; _tags: string[] }
        Returns: string
      }
      submit_public_contact: {
        Args: {
          _email: string
          _message: string
          _name: string
          _slot: number
          _subject: string
        }
        Returns: undefined
      }
      validate_editorial_nodes: {
        Args: { _depth?: number; _nodes: Json }
        Returns: string[]
      }
    }
    Enums: {
      app_role: "journalist" | "editor" | "admin" | "super_admin"
      article_status:
        | "draft"
        | "in_review"
        | "scheduled"
        | "published"
        | "archived"
      media_status: "ready" | "deleting" | "deleted"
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
      app_role: ["journalist", "editor", "admin", "super_admin"],
      article_status: [
        "draft",
        "in_review",
        "scheduled",
        "published",
        "archived",
      ],
      media_status: ["ready", "deleting", "deleted"],
    },
  },
} as const
