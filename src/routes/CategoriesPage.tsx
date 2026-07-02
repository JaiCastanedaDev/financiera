import { useCategories } from "@/features/categories/hooks/useCategories";
import { CategoryForm } from "@/features/categories/components/CategoryForm";
import { LoadingState } from "@/components/LoadingState";
import { EmptyState } from "@/components/EmptyState";

const APPLIES_TO_LABEL: Record<string, string> = {
  income: "Ingresos",
  expense: "Gastos",
  both: "Ambos",
};

export function CategoriesPage() {
  const { data: categories, isLoading } = useCategories();

  const systemCategories = categories?.filter((c) => c.isSystem) ?? [];
  const ownCategories = categories?.filter((c) => !c.isSystem) ?? [];

  return (
    <div className="flex flex-col gap-6 p-4">
      <h1 className="text-xl font-semibold">Categorías</h1>

      <section>
        <h2 className="mb-2 text-sm font-medium text-muted-foreground">
          Crear categoría propia
        </h2>
        <CategoryForm />
      </section>

      {isLoading ? (
        <LoadingState />
      ) : (
        <>
          <section>
            <h2 className="mb-2 text-sm font-medium text-muted-foreground">
              Tus categorías
            </h2>
            {ownCategories.length === 0 ? (
              <EmptyState title="Aún no has creado categorías propias" />
            ) : (
              <ul className="flex flex-col gap-2">
                {ownCategories.map((category) => (
                  <li
                    key={category.id}
                    className="flex items-center justify-between rounded-md border border-border px-3 py-2"
                  >
                    <span>{category.name}</span>
                    <span className="text-sm text-muted-foreground">
                      {APPLIES_TO_LABEL[category.appliesTo]}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section>
            <h2 className="mb-2 text-sm font-medium text-muted-foreground">
              Categorías del sistema
            </h2>
            <ul className="flex flex-col gap-2">
              {systemCategories.map((category) => (
                <li
                  key={category.id}
                  className="flex items-center justify-between rounded-md border border-border px-3 py-2 text-muted-foreground"
                >
                  <span>{category.name}</span>
                  <span className="text-sm">{APPLIES_TO_LABEL[category.appliesTo]}</span>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}
