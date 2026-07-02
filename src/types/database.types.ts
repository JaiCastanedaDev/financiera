// Generado a mano a partir de supabase/migrations/*.sql, siguiendo el
// formato de `supabase gen types typescript`. Este proyecto no tiene un
// proyecto Supabase local/CLI disponible en este entorno; una vez exista un
// proyecto real, regenerar con:
//   supabase gen types typescript --project-id <id> > src/types/database.types.ts

export type AccountType = "spending" | "savings";
export type MovementType = "income" | "expense";
export type CategoryAppliesTo = "income" | "expense" | "both";

export interface Database {
  public: {
    Tables: {
      accounts: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          type: AccountType;
          manual_balance_cents: number | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          type?: AccountType;
          manual_balance_cents?: number | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          type?: AccountType;
          manual_balance_cents?: number | null;
          created_at?: string;
        };
        Relationships: [];
      };
      categories: {
        Row: {
          id: string;
          user_id: string | null;
          name: string;
          applies_to: CategoryAppliesTo;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          name: string;
          applies_to: CategoryAppliesTo;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string | null;
          name?: string;
          applies_to?: CategoryAppliesTo;
          created_at?: string;
        };
        Relationships: [];
      };
      movements: {
        Row: {
          id: string;
          user_id: string;
          account_id: string;
          category_id: string;
          type: MovementType;
          amount_cents: number;
          occurred_on: string;
          note: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          account_id: string;
          category_id: string;
          type: MovementType;
          amount_cents: number;
          occurred_on?: string;
          note?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          account_id?: string;
          category_id?: string;
          type?: MovementType;
          amount_cents?: number;
          occurred_on?: string;
          note?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "movements_account_id_fkey";
            columns: ["account_id"];
            isOneToOne: false;
            referencedRelation: "accounts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "movements_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      account_balances: {
        Row: {
          account_id: string;
          user_id: string;
          name: string;
          type: AccountType;
          balance_cents: number;
        };
        Relationships: [];
      };
      category_totals: {
        Row: {
          user_id: string;
          category_id: string;
          category_name: string;
          type: MovementType;
          period_month: string;
          total_cents: number;
        };
        Relationships: [];
      };
    };
    Functions: {
      period_totals: {
        Args: { p_start: string; p_end: string };
        Returns: { income_cents: number; expense_cents: number }[];
      };
    };
  };
}
