# Financiera

Administrador financiero personal: registro rápido de ingresos y gastos, categorización de movimientos, y totales/balances por cuenta, pensado para usarse a diario desde el celular.

## Stack

- **Frontend**: React 18 + Vite + TypeScript (`strict`)
- **Backend**: [Supabase](https://supabase.com) (Postgres + Auth + Row Level Security) — sin servidor propio
- **Datos/servidor**: `@supabase/supabase-js` + TanStack Query
- **Formularios**: React Hook Form + Zod
- **UI**: Tailwind CSS + componentes estilo shadcn/ui (Radix UI)
- **Gráficas**: Recharts
- **PWA**: `vite-plugin-pwa` (instalable en celular, cachea el app shell)

Las decisiones de arquitectura y las restricciones del proyecto están documentadas en [`.specify/memory/constitution.md`](.specify/memory/constitution.md).

## Requisitos previos

- Node.js 20+
- Un proyecto de [Supabase](https://supabase.com) (cloud o local con el [Supabase CLI](https://supabase.com/docs/guides/cli))

## Puesta en marcha

```bash
npm install
cp .env.local.example .env.local
```

Completa `.env.local` con las credenciales de tu proyecto Supabase:

```
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_ANON_KEY=tu-anon-key
```

Aplica las migraciones (`supabase/migrations/`) contra tu proyecto, en orden, usando el SQL Editor de Supabase Studio o el Supabase CLI (`supabase db push`).

```bash
npm run dev
```

## Scripts

| Comando | Descripción |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Type-check (`tsc --noEmit`) + build de producción |
| `npm run preview` | Sirve el build de producción localmente |
| `npm run lint` | ESLint |
| `npm run format` | Verifica formato con Prettier |
| `npm run typecheck` | Solo `tsc --noEmit` |

## Estructura del proyecto

```text
src/
├── routes/          # Páginas (Movimientos, Resumen, Categorías) y layout
├── features/         # Código por funcionalidad (movements, accounts, categories, summary)
│   └── */{components,hooks}
├── components/       # Componentes compartidos (EmptyState, LoadingState, ui/)
├── lib/              # Cliente de Supabase, TanStack Query, helpers de dinero, sesión
└── types/            # Tipos generados del esquema de Supabase

supabase/
└── migrations/       # Esquema de base de datos versionado (tablas, RLS, vistas, RPC)
```

## Datos y dinero

Todo importe monetario se almacena y calcula como **entero en centavos** (`bigint` en Postgres), nunca en coma flotante — ver `src/lib/money.ts` y el Artículo II de la constitución. Los balances de cuenta se derivan de los movimientos (o, para cuentas de ahorro, de un saldo mantenido manualmente); nunca se guardan de forma desincronizada.

Cada tabla de datos de usuario tiene Row Level Security habilitada: un usuario solo puede leer y escribir sus propios datos.

## Documentación de la funcionalidad

Las especificaciones, plan técnico, modelo de datos y guía de validación manual de la funcionalidad actual viven en [`specs/002-income-expense-management/`](specs/002-income-expense-management/):

- [`spec.md`](specs/002-income-expense-management/spec.md) — especificación funcional
- [`plan.md`](specs/002-income-expense-management/plan.md) — plan técnico
- [`data-model.md`](specs/002-income-expense-management/data-model.md) — modelo de datos
- [`quickstart.md`](specs/002-income-expense-management/quickstart.md) — guía de validación manual (incluye estado de verificación pendiente)
