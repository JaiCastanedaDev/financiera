import { useQuery } from "@tanstack/react-query";
import { endOfMonth, format, startOfMonth } from "date-fns";
import { supabase } from "@/lib/supabaseClient";

export interface PeriodTotals {
  incomeCents: number;
  expenseCents: number;
  balanceCents: number;
}

const ISO_DATE = "yyyy-MM-dd";

/** Rango del mes calendario en curso — periodo por defecto de FR-013. */
export function currentMonthRange(): { start: string; end: string } {
  const now = new Date();
  return {
    start: format(startOfMonth(now), ISO_DATE),
    end: format(endOfMonth(now), ISO_DATE),
  };
}

/**
 * Totales de ingresos/gastos/balance para un rango de fechas, vía la
 * función RPC `period_totals` (ver data-model.md). El balance se calcula en
 * el cliente como resta de dos enteros ya agregados en el servidor, sin
 * reintroducir coma flotante (Artículo II).
 */
export function usePeriodTotals(start: string, end: string) {
  return useQuery({
    queryKey: ["period_totals", start, end],
    queryFn: async (): Promise<PeriodTotals> => {
      const { data, error } = await supabase.rpc("period_totals", {
        p_start: start,
        p_end: end,
      });

      if (error) throw error;
      const row = data[0] ?? { income_cents: 0, expense_cents: 0 };

      return {
        incomeCents: row.income_cents,
        expenseCents: row.expense_cents,
        balanceCents: row.income_cents - row.expense_cents,
      };
    },
  });
}
