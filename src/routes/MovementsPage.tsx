import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { MovementForm } from "@/features/movements/components/MovementForm";
import { MovementList } from "@/features/movements/components/MovementList";

export function MovementsPage() {
  const [open, setOpen] = useState(false);

  return (
    <div className="p-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Movimientos</h1>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Registrar
            </Button>
          </DialogTrigger>
          <DialogContent title="Registrar movimiento">
            <MovementForm onDone={() => setOpen(false)} />
          </DialogContent>
        </Dialog>
      </div>

      <div className="mt-4">
        <MovementList />
      </div>
    </div>
  );
}
