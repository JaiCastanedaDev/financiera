import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabaseClient";
import { queryKeys } from "@/lib/queryClient";
import type { AccountType } from "@/types/database.types";

export interface AccountBalance {
  accountId: string;
  name: string;
  type: AccountType;
  balanceCents: number;
}

/**
 * Balance por cuenta (vista `account_balances`): derivado de movimientos
 * para cuentas `spending`, saldo manual para `savings`. Fuente única de
 * verdad para detectar saldo negativo (FR-006/FR-007).
 */
export function useAccountBalances() {
  return useQuery({
    queryKey: queryKeys.accountBalances,
    queryFn: async (): Promise<AccountBalance[]> => {
      const { data, error } = await supabase
        .from("account_balances")
        .select("account_id, name, type, balance_cents");

      if (error) throw error;

      return data.map((row) => ({
        accountId: row.account_id,
        name: row.name,
        type: row.type,
        balanceCents: row.balance_cents,
      }));
    },
  });
}
