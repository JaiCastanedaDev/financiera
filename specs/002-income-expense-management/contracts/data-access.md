# Data Access Contract: Gestión de Ingresos y Gastos

No hay una API REST/GraphQL propia (Artículo IV: Supabase como backend único). El "contrato" expuesto al frontend es el conjunto de tablas/vistas de Postgres accedidas vía PostgREST (`supabase-js`), con RLS como capa de autorización. Este documento fija esa interfaz para que la implementación (Fase 2) y el frontend concuerden.

## Convenciones generales

- Todas las operaciones requieren una sesión autenticada (`supabase.auth`); sin sesión, RLS deniega toda fila.
- Los montos viajan siempre como enteros (`amount_cents`, `balance_cents`, `total_cents`); el cliente nunca envía ni recibe decimales de Supabase.
- Los errores de Postgres (violación de `check`, FK, RLS) se propagan como `PostgrestError`; el cliente los traduce a mensajes de usuario (FR-003, edge case de error de red/servidor).

## `movements`

| Operación | Descripción | Autorización |
|---|---|---|
| `select` | Listar movimientos propios, opcionalmente filtrados por rango de `occurred_on`, `account_id`, `category_id`, `type` | RLS: solo filas del usuario autenticado |
| `insert` | Crear un movimiento (Historia 1) — requiere `account_id`, `category_id`, `type`, `amount_cents > 0`, `occurred_on` | RLS: `user_id` debe igualar `auth.uid()`; FK exige que `account_id`/`category_id` pertenezcan al usuario o sean categoría del sistema |
| `update` | Editar cualquier campo de un movimiento propio (Historia 2), sin límite de antigüedad | RLS: solo filas propias |
| `delete` | Eliminar un movimiento propio (definitivo, Historia 2) | RLS: solo filas propias |

**Validación de entrada (cliente, Zod, antes de tocar la red)**: `amount_cents` entero > 0, `type` en `('income','expense')`, `occurred_on` fecha válida, `note` ≤ 280 caracteres. Ver `data-model.md` para las restricciones equivalentes en BD (segunda barrera, Artículo III).

## `accounts`

Tabla unificada con `001-daily-expense-tracker` (`type`: `spending` | `savings`). Esta funcionalidad (`002`) solo lee y opera movimientos contra cuentas `spending`.

| Operación | Descripción | Autorización |
|---|---|---|
| `select` | Listar cuentas propias (ambos tipos, para mostrar balance general); el selector de cuenta al crear/editar un movimiento se filtra a `type = 'spending'` | RLS: solo filas del usuario |
| `insert` / `update` / `delete` de cuentas `spending` | Gestión de cuentas de gasto (soporte para Historia 1; la creación/edición detallada de cuentas puede vivir en una funcionalidad de soporte separada) | RLS: solo filas del usuario |
| `update` de `manual_balance_cents` en cuentas `savings` | Fuera de alcance de `002` — pertenece a `001-daily-expense-tracker` | RLS: solo filas del usuario (la restricción de alcance es de producto, no de base de datos) |

## `categories`

| Operación | Descripción | Autorización |
|---|---|---|
| `select` | Listar categorías visibles: predefinidas (`user_id is null`) + propias | RLS: `user_id IS NULL OR auth.uid() = user_id` |
| `insert` | Crear categoría propia (Historia 3) | RLS: `user_id` debe igualar `auth.uid()` (no se puede insertar con `user_id null`) |
| `update` / `delete` | Solo sobre categorías propias; las predefinidas son inmutables desde el cliente | RLS: `auth.uid() = user_id` (las filas con `user_id null` nunca cumplen esta condición) |

## `account_balances` (vista, solo lectura)

| Operación | Descripción | Autorización |
|---|---|---|
| `select` | Balance actual (`balance_cents`) por cuenta propia, incluidas cuentas con saldo negativo | Heredado de RLS de `accounts`/`movements` |

Consumido por: indicador de saldo negativo (FR-006/FR-007), balance por cuenta (FR-014).

## `category_totals` (vista, solo lectura)

| Operación | Descripción | Autorización |
|---|---|---|
| `select` | Totales (`total_cents`) agrupados por categoría, tipo y mes, filtrable por rango | Heredado de RLS de `movements` |

Consumido por: desglose por categoría (FR-015).

## Totales de periodo (FR-013)

Función RPC `period_totals(p_start date, p_end date)` (ver `data-model.md`), invocada vía `supabase.rpc('period_totals', { p_start, p_end })`. `SECURITY INVOKER`, filtra por `auth.uid()` internamente. Por defecto el cliente la invoca con el rango del mes calendario en curso (ver Assumptions de `spec.md`).

## Fuera de alcance de este contrato

- Transferencias entre cuentas, ajustes manuales de saldo: no existen en esta funcionalidad (el saldo es 100% derivado de `movements`).
- Autenticación (login/registro): se asume provista por Supabase Auth, fuera del alcance de esta spec.
