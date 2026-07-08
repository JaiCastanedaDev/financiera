# Migración de backend: Supabase → Node/Express + Neon

**Fecha:** 2026-07-08
**Estado:** Diseño aprobado, pendiente de plan de implementación

## Contexto

El proyecto (`financiera`) es una SPA React + Vite que hoy usa Supabase como
backend único: Postgres, Auth y Row Level Security, accedido directamente desde
el cliente vía `@supabase/supabase-js`. Este cambio reemplaza ese backend por
uno propio (Node/Express) y una base de datos Neon Postgres, manteniendo el
frontend en el mismo repo/despliegue de Vercel.

Este cambio requirió enmendar `.specify/memory/constitution.md` (v1.0.0 →
v2.0.0), ya que los Artículos III y IV originales prohibían explícitamente un
backend propio y exigían RLS multiusuario. Ver el Sync Impact Report al inicio
de ese archivo para el detalle de la enmienda.

## Decisiones clave

- **Un solo usuario.** No hay sistema de registro/login multiusuario. Se
  elimina toda noción de `user_id` / RLS del modelo de datos.
- **Protección por API key compartida**, no por autenticación de usuario. El
  backend exige un header `x-api-key` validado contra `API_SECRET` (variable
  de entorno solo del servidor, nunca embebida en el build del frontend). El
  frontend pide la contraseña una vez y la guarda en `localStorage`.
- **Backend como funciones serverless de Vercel**, no como servicio aparte.
  Un único proyecto/despliegue para frontend + backend.
- **Drizzle ORM** sobre `@neondatabase/serverless` para acceso a datos, con
  migraciones versionadas vía `drizzle-kit`.
- **Sin datos que migrar**: el proyecto no tiene datos reales en producción
  hoy, así que no hace falta un script de migración de datos Supabase → Neon.

## Arquitectura

```
api/
├── index.ts              # entry point serverless (exporta la app Express)
├── app.ts                # configura Express: middlewares, rutas
├── middleware/
│   └── requireApiKey.ts  # compara x-api-key con process.env.API_SECRET
├── db/
│   ├── client.ts          # conexión Drizzle + Neon
│   └── schema.ts          # tablas Drizzle (accounts, categories, movements)
├── routes/
│   ├── accounts.ts        # GET, POST
│   ├── categories.ts      # GET, POST
│   ├── movements.ts       # GET (con filtros), POST, PUT, DELETE
│   └── summary.ts         # GET /balances, GET /totals, GET /category-breakdown
└── lib/
    └── validation.ts       # reusa/adapta los schemas Zod de src/features/*/schema.ts
```

- `requireApiKey` corre antes que cualquier ruta bajo `/api`.
- Los schemas Zod que ya existen en `src/features/movements/schema.ts` y
  `categories/schema.ts` se mueven a un lugar compartido (p. ej.
  `src/shared/schemas/`) importado tanto por el frontend como por `api/`.
- Manejo de errores: middleware de error Express estándar — errores de
  validación Zod → 400; violaciones de constraint de Postgres (p. ej. cuenta
  no es `spending`) → 400/422; el resto → 500.

## Modelo de datos (Drizzle)

Basado en las migraciones actuales de `supabase/migrations/000{1,2,3}`, sin
`user_id`:

- **`accounts`**: `id, name, type ('spending'|'savings'), manual_balance_cents,
  created_at`. Check: `type <> 'savings' OR manual_balance_cents IS NOT NULL`.
- **`categories`**: `id, name, applies_to ('income'|'expense'|'both'),
  created_at`. Seed de las 8 categorías predefinidas (`Sin categorizar`,
  `Salario`, etc.) igual que hoy, sin distinción sistema/usuario.
- **`movements`**: `id, account_id, category_id, type, amount_cents,
  occurred_on, note, created_at, updated_at`. Checks: `amount_cents > 0`,
  `char_length(note) <= 280`. `updated_at` se actualiza en el backend al
  hacer `UPDATE` (no vía trigger SQL).
- La regla "un movimiento solo puede referenciar una cuenta `spending`" se
  valida en el backend (endpoint de creación/edición) en vez de con un
  trigger de Postgres.
- Las vistas `account_balances`, `category_totals` y la función
  `period_totals` de `supabase/migrations/0005_balance_views.sql` se
  reimplementan como queries de Drizzle dentro de `api/routes/summary.ts`,
  no como vistas SQL — para mantener esa lógica junto al resto del código de
  negocio en TypeScript.
- Se elimina `supabase/migrations/0004_rls_policies.sql` sin equivalente (no
  aplica sin multiusuario).

## Cambios en el frontend

- **Elimina:** `src/lib/supabaseClient.ts`, `src/lib/authSession.ts`,
  `src/types/database.types.ts`, dependencia `@supabase/supabase-js`.
- **Nuevo `src/lib/apiClient.ts`:** wrapper de `fetch` con base `/api`, añade
  header `x-api-key` desde el valor guardado en `localStorage`, parsea
  errores JSON de forma consistente.
- **`AuthGuard.tsx`** se simplifica a un gate de contraseña: sin key en
  `localStorage` → muestra un input de contraseña; al enviarla, hace una
  request de prueba (`GET /api/accounts`); 200 → guarda la key y renderiza
  `children`; 401 → muestra error y vuelve a pedirla.
- **Hooks de datos** (`useMovements`, `useAccounts`, `useCategories`,
  `useCreateMovement`, `useUpdateMovement`, `useDeleteMovement`,
  `useCreateCategory`, `useAccountBalances`, `usePeriodTotals`,
  `useCategoryBreakdown`): cambian su `queryFn`/`mutationFn` de
  `supabase.from(...)` a `apiClient.get/post/put/delete(...)`; mismas
  `queryKey` de TanStack Query, sin cambios en los componentes que las
  consumen.

## Configuración y despliegue

- **`vercel.json`** (nuevo): rewrite `/api/(.*)` hacia la función serverless
  de Express; el resto (`/(.*)` → `/index.html`) para el SPA routing de
  React Router.
- **Variables de entorno:**
  - `DATABASE_URL` — connection string de Neon (solo backend).
  - `API_SECRET` — contraseña de acceso (solo backend).
  - Se eliminan `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`.
- **Migraciones:** se elimina la carpeta `supabase/` completa
  (`config.toml`, `migrations/`). Se añade `drizzle/migrations/` generado por
  `drizzle-kit` a partir de `api/db/schema.ts`.
- **`package.json`:** se agregan `express`, `drizzle-orm`,
  `@neondatabase/serverless`, `drizzle-kit` (dev); se quita
  `@supabase/supabase-js`. Nuevo script `db:migrate`.
- **`README.md`:** se actualiza "Requisitos previos" / "Puesta en marcha"
  para reflejar Neon + `API_SECRET` en vez de Supabase.

## Verificación

No hay suite de tests automatizada en el repo (Artículo VII de la
constitución: calidad sin pruebas unitarias). Puertas de calidad:

1. `npm run typecheck` y `npm run lint` sin errores (frontend y backend).
2. Verificar manualmente que ninguna ruta de `/api` responde sin un
   `x-api-key` válido (probar sin header y con header incorrecto → 401).
3. Actualizar y ejecutar
   `specs/002-income-expense-management/quickstart.md` con los nuevos pasos
   de setup (Neon + `API_SECRET` en vez de Supabase Auth), corriendo el flujo
   completo localmente (`npm run dev` + backend Express local) antes de dar
   la migración por completa.

## Fuera de alcance

- Multiusuario, registro/login de usuarios.
- Migración de datos reales (no existen datos de producción hoy).
- Cualquier funcionalidad nueva de producto; este cambio es puramente de
  infraestructura/backend.
