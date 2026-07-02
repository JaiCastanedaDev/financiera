import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabaseClient";
import { getCurrentUserId } from "@/lib/authSession";
import { queryKeys } from "@/lib/queryClient";
import type { CategoryFormValues } from "@/features/categories/schema";

export function useCreateCategory() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (values: CategoryFormValues) => {
      const userId = await getCurrentUserId();

      const { data, error } = await supabase
        .from("categories")
        .insert({
          user_id: userId,
          name: values.name,
          applies_to: values.appliesTo,
        })
        .select("id, name, applies_to")
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.categories });
    },
  });
}
