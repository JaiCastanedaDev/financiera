import { useState } from "react";
import { Plus } from "lucide-react";
import { useCategoriesForType } from "@/features/categories/hooks/useCategories";
import { CategoryForm } from "@/features/categories/components/CategoryForm";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import type { MovementType } from "@/types/database.types";

const CREATE_NEW_VALUE = "__create_new__";

export function CategoryPicker({
  type,
  value,
  onChange,
  disabled,
}: {
  type: MovementType;
  value: string | undefined;
  onChange: (categoryId: string) => void;
  disabled?: boolean;
}) {
  const { data: categories, isLoading } = useCategoriesForType(type);
  const [createOpen, setCreateOpen] = useState(false);

  return (
    <>
      <Select
        value={value}
        onValueChange={(next) => {
          if (next === CREATE_NEW_VALUE) {
            setCreateOpen(true);
            return;
          }
          onChange(next);
        }}
        disabled={disabled || isLoading}
      >
        <SelectTrigger aria-label="Categoría">
          <SelectValue placeholder={isLoading ? "Cargando…" : "Elige una categoría"} />
        </SelectTrigger>
        <SelectContent>
          {categories?.map((category) => (
            <SelectItem key={category.id} value={category.id}>
              {category.name}
            </SelectItem>
          ))}
          <SelectItem value={CREATE_NEW_VALUE}>
            <span className="flex items-center gap-1 text-primary">
              <Plus className="h-3.5 w-3.5" /> Crear categoría nueva
            </span>
          </SelectItem>
        </SelectContent>
      </Select>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent title="Nueva categoría">
          <CategoryForm
            defaultAppliesTo={type}
            onCreated={(category) => {
              onChange(category.id);
              setCreateOpen(false);
            }}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
