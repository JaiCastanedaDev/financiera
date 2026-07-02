---

description: "Task list template for feature implementation"
---

# Tasks: Gestión de Ingresos y Gastos con Categorías y Balances

**Input**: Design documents from `/specs/002-income-expense-management/`

**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/, quickstart.md

**Tests**: Sin tareas de pruebas automatizadas — el proyecto no usa pruebas unitarias (Artículo VII de la constitución); la calidad se valida con `tsc`/ESLint/Prettier, verificación manual de RLS y `quickstart.md` (ver Fase de Polish).

**Organization**: Las tareas están agrupadas por historia de usuario para permitir implementación y prueba independiente de cada una.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Puede ejecutarse en paralelo (archivos distintos, sin dependencias pendientes)
- **[Story]**: Historia de usuario a la que pertenece la tarea (US1, US2, US3, US4)
- Se incluyen rutas de archivo exactas en cada descripción

## Path Conventions

Proyecto único (sin backend propio, ver `plan.md` → Project Structure): `src/` en la raíz para el frontend, `supabase/migrations/` para el esquema de base de datos.

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Inicialización del proyecto Vite + React + TypeScript y herramientas base

- [X] T001 Crear el andamiaje del proyecto Vite + React + TypeScript en la raíz del repo (`package.json`, `tsconfig.json` con `strict: true`, `vite.config.ts`, `index.html`, `src/main.tsx`, `src/App.tsx`)
- [X] T002 [P] Instalar y declarar dependencias core en `package.json` (`react-router-dom`, `@supabase/supabase-js`, `@tanstack/react-query`, `react-hook-form`, `zod`, `@hookform/resolvers`, `date-fns`, `recharts`)
- [X] T003 [P] Configurar Tailwind CSS + shadcn/ui (`tailwind.config.ts`, `src/styles/index.css`, inicialización de shadcn/ui)
- [X] T004 [P] Configurar ESLint + Prettier con reglas estrictas de TypeScript (`.eslintrc.cjs`, `.prettierrc`)
- [X] T005 [P] Configurar `vite-plugin-pwa` en `vite.config.ts` (manifest con nombre, íconos, `display: standalone`, `theme_color`; estrategia `generateSW` cacheando solo el app shell, sin cola offline de datos, per `research.md` §5)
- [X] T006 [P] Inicializar configuración de Supabase (`supabase/config.toml`) y plantilla de entorno `.env.local.example` (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Esquema de base de datos, cliente de datos y utilidades compartidas que todas las historias necesitan

**⚠️ CRITICAL**: Ninguna historia de usuario puede implementarse hasta completar esta fase

- [X] T007 [P] Migración `supabase/migrations/0001_accounts.sql` — tabla `accounts` (`id`, `user_id`, `name`, `type` `'spending'|'savings'` default `'spending'`, `manual_balance_cents` bigint nullable con `check (type <> 'savings' or manual_balance_cents is not null)`, `created_at`) per `data-model.md` (modelo unificado con `001-daily-expense-tracker`)
- [X] T008 [P] Migración `supabase/migrations/0002_categories.sql` — tabla `categories` (`id`, `user_id` nullable, `name`, `applies_to`, `created_at`) + seed de categorías predefinidas del sistema (`user_id = null`), incluyendo obligatoriamente **"Sin categorizar"** (`applies_to = 'both'`) como fallback usado por FR-002/Historia 1 Escenario 3, además de salario/comida/transporte/entretenimiento/servicios per `research.md` §4
- [X] T009 Migración `supabase/migrations/0003_movements.sql` — tabla `movements` (`id`, `user_id`, `account_id`, `category_id`, `type`, `amount_cents bigint check > 0`, `occurred_on`, `note`, `created_at`, `updated_at` + trigger de `updated_at`) **+ trigger `BEFORE INSERT OR UPDATE` que rechaza el movimiento si la cuenta referenciada tiene `type <> 'spending'`** per `data-model.md` (depende de T007, T008)
- [X] T010 Migración `supabase/migrations/0004_rls_policies.sql` — habilitar RLS y políticas `auth.uid() = user_id` en `accounts`/`movements`, y política condicional (`user_id IS NULL OR auth.uid() = user_id` en lectura; `auth.uid() = user_id` en escritura) en `categories` per `contracts/data-access.md` (depende de T007, T008, T009)
- [X] T011 Migración `supabase/migrations/0005_balance_views.sql` — vista `account_balances` (derivada de `movements` para `type = 'spending'`, o `manual_balance_cents` para `type = 'savings'`), vista `category_totals`, y función RPC `period_totals(p_start date, p_end date)` (`SECURITY INVOKER`, filtrada por `auth.uid()`) — ninguna usa `SECURITY DEFINER`, todas heredan/respetan RLS — per `data-model.md` (depende de T007, T009)
- [X] T012 Generar tipos TypeScript del esquema (`supabase gen types typescript`) hacia `src/types/database.types.ts` (depende de T007–T011 aplicadas)
- [X] T013 [P] Crear cliente de Supabase en `src/lib/supabaseClient.ts`
- [X] T014 [P] Configurar `QueryClient` de TanStack Query y su provider en `src/lib/queryClient.ts`, integrado en `src/App.tsx`
- [X] T015 [P] Crear helpers de dinero (conversión centavos ⇄ presentación decimal, formato de moneda) en `src/lib/money.ts` per `research.md` §1
- [X] T016 Crear estructura de rutas y layout de navegación (`MovementsPage`, `SummaryPage`, `CategoriesPage` como placeholders) en `src/routes/` y `src/App.tsx` (depende de T014 — ambas tareas escriben `src/App.tsx`, ejecutar en secuencia, no en paralelo)
- [X] T017 Implementar sesión de autenticación mínima de Supabase y guard de ruta en `src/lib/authSession.ts` y `src/routes/AuthGuard.tsx` (UI de login/registro fuera de alcance de esta funcionalidad; asume usuarios de prueba ya provisionados per `quickstart.md`) (depende de T013)
- [X] T018 [P] Crear componentes compartidos `EmptyState` y `LoadingState` en `src/components/`
- [X] T019 [P] Crear hook `useAccounts` (listar cuentas propias) en `src/features/accounts/hooks/useAccounts.ts` (depende de T012, T013)
- [X] T020 [P] Crear hook `useAccountBalances` (consulta a la vista `account_balances`) en `src/features/accounts/hooks/useAccountBalances.ts` (depende de T011, T012, T013)
- [X] T021 [P] Crear hook `useCategories` (categorías predefinidas + propias, filtrables por `applies_to`) en `src/features/categories/hooks/useCategories.ts` (depende de T012, T013)

**Checkpoint**: Fundación lista — la implementación de historias de usuario puede comenzar

---

## Phase 3: User Story 1 - Registrar un ingreso o gasto rápidamente (Priority: P1) 🎯 MVP

**Goal**: Crear un movimiento (ingreso o gasto) con monto, tipo, categoría y cuenta en pocos pasos, con validación estricta y advertencia inmediata si un gasto deja una cuenta en negativo.

**Independent Test**: Abrir el flujo de registro, crear un ingreso y un gasto por separado, verificar que quedan guardados con los datos correctos; provocar un saldo negativo y verificar que se guarda con advertencia visible; intentar guardar con monto inválido y verificar el rechazo.

### Implementation for User Story 1

- [X] T022 [P] [US1] Crear esquema Zod de movimiento (`type`, `amount` con transformación a `amount_cents` entero > 0, `category_id`, `account_id`, `occurred_on`, `note` opcional) en `src/features/movements/schema.ts`
- [X] T023 [P] [US1] Crear componente `AccountBalanceBadge` (indicador visual de saldo negativo) en `src/features/accounts/components/AccountBalanceBadge.tsx` (depende de T020)
- [X] T024 [US1] Crear hook de mutación `useCreateMovement` (insert en `movements` + invalidación de queries `movements`, `account_balances`, `category_totals`) en `src/features/movements/hooks/useCreateMovement.ts` (depende de T022)
- [X] T025 [US1] Construir componente `CategoryPicker` (categorías filtradas por `applies_to` según el tipo elegido) en `src/features/categories/components/CategoryPicker.tsx` (depende de T021)
- [X] T026 [US1] Construir componente `MovementForm` (selector de tipo, monto, `CategoryPicker`, selector de cuenta filtrado a `type = 'spending'`, valores por defecto: fecha = hoy, cuenta = última usada) en `src/features/movements/components/MovementForm.tsx` (depende de T022, T024, T025, T019)
- [X] T027 [US1] Implementar validación en línea de campos (monto ≤ 0, no numérico, campos requeridos) con `zodResolver` en `MovementForm` (depende de T022, T026)
- [X] T028 [US1] Implementar confirmación visual inmediata de guardado y advertencia de saldo negativo tras registrar un gasto en `src/features/movements/components/MovementForm.tsx` (depende de T023, T024, T026)
- [X] T029 [US1] Crear hook `useLastUsedAccount` (persistencia local de la última cuenta usada como valor por defecto) en `src/features/movements/hooks/useLastUsedAccount.ts` (depende de T024)
- [X] T030 [US1] Integrar el punto de entrada de registro rápido (acción "Registrar movimiento") en `src/routes/MovementsPage.tsx` (depende de T026)

**Checkpoint**: La Historia de Usuario 1 debe funcionar de forma completa e independiente

---

## Phase 4: User Story 2 - Ver, editar y eliminar movimientos existentes (Priority: P1)

**Goal**: Listar los movimientos propios y permitir editarlos o eliminarlos sin límite de antigüedad, recalculando totales y balances de inmediato.

**Independent Test**: Crear un movimiento, editar uno o más de sus campos y verificar que el cambio se refleje en el detalle y en los totales; eliminarlo y verificar que desaparece de listados y cálculos.

### Implementation for User Story 2

- [X] T031 [P] [US2] Crear hook `useMovements` (listado propio, ordenado por fecha descendente, filtrable) en `src/features/movements/hooks/useMovements.ts`
- [X] T032 [P] [US2] Crear hook de mutación `useUpdateMovement` (update + invalidación de queries `movements`, `account_balances`, `category_totals`) en `src/features/movements/hooks/useUpdateMovement.ts` (depende de T022)
- [X] T033 [P] [US2] Crear hook de mutación `useDeleteMovement` (delete + invalidación de las mismas queries) en `src/features/movements/hooks/useDeleteMovement.ts`
- [X] T034 [US2] Construir componentes `MovementList` y `MovementListItem` (monto, tipo, categoría, cuenta, fecha) en `src/features/movements/components/MovementList.tsx` y `MovementListItem.tsx` (depende de T031)
- [X] T035 [US2] Habilitar edición reutilizando `MovementForm` en modo edición, precargado con los valores del movimiento seleccionado, sin restricción de antigüedad, incluyendo confirmación visual inmediata de guardado exitoso (FR-004) en `src/features/movements/components/MovementForm.tsx` (depende de T026, T032)
- [X] T036 [US2] Agregar acción de eliminación con diálogo de confirmación previa (shadcn/ui `AlertDialog`) y confirmación visual inmediata tras eliminar con éxito (FR-004) en `src/features/movements/components/MovementListItem.tsx` (depende de T033, T034)
- [X] T037 [US2] Integrar `MovementList` en `src/routes/MovementsPage.tsx` con estados de carga y vacío (depende de T034, T018)
- [X] T038 [US2] Confirmar que la edición reutiliza la misma validación Zod de creación (rechazo de monto 0/negativo/inválido) en `src/features/movements/components/MovementForm.tsx` (depende de T022, T035)

**Checkpoint**: Las Historias de Usuario 1 y 2 deben funcionar juntas de forma independiente

---

## Phase 5: User Story 3 - Categorizar movimientos (Priority: P2)

**Goal**: Elegir categorías apropiadas al tipo de movimiento, crear categorías propias, y ver el desglose de movimientos por categoría.

**Independent Test**: Crear movimientos con distintas categorías, crear una categoría propia y usarla de inmediato, y verificar que otro usuario no la ve; consultar el desglose por categoría.

### Implementation for User Story 3

- [X] T039 [P] [US3] Crear esquema Zod de categoría (`name`, `applies_to`) en `src/features/categories/schema.ts`
- [X] T040 [P] [US3] Crear hook de mutación `useCreateCategory` (insert de categoría propia + invalidación de la query `categories`) en `src/features/categories/hooks/useCreateCategory.ts` (depende de T039)
- [X] T041 [US3] Construir componente `CategoryForm` (crear categoría propia) en `src/features/categories/components/CategoryForm.tsx` (depende de T039, T040)
- [X] T042 [US3] Extender `CategoryPicker` con opción de "crear categoría nueva" en línea en `src/features/categories/components/CategoryPicker.tsx` (depende de T025, T041)
- [X] T043 [P] [US3] Crear hook `useCategoryBreakdown` (consulta a la vista `category_totals`, filtrable por periodo y tipo) en `src/features/summary/hooks/useCategoryBreakdown.ts` (depende de T011, T012, T013)
- [X] T044 [US3] Construir componente `CategoryBreakdownChart` (Recharts, desglose de ingresos/gastos por categoría) en `src/features/summary/components/CategoryBreakdownChart.tsx` (depende de T043, T015)
- [X] T045 [US3] Integrar gestión de categorías propias en `src/routes/CategoriesPage.tsx` (depende de T041)

**Checkpoint**: Las Historias de Usuario 1, 2 y 3 deben funcionar de forma independiente

---

## Phase 6: User Story 4 - Ver totales y balances (Priority: P1)

**Goal**: Mostrar el total de ingresos, gastos y balance de un periodo, el balance por cuenta y el balance general agregado, reflejando cambios de inmediato.

**Independent Test**: Cargar un conjunto conocido de movimientos y verificar que los totales y el balance mostrado coincidan exactamente con la suma esperada; verificar que la suma de balances por cuenta iguale al balance general.

### Implementation for User Story 4

- [X] T046 [P] [US4] Crear hook `usePeriodTotals` (invoca la función RPC `period_totals(p_start, p_end)`, por defecto con el rango del mes calendario en curso) en `src/features/summary/hooks/usePeriodTotals.ts` (depende de T011, T012, T013)
- [X] T047 [US4] Construir componente `TotalsCard` (total ingresos, total gastos, balance del periodo) en `src/features/summary/components/TotalsCard.tsx` (depende de T046, T015)
- [X] T048 [US4] Construir componente `BalanceByAccount` (balance por cuenta reutilizando `AccountBalanceBadge` de T023 para el indicador de saldo negativo, distinguiendo cuentas `spending`/`savings`, + balance general agregado de cuentas `spending`) en `src/features/summary/components/BalanceByAccount.tsx` (depende de T020, T023, T015)
- [X] T049 [US4] Integrar `TotalsCard`, `BalanceByAccount` y `CategoryBreakdownChart` en `src/routes/SummaryPage.tsx` con estados de carga y vacío (depende de T047, T048, T044, T018)
- [X] T050 [US4] Verificar y ajustar la invalidación de queries de TanStack Query para que los totales y balances se reflejen en menos de 2s tras crear/editar/eliminar un movimiento, revisando `useCreateMovement`, `useUpdateMovement`, `useDeleteMovement` y `usePeriodTotals` (depende de T024, T032, T033, T046)

**Checkpoint**: Las cuatro historias de usuario deben funcionar de forma independiente

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Mejoras que afectan a todas las historias y puertas de calidad finales (Artículo VII)

- [X] T051 [P] Pasada de diseño responsive/móvil (breakpoints de Tailwind, controles usables a una mano) en `src/routes/` y `src/features/**/components/`
- [X] T052 [P] Verificar manualmente el aislamiento RLS entre usuarios (Escenario 6 de `quickstart.md`: dos usuarios, sin acceso cruzado en `accounts`, `categories`, `movements`) y documentar el resultado
- [X] T053 Ejecutar `tsc --noEmit`, ESLint y Prettier en todo el proyecto y corregir todos los errores
- [X] T054 [P] Verificar que ningún monto ni identificador financiero sensible se registre en la consola del navegador en build de producción
- [X] T055 Ejecutar la validación completa de `quickstart.md` (Escenarios 1–8) y registrar los resultados

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: Sin dependencias — puede iniciar de inmediato
- **Foundational (Phase 2)**: Depende de que Setup esté completo — BLOQUEA todas las historias de usuario
- **User Stories (Phase 3–6)**: Todas dependen de que Foundational esté completo
  - Pueden avanzar en paralelo (si hay más de una persona) o secuencialmente en orden de prioridad (US1 → US2 → US4 → US3, o US1 → US2 → US3 → US4 según prioridad de negocio)
- **Polish (Phase 7)**: Depende de que las historias deseadas estén completas

### User Story Dependencies

- **US1 (P1 — Registrar)**: Puede iniciar tras Foundational. Sin dependencia de otras historias; usa únicamente categorías predefinidas (seed de T008), no requiere US3.
- **US2 (P1 — Ver/editar/eliminar)**: Puede iniciar tras Foundational. Reutiliza `MovementForm` de US1 en modo edición (T035 depende de T026), pero el listado, la mutación de edición/eliminación y sus estados son independientes y comprobables por sí solos.
- **US3 (P2 — Categorizar)**: Puede iniciar tras Foundational. Extiende `CategoryPicker` de US1 (T042 depende de T025) para agregar creación de categorías propias; US1 y US2 ya son plenamente funcionales sin US3 gracias a las categorías predefinidas.
- **US4 (P1 — Totales y balances)**: Puede iniciar tras Foundational. Usa `useAccountBalances` (T020, Foundational) y `CategoryBreakdownChart` (T044, US3) para el desglose; los totales de periodo y balance por cuenta son verificables aunque US3 no esté completa (el desglose por categoría simplemente mostrará una sola categoría "Sin categorizar" si US3 no se ha implementado).

### Within Each User Story

- Esquemas Zod antes que hooks de mutación
- Hooks antes que componentes que los consumen
- Componentes antes que su integración en las páginas de `src/routes/`
- Historia completa y comprobable antes de pasar a la siguiente en la estrategia de entrega incremental

### Parallel Opportunities

- Todas las tareas de Setup marcadas [P] (T002–T006) pueden ejecutarse en paralelo tras T001
- En Foundational: T007/T008 en paralelo; luego T013, T015, T018 en paralelo (T014 y T016 son secuenciales entre sí por compartir `src/App.tsx`); luego T019–T021 en paralelo
- Tras completar Foundational, las cuatro historias de usuario pueden trabajarse en paralelo si hay capacidad de equipo
- Dentro de cada historia, las tareas marcadas [P] (archivos distintos, sin dependencia pendiente) pueden ejecutarse en paralelo

---

## Parallel Example: User Story 1

```bash
# Tras completar Foundational, lanzar en paralelo:
Task: "Crear esquema Zod de movimiento en src/features/movements/schema.ts"
Task: "Crear componente AccountBalanceBadge en src/features/accounts/components/AccountBalanceBadge.tsx"
```

## Parallel Example: User Story 2

```bash
Task: "Crear hook useMovements en src/features/movements/hooks/useMovements.ts"
Task: "Crear hook useUpdateMovement en src/features/movements/hooks/useUpdateMovement.ts"
Task: "Crear hook useDeleteMovement en src/features/movements/hooks/useDeleteMovement.ts"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Completar Fase 1: Setup
2. Completar Fase 2: Foundational (CRÍTICO — bloquea todas las historias)
3. Completar Fase 3: User Story 1
4. **DETENER Y VALIDAR**: probar la Historia 1 de forma independiente (registrar ingresos y gastos, ver la advertencia de saldo negativo)
5. Desplegar/demostrar si está listo

### Incremental Delivery

1. Completar Setup + Foundational → base lista
2. Agregar US1 (Registrar) → validar de forma independiente → Demo (MVP)
3. Agregar US2 (Ver/editar/eliminar) → validar → Demo
4. Agregar US4 (Totales y balances) → validar (usa categorías predefinidas de Foundational) → Demo
5. Agregar US3 (Categorizar — creación de categorías propias + desglose) → validar → Demo
6. Ejecutar Fase 7 (Polish) — incluye `quickstart.md` completo antes de considerar la funcionalidad terminada

### Parallel Team Strategy

Con más de una persona:

1. El equipo completa Setup + Foundational en conjunto
2. Una vez lista la base:
   - Persona A: US1 (Registrar)
   - Persona B: US2 (Ver/editar/eliminar) — coordina con A en `MovementForm.tsx` (T026/T035 comparten archivo)
   - Persona C: US4 (Totales y balances)
   - Persona D: US3 (Categorizar) — coordina con A en `CategoryPicker.tsx` (T025/T042 comparten archivo)
3. Las historias se integran de forma independiente sobre la base común

---

## Notes

- [P] = archivos distintos, sin dependencias pendientes
- La etiqueta [Story] mapea cada tarea a su historia de usuario para trazabilidad
- `MovementForm.tsx` y `CategoryPicker.tsx` son compartidos entre historias (US1↔US2 y US1↔US3 respectivamente); al trabajar en paralelo, coordinar cambios sobre estos dos archivos para evitar conflictos
- Sin pruebas automatizadas por decisión de la constitución (Artículo VII); la Fase 7 concentra las puertas de calidad manuales
- Confirmar cada checkpoint de historia antes de avanzar a la siguiente en entrega incremental
