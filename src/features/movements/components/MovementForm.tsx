import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { movementFormSchema, type MovementFormInput } from "@/features/movements/schema";
import { useCreateMovement } from "@/features/movements/hooks/useCreateMovement";
import { useUpdateMovement } from "@/features/movements/hooks/useUpdateMovement";
import { useLastUsedAccount } from "@/features/movements/hooks/useLastUsedAccount";
import { useSpendingAccounts } from "@/features/accounts/hooks/useAccounts";
import { useAccountBalances } from "@/features/accounts/hooks/useAccountBalances";
import { useCategories } from "@/features/categories/hooks/useCategories";
import { CategoryPicker } from "@/features/categories/components/CategoryPicker";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { centsToInputValue } from "@/lib/money";
import type { MovementType } from "@/types/database.types";
import type { Movement } from "@/features/movements/hooks/useMovements";

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function defaultValuesFor(movement?: Movement): MovementFormInput {
  if (!movement) {
    return {
      type: "expense",
      amount: "",
      occurredOn: todayIsoDate(),
      categoryId: "",
      accountId: "",
      note: "",
    };
  }

  return {
    type: movement.type,
    amount: centsToInputValue(movement.amountCents),
    occurredOn: movement.occurredOn,
    categoryId: movement.categoryId,
    accountId: movement.accountId,
    note: movement.note ?? "",
  };
}

/**
 * Formulario de registro/edición de un movimiento. En modo edición
 * (`movement` presente) no hay restricción de antigüedad (FR-008) y no se
 * aplican los valores por defecto de creación (FR-002).
 */
export function MovementForm({
  movement,
  onDone,
}: {
  movement?: Movement;
  onDone?: () => void;
}) {
  const isEditMode = Boolean(movement);
  const { showToast } = useToast();
  const { data: spendingAccounts } = useSpendingAccounts();
  const { data: balances } = useAccountBalances();
  const { data: categories } = useCategories();
  const { getLastUsedAccountId, setLastUsedAccountId } = useLastUsedAccount();
  const createMovement = useCreateMovement();
  const updateMovement = useUpdateMovement();
  const [negativeBalanceWarning, setNegativeBalanceWarning] = useState<string | null>(
    null,
  );

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<MovementFormInput>({
    resolver: zodResolver(movementFormSchema),
    defaultValues: defaultValuesFor(movement),
  });

  const type = watch("type") as MovementType;
  const accountId = watch("accountId");
  const categoryId = watch("categoryId");

  // Valores por defecto sensatos (solo al crear): última cuenta usada y
  // "Sin categorizar" (FR-002, US1 Acceptance Scenario 3).
  useEffect(() => {
    if (isEditMode) return;
    if (!accountId && spendingAccounts && spendingAccounts.length > 0) {
      const lastUsed = getLastUsedAccountId();
      const fallback =
        spendingAccounts.find((a) => a.id === lastUsed) ?? spendingAccounts[0];
      if (fallback) setValue("accountId", fallback.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spendingAccounts, isEditMode]);

  useEffect(() => {
    if (isEditMode) return;
    if (!categoryId && categories && categories.length > 0) {
      const fallback = categories.find((c) => c.name === "Sin categorizar");
      if (fallback) setValue("categoryId", fallback.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categories, type, isEditMode]);

  const onSubmit = handleSubmit(async (raw) => {
    const values = movementFormSchema.parse(raw);
    setNegativeBalanceWarning(null);

    if (isEditMode && movement) {
      await updateMovement.mutateAsync(
        { id: movement.id, values },
        {
          onSuccess: () => {
            showToast({ variant: "success", title: "Movimiento actualizado" });
            onDone?.();
          },
          onError: () => {
            showToast({
              variant: "error",
              title: "No se pudo actualizar el movimiento",
              description: "Revisa tu conexión e inténtalo de nuevo.",
            });
          },
        },
      );
      return;
    }

    await createMovement.mutateAsync(values, {
      onSuccess: () => {
        setLastUsedAccountId(values.accountId);

        const previousBalance = balances?.find(
          (b) => b.accountId === values.accountId,
        )?.balanceCents;
        const delta = values.type === "income" ? values.amount : -values.amount;
        const projectedBalance = (previousBalance ?? 0) + delta;

        if (values.type === "expense" && projectedBalance < 0) {
          setNegativeBalanceWarning("Guardado. Esta cuenta quedó en saldo negativo.");
        } else {
          showToast({ variant: "success", title: "Movimiento guardado" });
        }

        reset({
          type: values.type,
          amount: "",
          occurredOn: todayIsoDate(),
          categoryId: "",
          accountId: values.accountId,
          note: "",
        });
        onDone?.();
      },
      onError: () => {
        showToast({
          variant: "error",
          title: "No se pudo guardar el movimiento",
          description:
            "Revisa tu conexión e inténtalo de nuevo. Tus datos no se perdieron.",
        });
      },
    });
  });

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-2">
        <Button
          type="button"
          variant={type === "expense" ? "default" : "outline"}
          onClick={() => setValue("type", "expense", { shouldValidate: true })}
        >
          Gasto
        </Button>
        <Button
          type="button"
          variant={type === "income" ? "default" : "outline"}
          onClick={() => setValue("type", "income", { shouldValidate: true })}
        >
          Ingreso
        </Button>
      </div>

      <div>
        <Label htmlFor="amount">Monto</Label>
        <Input
          id="amount"
          inputMode="decimal"
          autoFocus
          placeholder="0"
          {...register("amount")}
        />
        {errors.amount ? (
          <p className="mt-1 text-sm text-destructive">{errors.amount.message}</p>
        ) : null}
      </div>

      <div>
        <Label>Categoría</Label>
        <CategoryPicker
          type={type}
          value={categoryId}
          onChange={(id) => setValue("categoryId", id, { shouldValidate: true })}
        />
        {errors.categoryId ? (
          <p className="mt-1 text-sm text-destructive">{errors.categoryId.message}</p>
        ) : null}
      </div>

      <div>
        <Label>Cuenta</Label>
        <Select
          value={accountId}
          onValueChange={(value) =>
            setValue("accountId", value, { shouldValidate: true })
          }
        >
          <SelectTrigger aria-label="Cuenta">
            <SelectValue placeholder="Elige una cuenta" />
          </SelectTrigger>
          <SelectContent>
            {spendingAccounts?.map((account) => (
              <SelectItem key={account.id} value={account.id}>
                {account.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {errors.accountId ? (
          <p className="mt-1 text-sm text-destructive">{errors.accountId.message}</p>
        ) : null}
      </div>

      <div>
        <Label htmlFor="occurredOn">Fecha</Label>
        <Input id="occurredOn" type="date" {...register("occurredOn")} />
        {errors.occurredOn ? (
          <p className="mt-1 text-sm text-destructive">{errors.occurredOn.message}</p>
        ) : null}
      </div>

      <div>
        <Label htmlFor="note">Nota (opcional)</Label>
        <Input id="note" {...register("note")} />
      </div>

      {negativeBalanceWarning ? (
        <p className="rounded-md bg-warning/15 p-3 text-sm text-warning" role="alert">
          {negativeBalanceWarning}
        </p>
      ) : null}

      <Button type="submit" disabled={isSubmitting} size="lg">
        {isSubmitting ? "Guardando…" : isEditMode ? "Guardar cambios" : "Guardar"}
      </Button>
    </form>
  );
}
