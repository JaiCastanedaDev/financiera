import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabaseClient";
import type { MovementType } from "@/types/database.types";

export interface CategoryBreakdownEntry {
  categoryId: string;
  categoryName: string;
  totalCents: number;
}

/** Desglose de un mes por categoría (vista `category_totals`), filtrado por tipo (FR-015). */
export function useCategoryBreakdown(periodMonth: string, type: MovementType) {
  return useQuery({
    queryKey: ["category_totals", periodMonth, type],
    queryFn: async (): Promise<CategoryBreakdownEntry[]> => {
      const { data, error } = await supabase
        .from("category_totals")
        .select("category_id, category_name, total_cents")
        .eq("period_month", periodMonth)
        .eq("type", type)
        .order("total_cents", { ascending: false });

      if (error) throw error;

      return data.map((row) => ({
        categoryId: row.category_id,
        categoryName: row.category_name,
        totalCents: row.total_cents,
      }));
    },
  });
}
