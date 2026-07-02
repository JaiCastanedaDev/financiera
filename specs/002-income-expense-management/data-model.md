# Data Model: Gestión de Ingresos y Gastos con Categorías y Balances

Deriva las entidades descritas en `spec.md` (sección Key Entities) hacia un esquema Postgres concreto. Todas las tablas de usuario cumplen el Artículo III (RLS obligatorio) y el Artículo II (montos en `bigint`).

## Entidades

### `accounts`

Representa una cuenta donde el usuario tiene dinero. Modelo **unificado** con `001-daily-expense-tracker` (misma tabla `accounts`, sin lógica paralela y duplicada, conforme a la sección "Restricciones de Arquitectura y Datos" de la constitución).

| Campo | Tipo | Reglas |
|---|---|---|
| `id` | `uuid` (PK, default `gen_random_uuid()`) | |
| `user_id` | `uuid` (FK → `auth.users.id`) | `not null` |
| `name` | `text` | `not null`, longitud 1–60 |
| `type` | `text` | `not null default 'spending'`, `check (type in ('spending','savings'))` |
| `manual_balance_cents` | `bigint` | nullable; `check (type <> 'savings' or manual_balance_cents is not null)` — obligatorio solo para cuentas `savings` |
| `created_at` | `timestamptz` | `not null default now()` |

**Nota (Artículo II)**: El saldo mostrado al usuario nunca se almacena de forma calculada y desincronizada — o se deriva de los movimientos (`type = 'spending'`, vía la vista `account_balances`), o se mantiene mediante una columna explícita con restricción (`type = 'savings'`, vía `manual_balance_cents`). Esta funcionalidad (`002`) solo lee/escribe movimientos sobre cuentas `spending`; la edición de `manual_balance_cents` en cuentas `savings` es responsabilidad de `001-daily-expense-tracker` y está fuera de alcance aquí.

**Restricción de integridad referencial**: `movements.account_id` DEBE referenciar únicamente cuentas con `type = 'spending'`. Como una `check constraint` no puede validar una columna de otra tabla, esto se aplica mediante un trigger `BEFORE INSERT OR UPDATE` en `movements` (ver migración `0003_movements.sql`) que rechaza la operación si la cuenta referenciada no es `spending`.

### `categories`

Clasificación de un movimiento. Combina categorías del sistema (predefinidas, compartidas) y categorías propias del usuario.

| Campo | Tipo | Reglas |
|---|---|---|
| `id` | `uuid` (PK, default `gen_random_uuid()`) | |
| `user_id` | `uuid` (FK → `auth.users.id`), **nullable** | `null` = categoría predefinida del sistema (solo lectura para todos); no-null = categoría propia del usuario |
| `name` | `text` | `not null`, longitud 1–40 |
| `applies_to` | `text` | `not null`, `check (applies_to in ('income','expense','both'))` |
| `created_at` | `timestamptz` | `not null default now()` |

### `movements`

Representa un ingreso o un gasto (entidad "Movimiento" de la spec).

| Campo | Tipo | Reglas |
|---|---|---|
| `id` | `uuid` (PK, default `gen_random_uuid()`) | |
| `user_id` | `uuid` (FK → `auth.users.id`) | `not null` |
| `account_id` | `uuid` (FK → `accounts.id`) | `not null` |
| `category_id` | `uuid` (FK → `categories.id`) | `not null` |
| `type` | `text` | `not null`, `check (type in ('income','expense'))` |
| `amount_cents` | `bigint` | `not null`, `check (amount_cents > 0)` — el signo lo determina `type`, nunca el monto |
| `occurred_on` | `date` | `not null default current_date` — fecha del movimiento (puede ser pasada) |
| `note` | `text` | nullable, longitud máx. 280 |
| `created_at` | `timestamptz` | `not null default now()` |
| `updated_at` | `timestamptz` | `not null default now()`, actualizado por trigger en cada `UPDATE` |

**Validación cruzada** (a nivel de aplicación, respaldada por FK): `account_id` y `category_id` DEBEN pertenecer al mismo `user_id` que el movimiento — se garantiza porque RLS impide referenciar filas de `accounts`/`categories` ajenas al insertar/actualizar (el `INSERT`/`UPDATE` fallaría si el usuario intentara usar una cuenta o categoría que no le pertenece y no es predefinida).

### Vistas derivadas (solo lectura)

#### `account_balances`

Balance por cuenta. Para cuentas `spending`, se deriva de `movements`; para cuentas `savings`, se usa directamente `manual_balance_cents`. Una fila por cuenta del usuario autenticado (incluye cuentas `spending` sin movimientos con balance 0).

```sql
select
  a.id            as account_id,
  a.user_id,
  a.name,
  a.type,
  case
    when a.type = 'savings' then a.manual_balance_cents
    else coalesce(sum(case when m.type = 'income'  then m.amount_cents
                            when m.type = 'expense' then -m.amount_cents
                            else 0 end), 0)
  end::bigint as balance_cents
from accounts a
left join movements m on m.account_id = a.id and a.type = 'spending'
group by a.id, a.user_id, a.name, a.type, a.manual_balance_cents;
```

Usada para: FR-006/FR-007 (detectar y mostrar saldo negativo, solo aplica a `spending`), FR-014 (balance por cuenta, ambos tipos). El balance general agregado (FR-014) DEBE sumar únicamente las filas `type = 'spending'`, ya que el balance de `savings` no participa en ingresos/gastos.

#### `period_totals(p_start date, p_end date)` — función RPC

Totales de ingresos/gastos para un rango de fechas, expuestos como función de Postgres (`SECURITY INVOKER`, respeta RLS vía `auth.uid()`) en vez de depender de la sintaxis de agregación de PostgREST:

```sql
create or replace function period_totals(p_start date, p_end date)
returns table (income_cents bigint, expense_cents bigint)
language sql
security invoker
stable
as $$
  select
    coalesce(sum(amount_cents) filter (where type = 'income'), 0)::bigint,
    coalesce(sum(amount_cents) filter (where type = 'expense'), 0)::bigint
  from movements
  where user_id = auth.uid()
    and occurred_on between p_start and p_end;
$$;
```

Invocada por el cliente vía `supabase.rpc('period_totals', { p_start, p_end })`. El balance del periodo se calcula en el cliente como `income_cents - expense_cents` usando los helpers de `lib/money.ts` (sin nueva suma sobre coma flotante). Usada para FR-013 (totales de ingresos/gastos/balance del periodo consultado; por defecto, mes calendario en curso).

#### `category_totals`

Totales agrupados por categoría (para el desglose de FR-015).

```sql
select
  m.user_id,
  m.category_id,
  c.name as category_name,
  m.type,
  date_trunc('month', m.occurred_on)::date as period_month,
  sum(m.amount_cents)::bigint as total_cents
from movements m
join categories c on c.id = m.category_id
group by m.user_id, m.category_id, c.name, m.type, date_trunc('month', m.occurred_on);
```

## Relaciones

- `accounts (1) ──< (N) movements`
- `categories (1) ──< (N) movements`
- `auth.users (1) ──< (N) accounts, categories (propias), movements`

## Reglas de validación (resumen, ver también `spec.md` → Requirements)

- Monto siempre entero positivo en centavos; el signo aplicado (ingreso suma, gasto resta) se determina por `type`, nunca se almacena un monto negativo (FR-003, Artículo II).
- Un movimiento sin cuenta/categoría explícita al crear usa los valores por defecto de UX (última cuenta usada, categoría "Sin categorizar") — **la aplicación** resuelve el default antes de enviar el `INSERT`; la tabla siempre exige `account_id`/`category_id` no nulos (FR-002).
- Eliminar un movimiento es una eliminación física (`DELETE`), sin papelera (ver Assumptions de `spec.md`).
- Editar un movimiento no tiene restricción de antigüedad (FR-008); `updated_at` registra la última edición.
- Una cuenta puede quedar con `balance_cents` negativo en `account_balances`; esto es válido y esperado (FR-006).

## Row Level Security (aplica a `accounts`, `categories`, `movements`)

Patrón estándar (detalle completo en `contracts/data-access.md` y en las migraciones de Fase 2):

- `accounts`, `movements`: `USING (auth.uid() = user_id)` / `WITH CHECK (auth.uid() = user_id)` en todas las operaciones.
- `categories`: lectura `USING (user_id IS NULL OR auth.uid() = user_id)`; escritura (`INSERT`/`UPDATE`/`DELETE`) `USING (auth.uid() = user_id)` (nunca sobre filas con `user_id is null`).
- Vistas `account_balances`, `category_totals`: sin `SECURITY DEFINER`, heredan RLS de las tablas base — un usuario solo ve filas derivadas de sus propios `movements`/`accounts`.
- Función `period_totals`: `SECURITY INVOKER` (no `DEFINER`), filtra explícitamente por `auth.uid()` en su cuerpo — un usuario solo puede obtener sus propios totales, sin importar los parámetros de fecha que envíe.

### Categorías predefinidas (seed)

La migración de `categories` DEBE incluir, como mínimo, una categoría de sistema `applies_to = 'both'` llamada **"Sin categorizar"** — es el valor por defecto usado por el flujo de registro rápido (FR-002, Historia 1, Acceptance Scenario 3) cuando el usuario no elige categoría explícitamente. El resto de categorías predefinidas (salario, comida, transporte, entretenimiento, servicios, etc.) se siembran según las Assumptions de `spec.md`.

## Estados / transiciones

`movements` no tiene una máquina de estados explícita: cada fila existe (creada), puede mutar sus campos (editada) o dejar de existir (eliminada). No hay estados intermedios (borrador, pendiente, etc.) en el alcance de esta funcionalidad.
