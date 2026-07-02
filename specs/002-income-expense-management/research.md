# Research: Gestión de Ingresos y Gastos con Categorías y Balances

**Fase 0** — Todas las incógnitas del Technical Context quedan resueltas abajo. No quedan marcadores `NEEDS CLARIFICATION`.

## 1. Representación y cálculo del dinero como enteros

**Decision**: Todo importe se almacena en Postgres como `bigint` en la unidad mínima (centavos). En TypeScript se manipula como `number` entero (seguro hasta 2^53, más que suficiente para finanzas personales) en toda la capa de datos y lógica; la conversión a formato decimal ("$ 12.345,00") ocurre únicamente en componentes de presentación, mediante un helper centralizado (`lib/money.ts`).

**Rationale**: Cumple el Artículo II (NO NEGOCIABLE) de la constitución. Evita errores de redondeo de coma flotante en sumas repetidas (SC-004, SC-009, FR-019). Centralizar la conversión evita que la lógica de presentación se filtre a los cálculos.

**Alternatives considered**:
- Librerías de dinero tipo `dinero.js` — rechazada por Artículo I (dependencia adicional innecesaria cuando enteros + un helper de formato resuelven el problema completo).
- `numeric`/`decimal` en Postgres — rechazada porque el Artículo II exige explícitamente enteros (`bigint`), no tipos de coma fija arbitraria.

## 2. Cálculo de balances y totales (exactitud + reflejo inmediato)

**Decision**: Los balances por cuenta (`account_balances`) y los totales por categoría (`category_totals`) se calculan mediante **vistas SQL** en Postgres, expuestas vía PostgREST. Los totales por periodo arbitrario (FR-013) se calculan mediante una **función RPC** `period_totals(p_start, p_end)` (`SECURITY INVOKER`, filtrada por `auth.uid()`), ya que PostgREST no ofrece una sintaxis estable de agregación por rango de fechas equivalente a una vista fija — ver `data-model.md` para la definición SQL exacta (decisión resuelta, ya no ambigua). Tras cada mutación (crear/editar/eliminar movimiento), el cliente invalida las queries de TanStack Query relacionadas (`movements`, `account_balances`, `category_totals`, `period_totals`) para que la UI se refresque con datos recalculados en el servidor, sin mantener sumas duplicadas en el cliente.

**Rationale**: Garantiza que la suma sea siempre exacta (una sola fuente de verdad, calculada en la BD sobre enteros) y que se refleje "de inmediato" (FR-010, SC-009) sin necesidad de lógica de agregación duplicada en el cliente. Evita el riesgo de balances desincronizados prohibido por el Artículo II.

**Alternatives considered**:
- Agregar en el cliente sumando el array de movimientos ya cargado — rechazada: duplica la lógica de negocio en el cliente, es más fácil que diverja del cálculo real, y no escala bien si el usuario tiene muchos movimientos (obliga a traer todo el histórico).
- Guardar un campo `balance` en `accounts` actualizado por trigger — rechazada por el Artículo II: un balance "de solo lectura derivado" (vista) es más simple y no introduce riesgo de desincronización que un campo cacheado; no hay necesidad de rendimiento que lo justifique en el volumen esperado (Scale/Scope).

## 3. Row Level Security (RLS) y aislamiento entre usuarios

**Decision**: Las tablas `accounts`, `categories` y `movements` incluyen `user_id uuid references auth.users not null` (excepto categorías predefinidas del sistema, ver punto 4). Política RLS estándar en cada tabla: `USING (auth.uid() = user_id)` y `WITH CHECK (auth.uid() = user_id)` para `SELECT`, `INSERT`, `UPDATE`, `DELETE`. Las vistas de balance heredan RLS de las tablas subyacentes (vistas simples, no `SECURITY DEFINER`).

**Rationale**: Cumple el Artículo III (NO NEGOCIABLE) y satisface directamente FR-016 y SC-007 (aislamiento verificable entre usuarios). Usar vistas no-`SECURITY DEFINER` asegura que hereden las mismas políticas RLS de las tablas base, sin necesidad de replicar la lógica de autorización.

**Alternatives considered**:
- Filtrar por `user_id` solo en las queries del cliente — rechazada: es una barrera de UX, no de seguridad; el Artículo III exige que la garantía viva en la base de datos.

## 4. Modelo de categorías (predefinidas + personalizadas)

**Decision**: Tabla única `categories` con `user_id uuid null` (null = categoría predefinida del sistema, visible para todos los usuarios autenticados en modo solo-lectura) y `applies_to text check (applies_to in ('income','expense','both'))`. Política RLS de lectura: `USING (user_id IS NULL OR auth.uid() = user_id)`. Política de escritura (`INSERT`/`UPDATE`/`DELETE`): `USING (auth.uid() = user_id)` — el usuario nunca puede modificar categorías del sistema. Las categorías predefinidas se insertan vía migración (seed), no desde el cliente.

**Rationale**: Resuelve FR-011/FR-012 (categorías apropiadas por tipo + categorías propias) con un solo modelo de datos simple, evitando dos tablas paralelas (Artículo I).

**Alternatives considered**:
- Dos tablas (`system_categories`, `user_categories`) — rechazada: añade una unión/`UNION` en cada consulta de selector de categoría sin beneficio real sobre una columna nullable + RLS condicional.

## 5. PWA e instalabilidad en móvil

**Decision**: `vite-plugin-pwa` con estrategia `generateSW` (Workbox) para cachear el app shell (JS/CSS/HTML/íconos) y permitir instalación ("Add to Home Screen") con `manifest.webmanifest` (nombre, íconos, `display: standalone`, `theme_color`). Las llamadas a Supabase (datos) **no** se cachean para lectura/escritura offline en este MVP — solo se cachean assets estáticos. Sin service worker de sincronización en segundo plano.

**Rationale**: Satisface el requisito explícito de PWA para celular (FR-018, SC-008) con la solución estándar del ecosistema Vite, sin construir infraestructura de sincronización offline no solicitada por la spec (Artículo I). El registro de movimientos requiere red, lo cual es aceptable porque no hay ningún requisito ni criterio de éxito que exija funcionamiento sin conexión.

**Alternatives considered**:
- Cola de mutaciones offline con sincronización diferida (background sync) — rechazada: complejidad significativa (resolución de conflictos, reintentos, UI de estado "pendiente de sincronizar") no solicitada ni requerida por ningún criterio de éxito de la spec.

## 6. Formularios: React Hook Form + Zod, entrada de monto

**Decision**: Un esquema Zod por entidad (`movementSchema`, `categorySchema`) es la única fuente de verdad de validación, reusado en el formulario (`zodResolver`) y antes de enviar a Supabase. El campo de monto se captura como texto/decimal amigable para el usuario (p. ej. "12345,50") y se transforma con Zod (`.transform`) a entero de centavos (`1234550`) antes de guardar; rechaza monto ≤ 0 o no numérico (FR-003) con mensaje de error asociado al campo.

**Rationale**: Cumple el Artículo V (validación de punta a punta con Zod) y FR-003/FR-019 (rechazo de montos inválidos, exactitud). Mantener la transformación en el esquema Zod (no dispersa en handlers) evita duplicar la regla de conversión.

**Alternatives considered**: N/A — patrón estándar del stack ya definido por la constitución.

## 8. Unificación del modelo de cuentas con `001-daily-expense-tracker`

**Decision**: `accounts` gana una columna `type` (`'spending' | 'savings'`, default `'spending'`) y `manual_balance_cents` (nullable, obligatoria solo si `type = 'savings'`). Esta funcionalidad (`002`) solo opera movimientos y balances derivados sobre cuentas `spending`; las cuentas `savings` (y la edición de su saldo manual) pertenecen al alcance de `001-daily-expense-tracker`, pero comparten la misma tabla. Un trigger en `movements` impide asociar un movimiento a una cuenta `savings`.

**Rationale**: `001-daily-expense-tracker` ya definió "Cuenta" con `tipo` (gasto/ahorro) y saldo manual para ahorro (FR-016 de esa spec). Si `002` creaba `accounts` sin esa columna y con saldo 100% derivado, ambas features quedarían con modelos de datos incompatibles sobre la misma entidad — exactamente la "lógica paralela y duplicada" que la constitución prohíbe en su sección "Restricciones de Arquitectura y Datos". Unificar ahora evita una migración destructiva más adelante. Decisión tomada con el usuario antes de generar las migraciones (Fase 2/Foundational).

**Alternatives considered**:
- Tabla `accounts` separada por feature (`spending_accounts` vs. `savings_accounts`) — rechazada: es precisamente la duplicación que la constitución prohíbe, y complica el balance general agregado.
- Dejar `002` sin `type` y reconciliar después — rechazada: implica una migración de esquema destructiva sobre datos ya en producción una vez `001` se implemente.

## 7. Desglose por categoría (Recharts)

**Decision**: `CategoryBreakdownChart` (gráfico de barras o dona, según densidad de categorías) consume la vista `category_totals` (Fase 1) ya agregada en centavos por el servidor; el componente convierte a valor decimal solo para el eje/etiqueta, usando el helper de `lib/money.ts`.

**Rationale**: Satisface FR-015 sin lógica de agregación adicional en el cliente, reutilizando la decisión del punto 2.

**Alternatives considered**: Librerías de gráficos alternativas — descartadas porque Recharts ya está fijado por la constitución (Stack Tecnológico Obligatorio).
