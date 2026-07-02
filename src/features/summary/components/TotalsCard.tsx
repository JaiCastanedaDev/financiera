import {
  currentMonthRange,
  usePeriodTotals,
} from "@/features/summary/hooks/usePeriodTotals";
import { formatCents } from "@/lib/money";
import { LoadingState } from "@/components/LoadingState";
import { cn } from "@/lib/utils";

export function TotalsCard() {
  const { start, end } = currentMonthRange();
  const { data, isLoading } = usePeriodTotals(start, end);

  if (isLoading || !data) {
    return <LoadingState label="Cargando totales…" />;
  }

  return (
    <div className="grid grid-cols-3 gap-3 rounded-lg border border-border p-4">
      <div>
        <p className="text-xs text-muted-foreground">Ingresos</p>
        <p className="text-lg font-semibold text-primary">
          {formatCents(data.incomeCents)}
        </p>
      </div>
      <div>
        <p className="text-xs text-muted-foreground">Gastos</p>
        <p className="text-lg font-semibold">{formatCents(data.expenseCents)}</p>
      </div>
      <div>
        <p className="text-xs text-muted-foreground">Balance</p>
        <p
          className={cn(
            "text-lg font-semibold",
            data.balanceCents < 0 ? "text-destructive" : "text-primary",
          )}
        >
          {formatCents(data.balanceCents)}
        </p>
      </div>
    </div>
  );
}
