export type Database = {
  public: {
    Tables: {
      organizations: {
        Row: {
          id: string;
          name: string;
          slug: string;
          created_at: string;
          updated_at: string;
        };
        Insert: { id?: string; name: string; slug: string; created_at?: string; updated_at?: string };
        Update: { id?: string; name?: string; slug?: string; created_at?: string; updated_at?: string };
      };
      regions: {
        Row: { id: string; org_id: string; name: string; code: string; created_at: string };
        Insert: { id?: string; org_id: string; name: string; code: string; created_at?: string };
        Update: { id?: string; org_id?: string; name?: string; code?: string; created_at?: string };
      };
      societies: {
        Row: { id: string; org_id: string; region_id: string | null; name: string; address: string | null; pincode: string | null; secretary_contact: string | null; created_at: string };
        Insert: { id?: string; org_id: string; region_id?: string | null; name: string; address?: string | null; pincode?: string | null; secretary_contact?: string | null; created_at?: string };
        Update: { id?: string; org_id?: string; region_id?: string | null; name?: string; address?: string | null; pincode?: string | null; secretary_contact?: string | null; created_at?: string };
      };
      buildings: {
        Row: { id: string; society_id: string; name: string; wing: string | null; created_at: string };
        Insert: { id?: string; society_id: string; name: string; wing?: string | null; created_at?: string };
        Update: { id?: string; society_id?: string; name?: string; wing?: string | null; created_at?: string };
      };
      flats: {
        Row: { id: string; building_id: string; flat_number: string; created_at: string };
        Insert: { id?: string; building_id: string; flat_number: string; created_at?: string };
        Update: { id?: string; building_id?: string; flat_number?: string; created_at?: string };
      };
      families: {
        Row: { id: string; org_id: string; society_id: string; building_id: string | null; flat_id: string | null; name: string; dedupe_key: string; created_at: string; updated_at: string };
        Insert: { id?: string; org_id: string; society_id: string; building_id?: string | null; flat_id?: string | null; name: string; dedupe_key: string; created_at?: string; updated_at?: string };
        Update: { id?: string; org_id?: string; society_id?: string; building_id?: string | null; flat_id?: string | null; name?: string; dedupe_key?: string; created_at?: string; updated_at?: string };
      };
      contacts: {
        Row: { id: string; org_id: string; family_id: string | null; phone_e164: string; name: string | null; is_primary: boolean; created_at: string };
        Insert: { id?: string; org_id: string; family_id?: string | null; phone_e164: string; name?: string | null; is_primary?: boolean; created_at?: string };
        Update: { id?: string; org_id?: string; family_id?: string | null; phone_e164?: string; name?: string | null; is_primary?: boolean; created_at?: string };
      };
      consents: {
        Row: { id: string; org_id: string; contact_id: string; channel: string; granted: boolean; source: string; created_at: string };
        Insert: { id?: string; org_id: string; contact_id: string; channel: string; granted: boolean; source: string; created_at?: string };
        Update: { id?: string; org_id?: string; contact_id?: string; channel?: string; granted?: boolean; source?: string; created_at?: string };
      };
      preferences: {
        Row: { id: string; contact_id: string; language: string; frequency: string; updated_at: string };
        Insert: { id?: string; contact_id: string; language: string; frequency: string; updated_at?: string };
        Update: { id?: string; contact_id?: string; language?: string; frequency?: string; updated_at?: string };
      };
      grain_categories: {
        Row: { id: string; org_id: string; name: string; description: string | null; created_at: string };
        Insert: { id?: string; org_id: string; name: string; description?: string | null; created_at?: string };
        Update: { id?: string; org_id?: string; name?: string; description?: string | null; created_at?: string };
      };
      varieties: {
        Row: { id: string; org_id: string; category_id: string; name: string; grade: string | null; origin: string | null; created_at: string };
        Insert: { id?: string; org_id: string; category_id: string; name: string; grade?: string | null; origin?: string | null; created_at?: string };
        Update: { id?: string; org_id?: string; category_id?: string; name?: string; grade?: string | null; origin?: string | null; created_at?: string };
      };
      packs: {
        Row: { id: string; org_id: string; variety_id: string; weight_grams: number; unit: string; is_active: boolean; created_at: string };
        Insert: { id?: string; org_id: string; variety_id: string; weight_grams: number; unit: string; is_active?: boolean; created_at?: string };
        Update: { id?: string; org_id?: string; variety_id?: string; weight_grams?: number; unit?: string; is_active?: boolean; created_at?: string };
      };
      suppliers: {
        Row: { id: string; org_id: string; name: string; contact: string | null; terms: string | null; created_at: string };
        Insert: { id?: string; org_id: string; name: string; contact?: string | null; terms?: string | null; created_at?: string };
        Update: { id?: string; org_id?: string; name?: string; contact?: string | null; terms?: string | null; created_at?: string };
      };
      procurement_rates: {
        Row: { id: string; org_id: string; variety_id: string; base_rate_paise_per_kg: number; effective_from: string; effective_to: string | null; approved_by: string | null; created_at: string };
        Insert: { id?: string; org_id: string; variety_id: string; base_rate_paise_per_kg: number; effective_from: string; effective_to?: string | null; approved_by?: string | null; created_at?: string };
        Update: { id?: string; org_id?: string; variety_id?: string; base_rate_paise_per_kg?: number; effective_from?: string; effective_to?: string | null; approved_by?: string | null; created_at?: string };
      };
      quotes: {
        Row: { id: string; org_id: string; family_id: string; status: string; total_paise: number; valid_until: string; created_at: string; updated_at: string };
        Insert: { id?: string; org_id: string; family_id: string; status?: string; total_paise?: number; valid_until?: string; created_at?: string; updated_at?: string };
        Update: { id?: string; org_id?: string; family_id?: string; status?: string; total_paise?: number; valid_until?: string; created_at?: string; updated_at?: string };
      };
      quote_items: {
        Row: { id: string; quote_id: string; variety_id: string; weight_grams: number; rate_paise_per_kg: number; line_total_paise: number; created_at: string };
        Insert: { id?: string; quote_id: string; variety_id: string; weight_grams: number; rate_paise_per_kg: number; line_total_paise: number; created_at?: string };
        Update: { id?: string; quote_id?: string; variety_id?: string; weight_grams?: number; rate_paise_per_kg?: number; line_total_paise?: number; created_at?: string };
      };
      orders: {
        Row: { id: string; org_id: string; family_id: string; quote_id: string | null; status: string; total_paise: number; payment_status: string; delivery_status: string; created_at: string; updated_at: string };
        Insert: { id?: string; org_id: string; family_id: string; quote_id?: string | null; status?: string; total_paise?: number; payment_status?: string; delivery_status?: string; created_at?: string; updated_at?: string };
        Update: { id?: string; org_id?: string; family_id?: string; quote_id?: string | null; status?: string; total_paise?: number; payment_status?: string; delivery_status?: string; created_at?: string; updated_at?: string };
      };
      order_items: {
        Row: { id: string; order_id: string; variety_id: string; weight_grams: number; rate_paise_per_kg: number; line_total_paise: number; created_at: string };
        Insert: { id?: string; order_id: string; variety_id: string; weight_grams: number; rate_paise_per_kg: number; line_total_paise: number; created_at?: string };
        Update: { id?: string; order_id?: string; variety_id?: string; weight_grams?: number; rate_paise_per_kg?: number; line_total_paise?: number; created_at?: string };
      };
      batches: {
        Row: { id: string; org_id: string; week_start: string; status: string; total_kg: number; cutoff_at: string; locked_at: string | null; created_at: string; updated_at: string };
        Insert: { id?: string; org_id: string; week_start: string; status?: string; total_kg?: number; cutoff_at?: string; locked_at?: string | null; created_at?: string; updated_at?: string };
        Update: { id?: string; org_id?: string; week_start?: string; status?: string; total_kg?: number; cutoff_at?: string; locked_at?: string | null; created_at?: string; updated_at?: string };
      };
      purchase_orders: {
        Row: { id: string; org_id: string; batch_id: string; supplier_id: string; status: string; total_paise: number; created_at: string; updated_at: string };
        Insert: { id?: string; org_id: string; batch_id: string; supplier_id: string; status?: string; total_paise?: number; created_at?: string; updated_at?: string };
        Update: { id?: string; org_id?: string; batch_id?: string; supplier_id?: string; status?: string; total_paise?: number; created_at?: string; updated_at?: string };
      };
      shipments: {
        Row: { id: string; org_id: string; batch_id: string; status: string; scheduled_at: string; delivered_at: string | null; created_at: string };
        Insert: { id?: string; org_id: string; batch_id: string; status?: string; scheduled_at?: string; delivered_at?: string | null; created_at?: string };
        Update: { id?: string; org_id?: string; batch_id?: string; status?: string; scheduled_at?: string; delivered_at?: string | null; created_at?: string };
      };
      deliveries: {
        Row: { id: string; org_id: string; shipment_id: string; order_id: string; status: string; proof_url: string | null; delivered_at: string | null; created_at: string };
        Insert: { id?: string; org_id: string; shipment_id: string; order_id: string; status?: string; proof_url?: string | null; delivered_at?: string | null; created_at?: string };
        Update: { id?: string; org_id?: string; shipment_id?: string; order_id?: string; status?: string; proof_url?: string | null; delivered_at?: string | null; created_at?: string };
      };
      payments: {
        Row: { id: string; org_id: string; order_id: string | null; amount_paise: number; method: string; status: string; provider_ref: string | null; created_at: string };
        Insert: { id?: string; org_id: string; order_id?: string | null; amount_paise: number; method: string; status: string; provider_ref?: string | null; created_at?: string };
        Update: { id?: string; org_id?: string; order_id?: string | null; amount_paise?: number; method?: string; status?: string; provider_ref?: string | null; created_at?: string };
      };
      refunds: {
        Row: { id: string; org_id: string; payment_id: string; amount_paise: number; status: string; reason: string | null; created_at: string };
        Insert: { id?: string; org_id: string; payment_id: string; amount_paise: number; status: string; reason?: string | null; created_at?: string };
        Update: { id?: string; org_id?: string; payment_id?: string; amount_paise?: number; status?: string; reason?: string | null; created_at?: string };
      };
      message_templates: {
        Row: { id: string; org_id: string; name: string; language: string; category: string; components: string; meta_template_id: string | null; approved: boolean; created_at: string };
        Insert: { id?: string; org_id: string; name: string; language: string; category: string; components: string; meta_template_id?: string | null; approved?: boolean; created_at?: string };
        Update: { id?: string; org_id?: string; name?: string; language?: string; category?: string; components?: string; meta_template_id?: string | null; approved?: boolean; created_at?: string };
      };
      inbox_events: {
        Row: { id: string; org_id: string; contact_id: string | null; direction: string; message_type: string; body: string; whatsapp_message_id: string | null; created_at: string };
        Insert: { id?: string; org_id: string; contact_id?: string | null; direction: string; message_type: string; body: string; whatsapp_message_id?: string | null; created_at?: string };
        Update: { id?: string; org_id?: string; contact_id?: string | null; direction?: string; message_type?: string; body?: string; whatsapp_message_id?: string | null; created_at?: string };
      };
      outbox_jobs: {
        Row: { id: string; org_id: string; contact_id: string | null; to_phone: string; body: string; status: string; attempts: number; next_attempt: string | null; error: string | null; created_at: string; updated_at: string };
        Insert: { id?: string; org_id: string; contact_id?: string | null; to_phone: string; body: string; status?: string; attempts?: number; next_attempt?: string | null; error?: string | null; created_at?: string; updated_at?: string };
        Update: { id?: string; org_id?: string; contact_id?: string | null; to_phone?: string; body?: string; status?: string; attempts?: number; next_attempt?: string | null; error?: string | null; created_at?: string; updated_at?: string };
      };
      audit_events: {
        Row: { id: string; org_id: string; actor_id: string | null; action: string; target_type: string | null; target_id: string | null; metadata: string; created_at: string };
        Insert: { id?: string; org_id: string; actor_id?: string | null; action: string; target_type?: string | null; target_id?: string | null; metadata?: string; created_at?: string };
        Update: { id?: string; org_id?: string; actor_id?: string | null; action?: string; target_type?: string | null; target_id?: string | null; metadata?: string; created_at?: string };
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};
