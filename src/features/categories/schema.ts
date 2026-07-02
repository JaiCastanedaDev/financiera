import { z } from "zod";

export const categoryFormSchema = z.object({
  name: z
    .string()
    .min(1, "Ingresa un nombre")
    .max(40, "El nombre no puede superar 40 caracteres"),
  appliesTo: z.enum(["income", "expense", "both"], {
    required_error: "Elige a qué tipo de movimiento aplica",
  }),
});

export type CategoryFormValues = z.infer<typeof categoryFormSchema>;
