import { QueryClient } from "@tanstack/react-query";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
    },
  },
});

// Claves de query centralizadas para invalidación consistente entre
// hooks de mutación (FR-010, SC-009: reflejar cambios de inmediato).
export const queryKeys = {
  movements: (filters?: Record<string, unknown>) => ["movements", filters ?? {}] as const,
  accounts: ["accounts"] as const,
  accountBalances: ["account_balances"] as const,
  categories: ["categories"] as const,
  categoryTotals: (filters?: Record<string, unknown>) =>
    ["category_totals", filters ?? {}] as const,
  periodTotals: (start: string, end: string) => ["period_totals", start, end] as const,
};
