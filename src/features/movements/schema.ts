import { z } from "zod";
import { parseAmountToCents } from "@/lib/money";

// El monto se captura como texto decimal amigable y se transforma a un
// entero de centavos aquí mismo (única fuente de verdad de validación,
// reusada tanto al crear como al editar — Artículo V, FR-003).
export const movementFormSchema = z.object({
  type: z.enum(["income", "expense"], {
    required_error: "Elige si es un ingreso o un gasto",
  }),
  amount: z
    .string()
    .min(1, "Ingresa un monto")
    .transform((value, ctx) => {
      const cents = parseAmountToCents(value);
      if (cents === null) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Ingresa un monto mayor a cero",
        });
        return z.NEVER;
      }
      return cents;
    }),
  categoryId: z.string().uuid("Elige una categoría"),
  accountId: z.string().uuid("Elige una cuenta"),
  occurredOn: z.string().min(1, "Elige una fecha"),
  note: z.string().max(280, "La nota no puede superar 280 caracteres").optional(),
});

export type MovementFormInput = z.input<typeof movementFormSchema>;
export type MovementFormValues = z.output<typeof movementFormSchema>;
