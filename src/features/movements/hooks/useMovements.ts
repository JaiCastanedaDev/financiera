import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabaseClient";
import type { MovementType } from "@/types/database.types";

export interface Movement {
  id: string;
  type: MovementType;
  amountCents: number;
  occurredOn: string;
  note: string | null;
  accountId: string;
  accountName: string;
  categoryId: string;
  categoryName: string;
}

export interface MovementFilters {
  type?: MovementType;
  accountId?: string;
  categoryId?: string;
}

/** Listado de movimientos propios, ordenado del más reciente al más antiguo (FR-005). */
export function useMovements(filters: MovementFilters = {}) {
  return useQuery({
    queryKey: ["movements", filters],
    queryFn: async (): Promise<Movement[]> => {
      let query = supabase
        .from("movements")
        .select(
          "id, type, amount_cents, occurred_on, note, account_id, category_id, accounts(name), categories(name)",
        )
        .order("occurred_on", { ascending: false })
        .order("created_at", { ascending: false });

      if (filters.type) query = query.eq("type", filters.type);
      if (filters.accountId) query = query.eq("account_id", filters.accountId);
      if (filters.categoryId) query = query.eq("category_id", filters.categoryId);

      const { data, error } = await query;
      if (error) throw error;

      return data.map((row) => ({
        id: row.id,
        type: row.type,
        amountCents: row.amount_cents,
        occurredOn: row.occurred_on,
        note: row.note,
        accountId: row.account_id,
        accountName: row.accounts?.name ?? "",
        categoryId: row.category_id,
        categoryName: row.categories?.name ?? "",
      }));
    },
  });
}
