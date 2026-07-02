import { AlertTriangle } from "lucide-react";
import { formatCents } from "@/lib/money";
import { cn } from "@/lib/utils";

/**
 * Indicador visual de saldo de una cuenta, resaltando cuando está en
 * negativo (FR-006/FR-007). Reutilizado tanto en el flujo de registro
 * (advertencia inmediata) como en la vista de balances (indicador
 * persistente) — ver tasks.md T023/T048.
 */
export function AccountBalanceBadge({ balanceCents }: { balanceCents: number }) {
  const isNegative = balanceCents < 0;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-sm font-medium",
        isNegative ? "bg-destructive/15 text-destructive" : "bg-muted text-foreground",
      )}
    >
      {isNegative ? <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" /> : null}
      {formatCents(balanceCents)}
    </span>
  );
}
