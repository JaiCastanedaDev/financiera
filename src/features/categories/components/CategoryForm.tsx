import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  categoryFormSchema,
  type CategoryFormValues,
} from "@/features/categories/schema";
import { useCreateCategory } from "@/features/categories/hooks/useCreateCategory";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";
import type { Category } from "@/features/categories/hooks/useCategories";

const APPLIES_TO_LABEL: Record<CategoryFormValues["appliesTo"], string> = {
  income: "Solo ingresos",
  expense: "Solo gastos",
  both: "Ambos",
};

export function CategoryForm({
  defaultAppliesTo,
  onCreated,
}: {
  defaultAppliesTo?: CategoryFormValues["appliesTo"];
  onCreated?: (category: Pick<Category, "id" | "name">) => void;
}) {
  const { showToast } = useToast();
  const createCategory = useCreateCategory();
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CategoryFormValues>({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: { name: "", appliesTo: defaultAppliesTo ?? "both" },
  });

  const appliesTo = watch("appliesTo");

  const onSubmit = handleSubmit(async (values) => {
    await createCategory.mutateAsync(values, {
      onSuccess: (data) => {
        showToast({ variant: "success", title: "Categoría creada" });
        reset({ name: "", appliesTo: defaultAppliesTo ?? "both" });
        onCreated?.({ id: data.id, name: data.name });
      },
      onError: () => {
        showToast({
          variant: "error",
          title: "No se pudo crear la categoría",
          description: "Revisa tu conexión e inténtalo de nuevo.",
        });
      },
    });
  });

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <div>
        <Label htmlFor="category-name">Nombre</Label>
        <Input id="category-name" autoFocus {...register("name")} />
        {errors.name ? (
          <p className="mt-1 text-sm text-destructive">{errors.name.message}</p>
        ) : null}
      </div>

      <div>
        <Label>Aplica a</Label>
        <Select
          value={appliesTo}
          onValueChange={(value) =>
            setValue("appliesTo", value as CategoryFormValues["appliesTo"], {
              shouldValidate: true,
            })
          }
        >
          <SelectTrigger aria-label="Aplica a">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(APPLIES_TO_LABEL).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Creando…" : "Crear categoría"}
      </Button>
    </form>
  );
}
