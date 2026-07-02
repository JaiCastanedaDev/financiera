import { useMovements } from "@/features/movements/hooks/useMovements";
import { MovementListItem } from "@/features/movements/components/MovementListItem";
import { LoadingState } from "@/components/LoadingState";
import { EmptyState } from "@/components/EmptyState";

export function MovementList() {
  const { data: movements, isLoading } = useMovements();

  if (isLoading) {
    return <LoadingState label="Cargando movimientos…" />;
  }

  if (!movements || movements.length === 0) {
    return (
      <EmptyState
        title="Aún no tienes movimientos"
        description="Registra tu primer ingreso o gasto para empezar."
      />
    );
  }

  return (
    <ul>
      {movements.map((movement) => (
        <MovementListItem key={movement.id} movement={movement} />
      ))}
    </ul>
  );
}
