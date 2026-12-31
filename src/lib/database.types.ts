
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "benefit_grants": {
                  Row: {
                    "annual_limit": number | null,"benefit_id": string,"card_id": string | null,"id": number,"min_level": number | null,"program_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "annual_limit"?: number | null,"benefit_id": string,"card_id"?: string | null,"id"?: never,"min_level"?: number | null,"program_id"?: string | null
                  }
                  Update: {
                    "annual_limit"?: number | null,"benefit_id"?: string,"card_id"?: string | null,"id"?: never,"min_level"?: number | null,"program_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "benefit_grants_benefit_id_fkey"
      columns: ["benefit_id"]
isOneToOne: false
      referencedRelation: "benefits"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "benefit_grants_card_id_fkey"
      columns: ["card_id"]
isOneToOne: false
      referencedRelation: "credit_cards"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "benefit_grants_program_id_fkey"
      columns: ["program_id"]
isOneToOne: false
      referencedRelation: "programs"
      referencedColumns: ["id"]
    }
                  ]
                },"benefit_uses": {
                  Row: {
                    "benefit_id": string,"created_at": string,"id": string,"occurred_on": string,"program_id": string,"quantity": number,"unit_value": number,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "benefit_id": string,"created_at"?: string,"id"?: string,"occurred_on": string,"program_id": string,"quantity": number,"unit_value": number,"user_id"?: string
                  }
                  Update: {
                    "benefit_id"?: string,"created_at"?: string,"id"?: string,"occurred_on"?: string,"program_id"?: string,"quantity"?: number,"unit_value"?: number,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "benefit_uses_benefit_id_fkey"
      columns: ["benefit_id"]
isOneToOne: false
      referencedRelation: "benefits"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "benefit_uses_program_id_fkey"
      columns: ["program_id"]
isOneToOne: false
      referencedRelation: "programs"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "benefit_uses_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"benefits": {
                  Row: {
                    "default_value": number,"description": string,"id": string,"name": string,"sort_order": number,"unit": string
                  }
                  ComputedFields: never
                  Insert: {
                    "default_value": number,"description": string,"id": string,"name": string,"sort_order"?: number,"unit": string
                  }
                  Update: {
                    "default_value"?: number,"description"?: string,"id"?: string,"name"?: string,"sort_order"?: number,"unit"?: string
                  }
                  Relationships: [
                    
                  ]
                },"card_rates": {
                  Row: {
                    "card_id": string,"category": string,"points_per_dollar": number
                  }
                  ComputedFields: never
                  Insert: {
                    "card_id": string,"category": string,"points_per_dollar": number
                  }
                  Update: {
                    "card_id"?: string,"category"?: string,"points_per_dollar"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "card_rates_card_id_fkey"
      columns: ["card_id"]
isOneToOne: false
      referencedRelation: "credit_cards"
      referencedColumns: ["id"]
    }
                  ]
                },"card_spend": {
                  Row: {
                    "amount": number,"card_id": string,"category": string,"created_at": string,"id": string,"occurred_on": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"card_id": string,"category": string,"created_at"?: string,"id"?: string,"occurred_on": string,"user_id"?: string
                  }
                  Update: {
                    "amount"?: number,"card_id"?: string,"category"?: string,"created_at"?: string,"id"?: string,"occurred_on"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "card_spend_user_id_card_id_fkey"
      columns: ["user_id","card_id"]
isOneToOne: false
      referencedRelation: "user_cards"
      referencedColumns: ["user_id","card_id"]
    },{
      foreignKeyName: "card_spend_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"credit_cards": {
                  Row: {
                    "anniversary_points": number,"annual_fee": number,"confidence": string,"id": string,"level": number,"name": string,"program_id": string,"qualifying_headstart": number,"qualifying_per_dollar": number,"source_url": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "anniversary_points"?: number,"annual_fee": number,"confidence": string,"id": string,"level": number,"name": string,"program_id": string,"qualifying_headstart"?: number,"qualifying_per_dollar"?: number,"source_url"?: string | null
                  }
                  Update: {
                    "anniversary_points"?: number,"annual_fee"?: number,"confidence"?: string,"id"?: string,"level"?: number,"name"?: string,"program_id"?: string,"qualifying_headstart"?: number,"qualifying_per_dollar"?: number,"source_url"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "credit_cards_program_id_fkey"
      columns: ["program_id"]
isOneToOne: false
      referencedRelation: "programs"
      referencedColumns: ["id"]
    }
                  ]
                },"fare_rates": {
                  Row: {
                    "effective_from": string,"elite_bonus_applies": boolean,"fare_class": string,"fare_name": string,"points_per_dollar": number,"points_per_dollar_with_card": number,"program_id": string,"qualifying_per_dollar": number
                  }
                  ComputedFields: never
                  Insert: {
                    "effective_from"?: string,"elite_bonus_applies"?: boolean,"fare_class": string,"fare_name": string,"points_per_dollar": number,"points_per_dollar_with_card": number,"program_id": string,"qualifying_per_dollar": number
                  }
                  Update: {
                    "effective_from"?: string,"elite_bonus_applies"?: boolean,"fare_class"?: string,"fare_name"?: string,"points_per_dollar"?: number,"points_per_dollar_with_card"?: number,"program_id"?: string,"qualifying_per_dollar"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "fare_rates_program_id_fkey"
      columns: ["program_id"]
isOneToOne: false
      referencedRelation: "programs"
      referencedColumns: ["id"]
    }
                  ]
                },"flights": {
                  Row: {
                    "amount": number,"card_id": string | null,"created_at": string,"destination": string,"fare_class": string,"id": string,"occurred_on": string,"origin": string,"points_posted": number | null,"program_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"card_id"?: string | null,"created_at"?: string,"destination": string,"fare_class": string,"id"?: string,"occurred_on": string,"origin": string,"points_posted"?: number | null,"program_id": string,"user_id"?: string
                  }
                  Update: {
                    "amount"?: number,"card_id"?: string | null,"created_at"?: string,"destination"?: string,"fare_class"?: string,"id"?: string,"occurred_on"?: string,"origin"?: string,"points_posted"?: number | null,"program_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "flights_program_id_fkey"
      columns: ["program_id"]
isOneToOne: false
      referencedRelation: "programs"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "flights_user_id_card_id_fkey"
      columns: ["user_id","card_id"]
isOneToOne: false
      referencedRelation: "user_cards"
      referencedColumns: ["user_id","card_id"]
    },{
      foreignKeyName: "flights_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"memberships": {
                  Row: {
                    "is_primary": boolean,"level": number,"program_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "is_primary"?: boolean,"level"?: number,"program_id": string,"user_id"?: string
                  }
                  Update: {
                    "is_primary"?: boolean,"level"?: number,"program_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "memberships_program_id_fkey"
      columns: ["program_id"]
isOneToOne: false
      referencedRelation: "programs"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "memberships_program_id_level_fkey"
      columns: ["program_id","level"]
isOneToOne: false
      referencedRelation: "program_tiers"
      referencedColumns: ["program_id","level"]
    },{
      foreignKeyName: "memberships_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"display_name": string,"handle": string,"home_airport": string | null,"id": string,"is_public": boolean,"is_sample": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"display_name"?: string,"handle": string,"home_airport"?: string | null,"id": string,"is_public"?: boolean,"is_sample"?: boolean
                  }
                  Update: {
                    "created_at"?: string,"display_name"?: string,"handle"?: string,"home_airport"?: string | null,"id"?: string,"is_public"?: boolean,"is_sample"?: boolean
                  }
                  Relationships: [
                    
                  ]
                },"program_tiers": {
                  Row: {
                    "level": number,"name": string,"program_id": string,"threshold": number
                  }
                  ComputedFields: never
                  Insert: {
                    "level": number,"name": string,"program_id": string,"threshold"?: number
                  }
                  Update: {
                    "level"?: number,"name"?: string,"program_id"?: string,"threshold"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "program_tiers_program_id_fkey"
      columns: ["program_id"]
isOneToOne: false
      referencedRelation: "programs"
      referencedColumns: ["id"]
    }
                  ]
                },"programs": {
                  Row: {
                    "airline": string,"cents_per_point": number,"currency_name": string,"id": string,"name": string,"notes": string | null,"qualifying_unit": string,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "airline": string,"cents_per_point": number,"currency_name": string,"id": string,"name": string,"notes"?: string | null,"qualifying_unit": string,"sort_order"?: number
                  }
                  Update: {
                    "airline"?: string,"cents_per_point"?: number,"currency_name"?: string,"id"?: string,"name"?: string,"notes"?: string | null,"qualifying_unit"?: string,"sort_order"?: number
                  }
                  Relationships: [
                    
                  ]
                },"redemptions": {
                  Row: {
                    "cash_price": number,"created_at": string,"description": string,"id": string,"occurred_on": string,"points_used": number,"program_id": string,"taxes_paid": number,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cash_price": number,"created_at"?: string,"description": string,"id"?: string,"occurred_on": string,"points_used": number,"program_id": string,"taxes_paid"?: number,"user_id"?: string
                  }
                  Update: {
                    "cash_price"?: number,"created_at"?: string,"description"?: string,"id"?: string,"occurred_on"?: string,"points_used"?: number,"program_id"?: string,"taxes_paid"?: number,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "redemptions_program_id_fkey"
      columns: ["program_id"]
isOneToOne: false
      referencedRelation: "programs"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "redemptions_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"tier_bonuses": {
                  Row: {
                    "bonus_pct": number,"bonus_per_dollar": number,"effective_from": string,"level": number,"program_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "bonus_pct"?: number,"bonus_per_dollar"?: number,"effective_from"?: string,"level": number,"program_id": string
                  }
                  Update: {
                    "bonus_pct"?: number,"bonus_per_dollar"?: number,"effective_from"?: string,"level"?: number,"program_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "tier_bonuses_program_id_level_fkey"
      columns: ["program_id","level"]
isOneToOne: false
      referencedRelation: "program_tiers"
      referencedColumns: ["program_id","level"]
    }
                  ]
                },"user_cards": {
                  Row: {
                    "card_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "card_id": string,"user_id"?: string
                  }
                  Update: {
                    "card_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_cards_card_id_fkey"
      columns: ["card_id"]
isOneToOne: false
      referencedRelation: "credit_cards"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_cards_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"user_valuations": {
                  Row: {
                    "cents_per_point": number,"program_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cents_per_point": number,"program_id": string,"user_id"?: string
                  }
                  Update: {
                    "cents_per_point"?: number,"program_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_valuations_program_id_fkey"
      columns: ["program_id"]
isOneToOne: false
      referencedRelation: "programs"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_valuations_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "community_benefits":
{ Args: Record<PropertyKey, never>; Returns: {
              "avg_value": number,"benefit_id": string,"member_share": number,"my_value": number,"name": string
            }[]
                           },
"community_members":
{ Args: Record<PropertyKey, never>; Returns: {
              "benefits_value": number,"card_fees": number,"display_name": string,"handle": string,"home_airport": string,"is_me": boolean,"is_sample": boolean,"level": number,"net_value": number,"points_value": number,"program_id": string,"return_pct": number,"tier_name": string,"total_spend": number
            }[]
                           },
"compare_programs":
{ Args: { "p_period"?: string,"p_status_mode"?: string }; Returns: {
              "benefits_value": number,"card_fees": number,"card_names": (string)[],"card_points": number,"cents_per_point": number,"flight_points": number,"net_value": number,"points_value": number,"program_id": string,"qualifying": number,"tier_name": string
            }[]
                           },
"delete_account":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"my_value":
{ Args: { "p_period"?: string }; Returns: {
              "benefits_value": number,"card_fees": number,"card_points": number,"card_spend": number,"cents_per_point": number,"flight_points": number,"flight_spend": number,"net_value": number,"points_value": number,"program_id": string,"tier_name": string
            }[]
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        }
} as const
