import { useAccountBalances } from "@/features/accounts/hooks/useAccountBalances";
import { AccountBalanceBadge } from "@/features/accounts/components/AccountBalanceBadge";
import { formatCents } from "@/lib/money";
import { LoadingState } from "@/components/LoadingState";
import { EmptyState } from "@/components/EmptyState";

/**
 * Balance por cuenta (FR-014). El balance general agregado solo suma
 * cuentas `spending`: el saldo de las cuentas `savings` es manual y no
 * participa en ingresos/gastos de esta funcionalidad (ver data-model.md).
 */
export function BalanceByAccount() {
  const { data: balances, isLoading } = useAccountBalances();

  if (isLoading) {
    return <LoadingState label="Cargando balances…" />;
  }

  if (!balances || balances.length === 0) {
    return (
      <EmptyState
        title="Aún no tienes cuentas"
        description="Crea una cuenta para empezar a registrar movimientos."
      />
    );
  }

  const generalBalanceCents = balances
    .filter((b) => b.type === "spending")
    .reduce((sum, b) => sum + b.balanceCents, 0);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between rounded-lg border border-border p-4">
        <span className="font-medium">Balance general</span>
        <span className="text-lg font-semibold">{formatCents(generalBalanceCents)}</span>
      </div>

      <ul className="flex flex-col gap-2">
        {balances.map((balance) => (
          <li
            key={balance.accountId}
            className="flex items-center justify-between rounded-md border border-border px-3 py-2"
          >
            <div>
              <p className="font-medium">{balance.name}</p>
              <p className="text-xs text-muted-foreground">
                {balance.type === "savings" ? "Ahorro" : "Gasto"}
              </p>
            </div>
            <AccountBalanceBadge balanceCents={balance.balanceCents} />
          </li>
        ))}
      </ul>
    </div>
  );
}
