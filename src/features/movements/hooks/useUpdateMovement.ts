import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabaseClient";
import { invalidateMovementQueries } from "@/features/movements/hooks/useCreateMovement";
import type { MovementFormValues } from "@/features/movements/schema";

export function useUpdateMovement() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, values }: { id: string; values: MovementFormValues }) => {
      // Sin restricción de antigüedad: cualquier movimiento propio es
      // editable sin importar su fecha (FR-008).
      const { error } = await supabase
        .from("movements")
        .update({
          account_id: values.accountId,
          category_id: values.categoryId,
          type: values.type,
          amount_cents: values.amount,
          occurred_on: values.occurredOn,
          note: values.note || null,
        })
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: async () => {
      await invalidateMovementQueries(queryClient);
    },
  });
}
