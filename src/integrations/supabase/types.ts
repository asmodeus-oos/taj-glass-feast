export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5";
  };
  public: {
    Tables: {
      app_settings: {
        Row: {
          description: string | null;
          key: string;
          updated_at: string;
          value: Json;
        };
        Insert: {
          description?: string | null;
          key: string;
          updated_at?: string;
          value: Json;
        };
        Update: {
          description?: string | null;
          key?: string;
          updated_at?: string;
          value?: Json;
        };
        Relationships: [];
      };
      audit_logs: {
        Row: {
          action: string;
          after_state: Json | null;
          before_state: Json | null;
          created_at: string;
          entity_id: string | null;
          entity_type: string;
          id: string;
          ip_address: string | null;
          user_agent: string | null;
          user_email: string | null;
          user_id: string | null;
        };
        Insert: {
          action: string;
          after_state?: Json | null;
          before_state?: Json | null;
          created_at?: string;
          entity_id?: string | null;
          entity_type: string;
          id?: string;
          ip_address?: string | null;
          user_agent?: string | null;
          user_email?: string | null;
          user_id?: string | null;
        };
        Update: {
          action?: string;
          after_state?: Json | null;
          before_state?: Json | null;
          created_at?: string;
          entity_id?: string | null;
          entity_type?: string;
          id?: string;
          ip_address?: string | null;
          user_agent?: string | null;
          user_email?: string | null;
          user_id?: string | null;
        };
        Relationships: [];
      };
      branches: {
        Row: {
          address_ar: string | null;
          address_en: string | null;
          brand_color: string | null;
          cover_url: string | null;
          created_at: string;
          id: string;
          is_active: boolean;
          lat: number | null;
          lng: number | null;
          logo_url: string | null;
          name_ar: string;
          name_en: string;
          phone: string | null;
          slug: string;
          updated_at: string | null;
          working_hours: Json;
        };
        Insert: {
          address_ar?: string | null;
          address_en?: string | null;
          brand_color?: string | null;
          cover_url?: string | null;
          created_at?: string;
          id?: string;
          is_active?: boolean;
          lat?: number | null;
          lng?: number | null;
          logo_url?: string | null;
          name_ar: string;
          name_en: string;
          phone?: string | null;
          slug: string;
          updated_at?: string | null;
          working_hours?: Json;
        };
        Update: {
          address_ar?: string | null;
          address_en?: string | null;
          brand_color?: string | null;
          cover_url?: string | null;
          created_at?: string;
          id?: string;
          is_active?: boolean;
          lat?: number | null;
          lng?: number | null;
          logo_url?: string | null;
          name_ar?: string;
          name_en?: string;
          phone?: string | null;
          slug?: string;
          updated_at?: string | null;
          working_hours?: Json;
        };
        Relationships: [];
      };
      categories: {
        Row: {
          branch_id: string;
          created_at: string;
          description_ar: string | null;
          description_en: string | null;
          id: string;
          image_url: string | null;
          is_active: boolean | null;
          name_ar: string;
          name_en: string;
          slug: string | null;
          sort_order: number;
          updated_at: string | null;
        };
        Insert: {
          branch_id: string;
          created_at?: string;
          description_ar?: string | null;
          description_en?: string | null;
          id?: string;
          image_url?: string | null;
          is_active?: boolean | null;
          name_ar: string;
          name_en: string;
          slug?: string | null;
          sort_order?: number;
          updated_at?: string | null;
        };
        Update: {
          branch_id?: string;
          created_at?: string;
          description_ar?: string | null;
          description_en?: string | null;
          id?: string;
          image_url?: string | null;
          is_active?: boolean | null;
          name_ar?: string;
          name_en?: string;
          slug?: string | null;
          sort_order?: number;
          updated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "categories_branch_id_fkey";
            columns: ["branch_id"];
            isOneToOne: false;
            referencedRelation: "branches";
            referencedColumns: ["id"];
          },
        ];
      };
      coupons: {
        Row: {
          code: string;
          created_at: string;
          discount_type: string;
          discount_value: number;
          expires_at: string | null;
          id: string;
          is_active: boolean;
          max_discount: number | null;
          min_order_amount: number;
          starts_at: string;
          usage_limit: number | null;
          used_count: number;
        };
        Insert: {
          code: string;
          created_at?: string;
          discount_type: string;
          discount_value: number;
          expires_at?: string | null;
          id?: string;
          is_active?: boolean;
          max_discount?: number | null;
          min_order_amount?: number;
          starts_at?: string;
          usage_limit?: number | null;
          used_count?: number;
        };
        Update: {
          code?: string;
          created_at?: string;
          discount_type?: string;
          discount_value?: number;
          expires_at?: string | null;
          id?: string;
          is_active?: boolean;
          max_discount?: number | null;
          min_order_amount?: number;
          starts_at?: string;
          usage_limit?: number | null;
          used_count?: number;
        };
        Relationships: [];
      };
      delivery_zones: {
        Row: {
          branch_id: string | null;
          created_at: string;
          delivery_fee: number;
          id: string;
          is_active: boolean;
          name_ar: string;
          name_en: string;
          sort_order: number;
        };
        Insert: {
          branch_id?: string | null;
          created_at?: string;
          delivery_fee?: number;
          id?: string;
          is_active?: boolean;
          name_ar: string;
          name_en: string;
          sort_order?: number;
        };
        Update: {
          branch_id?: string | null;
          created_at?: string;
          delivery_fee?: number;
          id?: string;
          is_active?: boolean;
          name_ar?: string;
          name_en?: string;
          sort_order?: number;
        };
        Relationships: [
          {
            foreignKeyName: "delivery_zones_branch_id_fkey";
            columns: ["branch_id"];
            isOneToOne: false;
            referencedRelation: "branches";
            referencedColumns: ["id"];
          },
        ];
      };
      item_variants: {
        Row: {
          created_at: string | null;
          id: string;
          is_default: boolean;
          item_id: string;
          name_ar: string;
          name_en: string;
          price_delta: number;
          sort_order: number;
        };
        Insert: {
          created_at?: string | null;
          id?: string;
          is_default?: boolean;
          item_id: string;
          name_ar: string;
          name_en: string;
          price_delta?: number;
          sort_order?: number;
        };
        Update: {
          created_at?: string | null;
          id?: string;
          is_default?: boolean;
          item_id?: string;
          name_ar?: string;
          name_en?: string;
          price_delta?: number;
          sort_order?: number;
        };
        Relationships: [
          {
            foreignKeyName: "item_variants_item_id_fkey";
            columns: ["item_id"];
            isOneToOne: false;
            referencedRelation: "items";
            referencedColumns: ["id"];
          },
        ];
      };
      items: {
        Row: {
          base_price: number;
          calories: number | null;
          category_id: string;
          created_at: string;
          description_ar: string | null;
          description_en: string | null;
          id: string;
          image_url: string | null;
          is_available: boolean;
          name_ar: string;
          name_en: string;
          prep_time_minutes: number | null;
          sort_order: number;
          tags: string[];
          updated_at: string | null;
        };
        Insert: {
          base_price?: number;
          calories?: number | null;
          category_id: string;
          created_at?: string;
          description_ar?: string | null;
          description_en?: string | null;
          id?: string;
          image_url?: string | null;
          is_available?: boolean;
          name_ar: string;
          name_en: string;
          prep_time_minutes?: number | null;
          sort_order?: number;
          tags?: string[];
          updated_at?: string | null;
        };
        Update: {
          base_price?: number;
          calories?: number | null;
          category_id?: string;
          created_at?: string;
          description_ar?: string | null;
          description_en?: string | null;
          id?: string;
          image_url?: string | null;
          is_available?: boolean;
          name_ar?: string;
          name_en?: string;
          prep_time_minutes?: number | null;
          sort_order?: number;
          tags?: string[];
          updated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "items_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
        ];
      };
      option_groups: {
        Row: {
          created_at: string | null;
          id: string;
          is_required: boolean;
          item_id: string;
          max_select: number;
          min_select: number;
          name_ar: string;
          name_en: string;
          sort_order: number;
        };
        Insert: {
          created_at?: string | null;
          id?: string;
          is_required?: boolean;
          item_id: string;
          max_select?: number;
          min_select?: number;
          name_ar: string;
          name_en: string;
          sort_order?: number;
        };
        Update: {
          created_at?: string | null;
          id?: string;
          is_required?: boolean;
          item_id?: string;
          max_select?: number;
          min_select?: number;
          name_ar?: string;
          name_en?: string;
          sort_order?: number;
        };
        Relationships: [
          {
            foreignKeyName: "option_groups_item_id_fkey";
            columns: ["item_id"];
            isOneToOne: false;
            referencedRelation: "items";
            referencedColumns: ["id"];
          },
        ];
      };
      options: {
        Row: {
          created_at: string | null;
          group_id: string;
          id: string;
          is_default: boolean | null;
          name_ar: string;
          name_en: string;
          price_delta: number;
          sort_order: number;
        };
        Insert: {
          created_at?: string | null;
          group_id: string;
          id?: string;
          is_default?: boolean | null;
          name_ar: string;
          name_en: string;
          price_delta?: number;
          sort_order?: number;
        };
        Update: {
          created_at?: string | null;
          group_id?: string;
          id?: string;
          is_default?: boolean | null;
          name_ar?: string;
          name_en?: string;
          price_delta?: number;
          sort_order?: number;
        };
        Relationships: [
          {
            foreignKeyName: "options_group_id_fkey";
            columns: ["group_id"];
            isOneToOne: false;
            referencedRelation: "option_groups";
            referencedColumns: ["id"];
          },
        ];
      };
      order_items: {
        Row: {
          created_at: string | null;
          id: string;
          item_id: string | null;
          name_ar: string;
          name_en: string;
          notes: string | null;
          options_ar: string[];
          options_en: string[];
          order_id: string;
          quantity: number;
          unit_price: number;
          variant_ar: string | null;
          variant_en: string | null;
        };
        Insert: {
          created_at?: string | null;
          id?: string;
          item_id?: string | null;
          name_ar: string;
          name_en: string;
          notes?: string | null;
          options_ar?: string[];
          options_en?: string[];
          order_id: string;
          quantity: number;
          unit_price: number;
          variant_ar?: string | null;
          variant_en?: string | null;
        };
        Update: {
          created_at?: string | null;
          id?: string;
          item_id?: string | null;
          name_ar?: string;
          name_en?: string;
          notes?: string | null;
          options_ar?: string[];
          options_en?: string[];
          order_id?: string;
          quantity?: number;
          unit_price?: number;
          variant_ar?: string | null;
          variant_en?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "order_items_item_id_fkey";
            columns: ["item_id"];
            isOneToOne: false;
            referencedRelation: "items";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "order_items_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
        ];
      };
      orders: {
        Row: {
          access_token: string | null;
          address: string | null;
          area: string | null;
          branch_id: string;
          created_at: string;
          customer_name: string;
          delivery_fee: number;
          discount: number;
          id: string;
          idempotency_key: string | null;
          notes: string | null;
          order_number: string;
          order_type: string;
          payment_method: string;
          payment_reference: string | null;
          payment_status: string;
          phone: string;
          promo_code: string | null;
          receipt_url: string | null;
          scheduled_time: string | null;
          sender_wallet: string | null;
          status: string;
          subtotal: number;
          total: number;
          updated_at: string | null;
          user_id: string | null;
        };
        Insert: {
          access_token?: string | null;
          address?: string | null;
          area?: string | null;
          branch_id: string;
          created_at?: string;
          customer_name: string;
          delivery_fee?: number;
          discount?: number;
          id?: string;
          idempotency_key?: string | null;
          notes?: string | null;
          order_number?: string;
          order_type: string;
          payment_method?: string;
          payment_reference?: string | null;
          payment_status?: string;
          phone: string;
          promo_code?: string | null;
          receipt_url?: string | null;
          scheduled_time?: string | null;
          sender_wallet?: string | null;
          status?: string;
          subtotal: number;
          total: number;
          updated_at?: string | null;
          user_id?: string | null;
        };
        Update: {
          access_token?: string | null;
          address?: string | null;
          area?: string | null;
          branch_id?: string;
          created_at?: string;
          customer_name?: string;
          delivery_fee?: number;
          discount?: number;
          id?: string;
          idempotency_key?: string | null;
          notes?: string | null;
          order_number?: string;
          order_type?: string;
          payment_method?: string;
          payment_reference?: string | null;
          payment_status?: string;
          phone?: string;
          promo_code?: string | null;
          receipt_url?: string | null;
          scheduled_time?: string | null;
          sender_wallet?: string | null;
          status?: string;
          subtotal?: number;
          total?: number;
          updated_at?: string | null;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "orders_branch_id_fkey";
            columns: ["branch_id"];
            isOneToOne: false;
            referencedRelation: "branches";
            referencedColumns: ["id"];
          },
        ];
      };
      payments: {
        Row: {
          amount: number;
          created_at: string;
          currency: string;
          id: string;
          method: string;
          notes: string | null;
          order_id: string;
          proof_url: string | null;
          raw_payload: Json | null;
          reference: string | null;
          sender_wallet: string | null;
          status: string;
          verified_at: string | null;
          verified_by: string | null;
        };
        Insert: {
          amount?: number;
          created_at?: string;
          currency?: string;
          id?: string;
          method: string;
          notes?: string | null;
          order_id: string;
          proof_url?: string | null;
          raw_payload?: Json | null;
          reference?: string | null;
          sender_wallet?: string | null;
          status?: string;
          verified_at?: string | null;
          verified_by?: string | null;
        };
        Update: {
          amount?: number;
          created_at?: string;
          currency?: string;
          id?: string;
          method?: string;
          notes?: string | null;
          order_id?: string;
          proof_url?: string | null;
          raw_payload?: Json | null;
          reference?: string | null;
          sender_wallet?: string | null;
          status?: string;
          verified_at?: string | null;
          verified_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "payments_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
        ];
      };
      product_branch_availability: {
        Row: {
          branch_id: string;
          is_available: boolean;
          product_id: string;
        };
        Insert: {
          branch_id: string;
          is_available?: boolean;
          product_id: string;
        };
        Update: {
          branch_id?: string;
          is_available?: boolean;
          product_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "product_branch_availability_branch_id_fkey";
            columns: ["branch_id"];
            isOneToOne: false;
            referencedRelation: "branches";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "product_branch_availability_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      product_images: {
        Row: {
          alt_ar: string | null;
          alt_en: string | null;
          created_at: string;
          id: string;
          is_primary: boolean;
          product_id: string;
          sort_order: number;
          url: string;
        };
        Insert: {
          alt_ar?: string | null;
          alt_en?: string | null;
          created_at?: string;
          id?: string;
          is_primary?: boolean;
          product_id: string;
          sort_order?: number;
          url: string;
        };
        Update: {
          alt_ar?: string | null;
          alt_en?: string | null;
          created_at?: string;
          id?: string;
          is_primary?: boolean;
          product_id?: string;
          sort_order?: number;
          url?: string;
        };
        Relationships: [
          {
            foreignKeyName: "product_images_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      product_reviews: {
        Row: {
          comment: string | null;
          created_at: string;
          customer_name: string;
          id: string;
          order_id: string;
          product_id: string;
          rating: number;
          user_id: string | null;
        };
        Insert: {
          comment?: string | null;
          created_at?: string;
          customer_name: string;
          id?: string;
          order_id: string;
          product_id: string;
          rating: number;
          user_id?: string | null;
        };
        Update: {
          comment?: string | null;
          created_at?: string;
          customer_name?: string;
          id?: string;
          order_id?: string;
          product_id?: string;
          rating?: number;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "product_reviews_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "product_reviews_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      products: {
        Row: {
          allergens: string[];
          badges: string[];
          base_price: number;
          carbs_g: number | null;
          category_id: string | null;
          compare_at_price: number | null;
          cost_price: number | null;
          created_at: string;
          created_by: string | null;
          deleted_at: string | null;
          description_ar: string | null;
          description_en: string | null;
          dietary_tags: string[];
          fat_g: number | null;
          id: string;
          initial_rating: number | null;
          initial_rating_count: number;
          is_available: boolean;
          is_published: boolean;
          kcal: number | null;
          name_ar: string;
          name_en: string;
          prep_time_min: number;
          protein_g: number | null;
          serving_size: string | null;
          sku: string | null;
          slug: string;
          sort_order: number;
          spice_level: number;
          updated_at: string;
          updated_by: string | null;
        };
        Insert: {
          allergens?: string[];
          badges?: string[];
          base_price: number;
          carbs_g?: number | null;
          category_id?: string | null;
          compare_at_price?: number | null;
          cost_price?: number | null;
          created_at?: string;
          created_by?: string | null;
          deleted_at?: string | null;
          description_ar?: string | null;
          description_en?: string | null;
          dietary_tags?: string[];
          fat_g?: number | null;
          id?: string;
          initial_rating?: number | null;
          initial_rating_count?: number;
          is_available?: boolean;
          is_published?: boolean;
          kcal?: number | null;
          name_ar: string;
          name_en: string;
          prep_time_min?: number;
          protein_g?: number | null;
          serving_size?: string | null;
          sku?: string | null;
          slug: string;
          sort_order?: number;
          spice_level?: number;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          allergens?: string[];
          badges?: string[];
          base_price?: number;
          carbs_g?: number | null;
          category_id?: string | null;
          compare_at_price?: number | null;
          cost_price?: number | null;
          created_at?: string;
          created_by?: string | null;
          deleted_at?: string | null;
          description_ar?: string | null;
          description_en?: string | null;
          dietary_tags?: string[];
          fat_g?: number | null;
          id?: string;
          initial_rating?: number | null;
          initial_rating_count?: number;
          is_available?: boolean;
          is_published?: boolean;
          kcal?: number | null;
          name_ar?: string;
          name_en?: string;
          prep_time_min?: number;
          protein_g?: number | null;
          serving_size?: string | null;
          sku?: string | null;
          slug?: string;
          sort_order?: number;
          spice_level?: number;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          addresses: Json;
          created_at: string;
          full_name: string | null;
          id: string;
          phone: string | null;
          updated_at: string;
          user_id: string | null;
        };
        Insert: {
          addresses?: Json;
          created_at?: string;
          full_name?: string | null;
          id?: string;
          phone?: string | null;
          updated_at?: string;
          user_id?: string | null;
        };
        Update: {
          addresses?: Json;
          created_at?: string;
          full_name?: string | null;
          id?: string;
          phone?: string | null;
          updated_at?: string;
          user_id?: string | null;
        };
        Relationships: [];
      };
      rate_limits: {
        Row: {
          count: number;
          key: string;
          window_start: string;
        };
        Insert: {
          count?: number;
          key: string;
          window_start?: string;
        };
        Update: {
          count?: number;
          key?: string;
          window_start?: string;
        };
        Relationships: [];
      };
      staff_invites: {
        Row: {
          created_at: string;
          email: string;
          expires_at: string;
          id: string;
          invited_by: string | null;
          role: string;
          token: string;
          used_at: string | null;
        };
        Insert: {
          created_at?: string;
          email: string;
          expires_at?: string;
          id?: string;
          invited_by?: string | null;
          role: string;
          token?: string;
          used_at?: string | null;
        };
        Update: {
          created_at?: string;
          email?: string;
          expires_at?: string;
          id?: string;
          invited_by?: string | null;
          role?: string;
          token?: string;
          used_at?: string | null;
        };
        Relationships: [];
      };
      user_roles: {
        Row: {
          created_at: string;
          id: string;
          role: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          role: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          role?: string;
          user_id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      check_rate_limit: {
        Args: { p_key: string; p_max: number; p_window_seconds: number };
        Returns: boolean;
      };
      get_user_role: { Args: { _user_id: string }; Returns: string };
      has_any_role: {
        Args: { _roles: string[]; _user_id: string };
        Returns: boolean;
      };
      has_role: { Args: { _role: string; _user_id: string }; Returns: boolean };
      increment_coupon_usage: {
        Args: { coupon_code: string };
        Returns: undefined;
      };
      is_admin: { Args: never; Returns: boolean };
      is_admin_or_owner: { Args: never; Returns: boolean };
      is_manager_or_higher: { Args: never; Returns: boolean };
      is_owner: { Args: never; Returns: boolean };
      is_staff_or_admin: { Args: never; Returns: boolean };
      is_staff_user: { Args: never; Returns: boolean };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
