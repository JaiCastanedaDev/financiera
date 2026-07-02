import { currentMonthRange } from "@/features/summary/hooks/usePeriodTotals";
import { TotalsCard } from "@/features/summary/components/TotalsCard";
import { BalanceByAccount } from "@/features/summary/components/BalanceByAccount";
import { CategoryBreakdownChart } from "@/features/summary/components/CategoryBreakdownChart";

export function SummaryPage() {
  const { start } = currentMonthRange();
  const periodMonth = start.slice(0, 7) + "-01";

  return (
    <div className="flex flex-col gap-6 p-4">
      <h1 className="text-xl font-semibold">Resumen</h1>

      <TotalsCard />

      <section>
        <h2 className="mb-2 text-sm font-medium text-muted-foreground">
          Balance por cuenta
        </h2>
        <BalanceByAccount />
      </section>

      <section>
        <h2 className="mb-2 text-sm font-medium text-muted-foreground">
          Gastos por categoría (este mes)
        </h2>
        <CategoryBreakdownChart periodMonth={periodMonth} type="expense" />
      </section>

      <section>
        <h2 className="mb-2 text-sm font-medium text-muted-foreground">
          Ingresos por categoría (este mes)
        </h2>
        <CategoryBreakdownChart periodMonth={periodMonth} type="income" />
      </section>
    </div>
  );
}
