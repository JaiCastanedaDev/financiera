import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useCategoryBreakdown } from "@/features/summary/hooks/useCategoryBreakdown";
import { formatCents } from "@/lib/money";
import { LoadingState } from "@/components/LoadingState";
import { EmptyState } from "@/components/EmptyState";
import type { MovementType } from "@/types/database.types";

export function CategoryBreakdownChart({
  periodMonth,
  type,
}: {
  periodMonth: string;
  type: MovementType;
}) {
  const { data, isLoading } = useCategoryBreakdown(periodMonth, type);

  if (isLoading) {
    return <LoadingState label="Cargando desglose por categoría…" />;
  }

  if (!data || data.length === 0) {
    return (
      <EmptyState
        title={type === "expense" ? "Sin gastos este mes" : "Sin ingresos este mes"}
        description="El desglose por categoría aparecerá cuando registres movimientos."
      />
    );
  }

  const chartData = data.map((entry) => ({
    name: entry.categoryName,
    total: entry.totalCents / 100,
  }));

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} layout="vertical" margin={{ left: 16 }}>
          <CartesianGrid strokeDasharray="3 3" horizontal={false} />
          <XAxis type="number" hide />
          <YAxis type="category" dataKey="name" width={110} tick={{ fontSize: 12 }} />
          <Tooltip formatter={(value: number) => formatCents(Math.round(value * 100))} />
          <Bar
            dataKey="total"
            fill={type === "expense" ? "hsl(var(--destructive))" : "hsl(var(--primary))"}
            radius={4}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
