import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabaseClient";
import { getCurrentUserId } from "@/lib/authSession";
import { queryKeys } from "@/lib/queryClient";
import type { MovementFormValues } from "@/features/movements/schema";

async function invalidateMovementQueries(queryClient: ReturnType<typeof useQueryClient>) {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: ["movements"] }),
    queryClient.invalidateQueries({ queryKey: queryKeys.accountBalances }),
    queryClient.invalidateQueries({ queryKey: ["category_totals"] }),
    queryClient.invalidateQueries({ queryKey: ["period_totals"] }),
  ]);
}

export function useCreateMovement() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (values: MovementFormValues) => {
      const userId = await getCurrentUserId();

      const { data, error } = await supabase
        .from("movements")
        .insert({
          user_id: userId,
          account_id: values.accountId,
          category_id: values.categoryId,
          type: values.type,
          amount_cents: values.amount,
          occurred_on: values.occurredOn,
          note: values.note || null,
        })
        .select("id")
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: async () => {
      await invalidateMovementQueries(queryClient);
    },
  });
}

export { invalidateMovementQueries };
