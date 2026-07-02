# Implementation Plan: Gestión de Ingresos y Gastos con Categorías y Balances

**Branch**: `002-income-expense-management` | **Date**: 2026-07-02 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/002-income-expense-management/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command. See `.specify/templates/plan-template.md` for the execution workflow.

## Summary

Los usuarios necesitan crear, ver, editar y eliminar sus ingresos y gastos, categorizarlos, y consultar totales y balances por cuenta y generales, con registro rápido, datos exactos, aislamiento estricto por usuario y uso completo desde el celular. Enfoque técnico: SPA en React 18 + Vite + TypeScript estricto, con Supabase (Postgres + Auth + RLS) como único backend. El dinero se almacena y calcula siempre como enteros (centavos, `bigint`); los balances se derivan de los movimientos mediante vistas SQL (nunca se guardan de forma desincronizada). La app es instalable como PWA para uso cómodo en celular. Formularios con React Hook Form + Zod, estado de servidor con TanStack Query (invalidación de caché para reflejar cambios de inmediato), UI con Tailwind + shadcn/ui, gráficas de desglose por categoría con Recharts.

## Technical Context

**Language/Version**: TypeScript 5.x en modo `strict`, sobre Node.js 20+ para tooling (Vite).

**Primary Dependencies**: React 18, Vite, `@supabase/supabase-js`, TanStack Query (React Query), React Hook Form + Zod, Tailwind CSS + shadcn/ui, Recharts, date-fns, `vite-plugin-pwa` (generación de manifest y service worker para instalabilidad).

**Storage**: Supabase Postgres. Montos en `bigint` (centavos). Sin backend propio: la lógica de agregación (balances, totales) vive en vistas SQL de Postgres, consultadas vía PostgREST/`supabase-js`.

**Testing**: Sin pruebas unitarias automatizadas (Artículo VII de la constitución). Puertas de calidad: `tsc --noEmit`, ESLint, Prettier, verificación manual de RLS (aislamiento entre usuarios) y `quickstart.md` de validación manual con casos límite (saldo negativo, edición de movimientos antiguos, exactitud de totales).

**Target Platform**: Navegador web responsive, uso principal en celular; instalable como Progressive Web App (PWA) para una experiencia tipo app nativa. También usable en escritorio.

**Project Type**: Aplicación web de un solo proyecto frontend (sin backend propio), conforme a la restricción de simplicidad estructural de la constitución. Supabase es el backend gestionado.

**Performance Goals**: Registrar un movimiento en menos de 10s (SC-001); editar/eliminar en menos de 15s (SC-003); totales y balances reflejando cambios en menos de 2s tras crear/editar/eliminar (SC-009); vista de resumen legible en menos de 5s (SC-005).

**Constraints**: Todo importe monetario se representa y calcula como entero en centavos (`bigint` en BD, `number` entero o `bigint` en TypeScript según el punto de la app — nunca `float`/`double`) conforme al Artículo II de la constitución. RLS habilitado en todas las tablas de datos de usuario (Artículo III). La PWA cachea el app shell (assets estáticos) para carga rápida e instalabilidad; **no** se implementa cola de escritura offline ni sincronización diferida en este MVP — las mutaciones de datos (crear/editar/eliminar movimiento) requieren conexión de red, ya que no fue solicitado explícitamente y añadiría complejidad significativa (Artículo I: Simplicidad Primero).

**Scale/Scope**: Uso personal por usuario individual; volumen esperado del orden de cientos a pocos miles de movimientos por usuario. No se diseña para escala multiusuario masiva ni finanzas compartidas (ver Assumptions de spec.md).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Artículo | Requisito | Cumplimiento en este plan |
|---|---|---|
| I — Simplicidad Primero | Sin abstracciones "por si acaso"; un solo proyecto frontend + Supabase | PASS. Un único proyecto Vite/React; sin backend propio, sin monorepo, sin capas de repositorio genéricas. Sin cola offline (ver Constraints). |
| II — Integridad de Datos Monetarios (NO NEGOCIABLE) | Montos en `bigint` (centavos); sin `float`/`double`; balances derivados o transaccionalmente consistentes | PASS. `movements.amount_cents bigint`; balances calculados mediante vistas SQL (`SUM` sobre enteros), nunca almacenados de forma desincronizada. Conversión a decimal solo en la capa de presentación. |
| III — Seguridad y Privacidad por Defecto (NO NEGOCIABLE) | RLS en todas las tablas de usuario; sin `service_role key` en cliente; sin datos sensibles en logs | PASS. RLS con `auth.uid() = user_id` en `accounts`, `categories` (filas propias) y `movements`. Solo se usa `anon key` en el cliente. Validación en cliente (Zod) + restricciones de BD (`check`, `not null`, FKs). |
| IV — Supabase como Backend Único | Sin servidor propio; operaciones atómicas multi-tabla como RPC | PASS. No hay operaciones multi-tabla atómicas en esta funcionalidad (no hay transferencias entre cuentas); los balances son de solo lectura vía vistas SQL, no requieren RPC. CRUD de movimientos es una operación de una sola tabla vía `supabase-js`. |
| V — Type-Safety de Punta a Punta | `strict: true`; sin `any`; validación con Zod; formularios con RHF + Zod | PASS. Tipos de tablas generados con `supabase gen types typescript`; esquemas Zod para movimientos y categorías; formularios con React Hook Form + Zod. |
| VI — Experiencia Orientada al Hábito Diario | Registro rápido y de baja fricción; responsive/móvil; estados de carga/vacío/error explícitos | PASS. Flujo de registro de 4 interacciones o menos (FR-002, SC-002); diseño mobile-first con Tailwind + shadcn/ui; estados vacíos y de carga explícitos (FR-017). |
| VII — Calidad sin Pruebas Unitarias | `tsc`/ESLint/Prettier sin errores; RLS verificada manualmente; quickstart con casos límite | PASS. Ver `quickstart.md` (Fase 1) con casos de saldo negativo, edición de movimientos antiguos, exactitud de totales y aislamiento entre usuarios. |

**Resultado**: Sin violaciones. No se requiere la tabla de Complexity Tracking.

## Project Structure

### Documentation (this feature)

```text
specs/002-income-expense-management/
├── plan.md              # This file (/speckit-plan command output)
├── research.md          # Phase 0 output (/speckit-plan command)
├── data-model.md         # Phase 1 output (/speckit-plan command)
├── quickstart.md         # Phase 1 output (/speckit-plan command)
├── contracts/            # Phase 1 output (/speckit-plan command)
│   └── data-access.md
└── tasks.md              # Phase 2 output (/speckit-tasks command - NOT created by /speckit-plan)
```

### Source Code (repository root)

```text
public/
├── manifest.webmanifest   # generado/gestionado por vite-plugin-pwa
└── icons/                 # íconos PWA (varios tamaños)

src/
├── main.tsx
├── App.tsx
├── routes/                        # páginas de nivel superior (React Router)
│   ├── MovementsPage.tsx          # listado + acceso a crear/editar (Historias 1 y 2)
│   ├── SummaryPage.tsx            # totales y balances (Historia 4)
│   └── CategoriesPage.tsx         # gestión de categorías propias (Historia 3)
├── features/
│   ├── movements/
│   │   ├── components/            # MovementForm, MovementList, MovementListItem
│   │   ├── hooks/                 # useMovements, useCreateMovement, useUpdateMovement, useDeleteMovement
│   │   └── schema.ts              # esquema Zod de movimiento (monto entero en centavos)
│   ├── accounts/
│   │   ├── components/            # AccountBalanceBadge (indicador de saldo negativo)
│   │   └── hooks/                 # useAccounts, useAccountBalances
│   ├── categories/
│   │   ├── components/            # CategoryPicker, CategoryForm
│   │   └── hooks/                 # useCategories, useCreateCategory
│   └── summary/
│       ├── components/            # TotalsCard, BalanceByAccount, CategoryBreakdownChart (Recharts)
│       └── hooks/                 # usePeriodTotals, useCategoryBreakdown
├── components/                    # componentes UI compartidos (shadcn/ui wrappers, EmptyState, LoadingState)
├── lib/
│   ├── supabaseClient.ts
│   ├── queryClient.ts             # configuración TanStack Query
│   └── money.ts                   # helpers de conversión centavos <-> presentación decimal
├── types/
│   └── database.types.ts          # tipos generados por `supabase gen types typescript`
└── styles/
    └── index.css                  # entrada de Tailwind

supabase/
├── config.toml
└── migrations/
    ├── 0001_accounts.sql
    ├── 0002_categories.sql
    ├── 0003_movements.sql
    ├── 0004_rls_policies.sql
    └── 0005_balance_views.sql

index.html
vite.config.ts                     # incluye plugin PWA (manifest + service worker)
tailwind.config.ts
tsconfig.json
package.json
```

**Structure Decision**: Proyecto único de frontend (Vite + React + TypeScript) en la raíz del repositorio, sin backend propio, conforme al Artículo IV de la constitución. La lógica de agregación (balances, totales) vive en `supabase/migrations/` como vistas SQL versionadas, no en código de aplicación ni en un servicio intermedio. Se organiza el código de `src/` por *feature* (movements, accounts, categories, summary) en vez de por capa técnica, para mantener cada historia de usuario cohesionada y evitar abstracciones compartidas prematuras (Artículo I).

## Complexity Tracking

*No aplica: el Constitution Check no reportó violaciones.*
