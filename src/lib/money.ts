// Toda cantidad se transporta y calcula como entero en centavos (bigint en
// BD, number entero en TS). La conversión a decimal ocurre únicamente aquí,
// en el último momento posible, para la capa de presentación (Artículo II).

const CURRENCY_FORMATTER = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  maximumFractionDigits: 0,
});

/** Convierte centavos enteros a un string formateado como moneda. */
export function formatCents(cents: number): string {
  return CURRENCY_FORMATTER.format(cents / 100);
}

/**
 * Convierte una entrada de usuario (texto decimal, p. ej. "12345,50" o
 * "12345.50") a un entero de centavos. Retorna null si la entrada no es un
 * número válido o no es positiva.
 */
export function parseAmountToCents(input: string): number | null {
  const normalized = input.trim().replace(/\./g, "").replace(",", ".");
  if (normalized === "") return null;

  const value = Number(normalized);
  if (!Number.isFinite(value) || value <= 0) return null;

  return Math.round(value * 100);
}

/** Convierte centavos enteros a un string decimal editable en un input. */
export function centsToInputValue(cents: number): string {
  return (cents / 100).toFixed(2);
}
