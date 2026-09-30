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
      branches: {
        Row: {
          address_ar: string | null
          address_en: string | null
          brand_color: string | null
          cover_url: string | null
          created_at: string
          id: string
          is_active: boolean
          lat: number | null
          lng: number | null
          logo_url: string | null
          name_ar: string
          name_en: string
          phone: string | null
          slug: string
          working_hours: Json
        }
        Insert: {
          address_ar?: string | null
          address_en?: string | null
          brand_color?: string | null
          cover_url?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          lat?: number | null
          lng?: number | null
          logo_url?: string | null
          name_ar: string
          name_en: string
          phone?: string | null
          slug: string
          working_hours?: Json
        }
        Update: {
          address_ar?: string | null
          address_en?: string | null
          brand_color?: string | null
          cover_url?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          lat?: number | null
          lng?: number | null
          logo_url?: string | null
          name_ar?: string
          name_en?: string
          phone?: string | null
          slug?: string
          working_hours?: Json
        }
        Relationships: []
      }
      categories: {
        Row: {
          branch_id: string
          created_at: string
          id: string
          image_url: string | null
          name_ar: string
          name_en: string
          sort_order: number
        }
        Insert: {
          branch_id: string
          created_at?: string
          id?: string
          image_url?: string | null
          name_ar: string
          name_en: string
          sort_order?: number
        }
        Update: {
          branch_id?: string
          created_at?: string
          id?: string
          image_url?: string | null
          name_ar?: string
          name_en?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "categories_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
        ]
      }
      item_variants: {
        Row: {
          id: string
          is_default: boolean
          item_id: string
          name_ar: string
          name_en: string
          price_delta: number
          sort_order: number
        }
        Insert: {
          id?: string
          is_default?: boolean
          item_id: string
          name_ar: string
          name_en: string
          price_delta?: number
          sort_order?: number
        }
        Update: {
          id?: string
          is_default?: boolean
          item_id?: string
          name_ar?: string
          name_en?: string
          price_delta?: number
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "item_variants_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["id"]
          },
        ]
      }
      items: {
        Row: {
          base_price: number
          calories: number | null
          category_id: string
          created_at: string
          description_ar: string | null
          description_en: string | null
          id: string
          image_url: string | null
          is_available: boolean
          name_ar: string
          name_en: string
          sort_order: number
          tags: string[]
        }
        Insert: {
          base_price?: number
          calories?: number | null
          category_id: string
          created_at?: string
          description_ar?: string | null
          description_en?: string | null
          id?: string
          image_url?: string | null
          is_available?: boolean
          name_ar: string
          name_en: string
          sort_order?: number
          tags?: string[]
        }
        Update: {
          base_price?: number
          calories?: number | null
          category_id?: string
          created_at?: string
          description_ar?: string | null
          description_en?: string | null
          id?: string
          image_url?: string | null
          is_available?: boolean
          name_ar?: string
          name_en?: string
          sort_order?: number
          tags?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "items_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      option_groups: {
        Row: {
          id: string
          is_required: boolean
          item_id: string
          max_select: number
          min_select: number
          name_ar: string
          name_en: string
          sort_order: number
        }
        Insert: {
          id?: string
          is_required?: boolean
          item_id: string
          max_select?: number
          min_select?: number
          name_ar: string
          name_en: string
          sort_order?: number
        }
        Update: {
          id?: string
          is_required?: boolean
          item_id?: string
          max_select?: number
          min_select?: number
          name_ar?: string
          name_en?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "option_groups_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["id"]
          },
        ]
      }
      options: {
        Row: {
          group_id: string
          id: string
          name_ar: string
          name_en: string
          price_delta: number
          sort_order: number
        }
        Insert: {
          group_id: string
          id?: string
          name_ar: string
          name_en: string
          price_delta?: number
          sort_order?: number
        }
        Update: {
          group_id?: string
          id?: string
          name_ar?: string
          name_en?: string
          price_delta?: number
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "options_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "option_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          id: string
          item_id: string | null
          name_ar: string
          name_en: string
          notes: string | null
          options_ar: string[]
          options_en: string[]
          order_id: string
          quantity: number
          unit_price: number
          variant_ar: string | null
          variant_en: string | null
        }
        Insert: {
          id?: string
          item_id?: string | null
          name_ar: string
          name_en: string
          notes?: string | null
          options_ar?: string[]
          options_en?: string[]
          order_id: string
          quantity: number
          unit_price: number
          variant_ar?: string | null
          variant_en?: string | null
        }
        Update: {
          id?: string
          item_id?: string | null
          name_ar?: string
          name_en?: string
          notes?: string | null
          options_ar?: string[]
          options_en?: string[]
          order_id?: string
          quantity?: number
          unit_price?: number
          variant_ar?: string | null
          variant_en?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "order_items_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          access_token: string
          address: string | null
          area: string | null
          branch_id: string
          created_at: string
          customer_name: string
          delivery_fee: number
          discount: number
          id: string
          idempotency_key: string | null
          notes: string | null
          order_number: number
          order_type: string
          payment_method: string
          payment_status: string
          phone: string
          promo_code: string | null
          status: string
          subtotal: number
          total: number
          user_id: string | null
        }
        Insert: {
          access_token?: string
          address?: string | null
          area?: string | null
          branch_id: string
          created_at?: string
          customer_name: string
          delivery_fee?: number
          discount?: number
          id?: string
          idempotency_key?: string | null
          notes?: string | null
          order_number?: number
          order_type: string
          payment_method?: string
          payment_status?: string
          phone: string
          promo_code?: string | null
          status?: string
          subtotal: number
          total: number
          user_id?: string | null
        }
        Update: {
          access_token?: string
          address?: string | null
          area?: string | null
          branch_id?: string
          created_at?: string
          customer_name?: string
          delivery_fee?: number
          discount?: number
          id?: string
          idempotency_key?: string | null
          notes?: string | null
          order_number?: number
          order_type?: string
          payment_method?: string
          payment_status?: string
          phone?: string
          promo_code?: string | null
          status?: string
          subtotal?: number
          total?: number
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "orders_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          user_id: string
          role: string
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          role: string
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          role?: string
          created_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          id: string
          user_id: string
          full_name: string | null
          phone: string | null
          addresses: Json
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          full_name?: string | null
          phone?: string | null
          addresses?: Json
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          full_name?: string | null
          phone?: string | null
          addresses?: Json
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      coupons: {
        Row: {
          id: string
          code: string
          discount_type: string
          discount_value: number
          min_order_amount: number
          max_discount: number | null
          starts_at: string
          expires_at: string | null
          usage_limit: number | null
          used_count: number
          is_active: boolean
          created_at: string
        }
        Insert: {
          id?: string
          code: string
          discount_type: string
          discount_value: number
          min_order_amount?: number
          max_discount?: number | null
          starts_at?: string
          expires_at?: string | null
          usage_limit?: number | null
          used_count?: number
          is_active?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          code?: string
          discount_type?: string
          discount_value?: number
          min_order_amount?: number
          max_discount?: number | null
          starts_at?: string
          expires_at?: string | null
          usage_limit?: number | null
          used_count?: number
          is_active?: boolean
          created_at?: string
        }
        Relationships: []
      }
      delivery_zones: {
        Row: {
          id: string
          branch_id: string
          name_ar: string
          name_en: string
          delivery_fee: number
          is_active: boolean
          sort_order: number
          created_at: string
        }
        Insert: {
          id?: string
          branch_id: string
          name_ar: string
          name_en: string
          delivery_fee?: number
          is_active?: boolean
          sort_order?: number
          created_at?: string
        }
        Update: {
          id?: string
          branch_id?: string
          name_ar?: string
          name_en?: string
          delivery_fee?: number
          is_active?: boolean
          sort_order?: number
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "delivery_zones_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          id: string
          order_id: string
          method: string
          status: string
          amount: number
          currency: string
          sender_wallet: string | null
          reference: string | null
          proof_url: string | null
          verified_by: string | null
          verified_at: string | null
          notes: string | null
          raw_payload: Json
          created_at: string
        }
        Insert: {
          id?: string
          order_id: string
          method: string
          status?: string
          amount: number
          currency?: string
          sender_wallet?: string | null
          reference?: string | null
          proof_url?: string | null
          verified_by?: string | null
          verified_at?: string | null
          notes?: string | null
          raw_payload?: Json
          created_at?: string
        }
        Update: {
          id?: string
          order_id?: string
          method?: string
          status?: string
          amount?: number
          currency?: string
          sender_wallet?: string | null
          reference?: string | null
          proof_url?: string | null
          verified_by?: string | null
          verified_at?: string | null
          notes?: string | null
          raw_payload?: Json
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      app_settings: {
        Row: {
          key: string
          value: Json
          description: string | null
          updated_at: string
        }
        Insert: {
          key: string
          value: Json
          description?: string | null
          updated_at?: string
        }
        Update: {
          key?: string
          value?: Json
          description?: string | null
          updated_at?: string
        }
        Relationships: []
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
