import { useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { formatCents } from "@/lib/money";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/components/ui/toast";
import { MovementForm } from "@/features/movements/components/MovementForm";
import { useDeleteMovement } from "@/features/movements/hooks/useDeleteMovement";
import type { Movement } from "@/features/movements/hooks/useMovements";

export function MovementListItem({ movement }: { movement: Movement }) {
  const [editOpen, setEditOpen] = useState(false);
  const deleteMovement = useDeleteMovement();
  const { showToast } = useToast();

  const handleDelete = () => {
    deleteMovement.mutate(movement.id, {
      onSuccess: () => {
        showToast({ variant: "success", title: "Movimiento eliminado" });
      },
      onError: () => {
        showToast({
          variant: "error",
          title: "No se pudo eliminar el movimiento",
          description: "Revisa tu conexión e inténtalo de nuevo.",
        });
      },
    });
  };

  return (
    <li className="flex items-center justify-between gap-3 border-b border-border py-3">
      <div className="min-w-0">
        <p className="truncate font-medium">{movement.categoryName}</p>
        <p className="truncate text-sm text-muted-foreground">
          {movement.accountName} · {movement.occurredOn}
          {movement.note ? ` · ${movement.note}` : ""}
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <span
          className={cn(
            "font-semibold",
            movement.type === "income" ? "text-primary" : "text-foreground",
          )}
        >
          {movement.type === "income" ? "+" : "-"}
          {formatCents(movement.amountCents)}
        </span>

        <Dialog open={editOpen} onOpenChange={setEditOpen}>
          <DialogTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="Editar movimiento">
              <Pencil className="h-4 w-4" />
            </Button>
          </DialogTrigger>
          <DialogContent title="Editar movimiento">
            <MovementForm movement={movement} onDone={() => setEditOpen(false)} />
          </DialogContent>
        </Dialog>

        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="Eliminar movimiento">
              <Trash2 className="h-4 w-4" />
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent
            title="¿Eliminar este movimiento?"
            description="Esta acción no se puede deshacer. El movimiento se eliminará de forma definitiva."
            confirmLabel="Eliminar"
            onConfirm={handleDelete}
          />
        </AlertDialog>
      </div>
    </li>
  );
}
