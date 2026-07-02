import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabaseClient";
import { queryKeys } from "@/lib/queryClient";
import type { AccountType } from "@/types/database.types";

export interface Account {
  id: string;
  name: string;
  type: AccountType;
}

/** Lista las cuentas propias del usuario (RLS restringe a auth.uid()). */
export function useAccounts() {
  return useQuery({
    queryKey: queryKeys.accounts,
    queryFn: async (): Promise<Account[]> => {
      const { data, error } = await supabase
        .from("accounts")
        .select("id, name, type")
        .order("name", { ascending: true });

      if (error) throw error;
      return data;
    },
  });
}

/** Solo las cuentas `spending`: las únicas válidas para movimientos. */
export function useSpendingAccounts() {
  const query = useAccounts();
  return {
    ...query,
    data: query.data?.filter((account) => account.type === "spending"),
  };
}
