import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabaseClient";
import { queryKeys } from "@/lib/queryClient";
import type { CategoryAppliesTo, MovementType } from "@/types/database.types";

export interface Category {
  id: string;
  name: string;
  appliesTo: CategoryAppliesTo;
  isSystem: boolean;
}

/** Categorías predefinidas del sistema (user_id null) + propias del usuario. */
export function useCategories() {
  return useQuery({
    queryKey: queryKeys.categories,
    queryFn: async (): Promise<Category[]> => {
      const { data, error } = await supabase
        .from("categories")
        .select("id, name, applies_to, user_id")
        .order("name", { ascending: true });

      if (error) throw error;

      return data.map((row) => ({
        id: row.id,
        name: row.name,
        appliesTo: row.applies_to,
        isSystem: row.user_id === null,
      }));
    },
  });
}

/** Categorías aplicables a un tipo de movimiento concreto (US1/US3). */
export function useCategoriesForType(type: MovementType) {
  const query = useCategories();
  return {
    ...query,
    data: query.data?.filter(
      (category) => category.appliesTo === type || category.appliesTo === "both",
    ),
  };
}
