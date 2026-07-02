# Quickstart: Validación Manual — Gestión de Ingresos y Gastos

Guía de validación manual (Artículo VII: sin pruebas unitarias, la calidad se garantiza con esta validación estructurada + `tsc`/ESLint/Prettier + verificación de RLS). Ejecutar con dos usuarios de prueba (`Usuario A`, `Usuario B`) para poder validar aislamiento de datos.

## Prerrequisitos

1. Proyecto Supabase configurado con las migraciones de `supabase/migrations/` aplicadas (tablas `accounts`, `categories`, `movements`, vistas `account_balances`, `category_totals`, políticas RLS, seed de categorías predefinidas).
2. Dos usuarios de prueba creados en Supabase Auth (`usuarioA@test.com`, `usuarioB@test.com`), cada uno con al menos una cuenta (`accounts`) creada.
3. App corriendo localmente: `npm install && npm run dev`, apuntando al proyecto Supabase de prueba (`.env.local` con `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`).
4. Sesión iniciada como `Usuario A` en una pestaña/navegador, y como `Usuario B` en otra (o sesión incógnito) para las pruebas de aislamiento.

## Escenario 1 — Registrar un ingreso y un gasto (Historia 1, FR-001–FR-004)

1. Como `Usuario A`, abrir el flujo de registro, elegir tipo "Gasto", ingresar monto (p. ej. `50.000`), elegir categoría "Comida", confirmar.
2. **Esperado**: confirmación inmediata visible; el movimiento aparece en el listado con la fecha de hoy.
3. Repetir eligiendo tipo "Ingreso", categoría "Salario", monto `1.500.000`.
4. **Esperado**: ambos movimientos (ingreso y gasto) coexisten en el listado, cada uno con su tipo correcto.
5. Intentar registrar un gasto con monto `0` y luego con `-100`.
6. **Esperado**: el sistema rechaza ambos intentos con un mensaje de error claro (FR-003); ningún movimiento inválido queda guardado.

## Escenario 2 — Saldo negativo al registrar un gasto (FR-006, FR-007)

1. Verificar el saldo actual de una cuenta de `Usuario A` en la vista de balances (debe ser menor al monto que se va a gastar).
2. Registrar un gasto en esa cuenta por un monto mayor al saldo disponible.
3. **Esperado**: el gasto se guarda con éxito (no se bloquea); la vista de balances muestra esa cuenta con saldo negativo y una advertencia visible; el indicador de saldo negativo sigue visible al recargar la app (no es solo un toast momentáneo).

## Escenario 3 — Ver, editar y eliminar movimientos (Historia 2, FR-005, FR-008–FR-010)

1. Como `Usuario A`, abrir el listado de movimientos y localizar el gasto de "Comida" del Escenario 1.
2. Editar su monto a `60.000` y su categoría a "Entretenimiento".
3. **Esperado**: el cambio se guarda; el listado y los totales/balances (Escenario 4) reflejan el nuevo monto y categoría de inmediato (sin recargar manualmente).
4. Cambiar la fecha del movimiento a un mes anterior.
5. **Esperado**: el movimiento desaparece de los totales del mes actual y aparece en los del mes al que se movió.
6. Eliminar el movimiento de "Ingreso" del Escenario 1, confirmando el diálogo de borrado.
7. **Esperado**: el movimiento desaparece del listado y de todos los totales/balances asociados.
8. Intentar editar un movimiento dejando el monto en `0`.
9. **Esperado**: rechazado con el mismo mensaje de validación usado al crear.

## Escenario 4 — Totales y balances exactos (Historia 4, FR-013–FR-015, SC-004)

1. Como `Usuario A`, con un conjunto conocido de movimientos (registrar manualmente 2–3 ingresos y 2–3 gastos de montos conocidos, en al menos dos categorías distintas), abrir la vista de resumen.
2. Calcular manualmente el total de ingresos, total de gastos y balance esperado (ingresos − gastos).
3. **Esperado**: los valores mostrados en la vista de resumen coinciden exactamente (al centavo) con el cálculo manual.
4. Abrir el desglose por categoría.
5. **Esperado**: la suma de los montos por categoría coincide con el total general del tipo correspondiente.
6. Verificar el balance por cuenta individual frente al balance general agregado.
7. **Esperado**: la suma de los balances de todas las cuentas coincide con el balance general mostrado.

## Escenario 5 — Categorías (Historia 3, FR-011, FR-012)

1. Al crear un movimiento, abrir el selector de categoría.
2. **Esperado**: se listan categorías predefinidas apropiadas para el tipo elegido (ingreso o gasto).
3. Crear una categoría propia nueva (p. ej. "Mascotas", tipo "gasto") desde el flujo de registro o desde la gestión de categorías.
4. **Esperado**: la nueva categoría queda disponible de inmediato para categorizar movimientos.
5. Como `Usuario B`, abrir su propio selector de categorías.
6. **Esperado**: `Usuario B` ve las categorías predefinidas del sistema, pero **no** ve la categoría "Mascotas" creada por `Usuario A`.

## Escenario 6 — Aislamiento entre usuarios (FR-016, SC-007) — crítico, no omitir

1. Como `Usuario A`, anotar el `id` de uno de sus movimientos (inspeccionando la respuesta de red o la BD de prueba).
2. Como `Usuario B` (sesión distinta), intentar consultar, editar o eliminar ese movimiento por `id` (por ejemplo, ejecutando la llamada equivalente contra la API de Supabase con la sesión de `Usuario B`).
3. **Esperado**: la operación no retorna ni modifica ningún dato (0 filas afectadas), como si el movimiento no existiera — nunca un error que revele su existencia.
4. Repetir el mismo chequeo para `accounts` y para una categoría propia de `Usuario A`.
5. **Esperado**: mismo resultado — cero acceso cruzado en las tres tablas.
6. Verificar directamente en el panel de Supabase (o `psql`) que las políticas RLS están **habilitadas** (`ENABLE ROW LEVEL SECURITY`) en `accounts`, `categories` y `movements`, no solo definidas.

## Escenario 7 — Mobile y PWA (FR-018, SC-008)

1. Abrir la app en un navegador móvil real o en modo de emulación de dispositivo (viewport angosto, ~360–390px).
2. Recorrer los Escenarios 1, 3 y 4 completos desde esa vista.
3. **Esperado**: todos los controles son usables con una sola mano, sin scroll horizontal, sin elementos cortados.
4. Verificar que el navegador ofrece "Agregar a pantalla de inicio" / "Instalar app" y que, tras instalarla, abre en modo standalone (sin la barra de navegación del navegador).

## Escenario 8 — Estados vacíos y de carga (FR-017)

1. Con un usuario nuevo sin movimientos, abrir el listado de movimientos y la vista de resumen.
2. **Esperado**: se muestra un estado vacío explícito ("aún no tienes movimientos"), nunca una pantalla en blanco o una cifra ambigua (p. ej. "$0" sin contexto).
3. Simular una conexión lenta (throttling en devtools) al cargar el listado.
4. **Esperado**: se muestra un estado de carga explícito mientras se resuelve la petición.

## Puertas de calidad adicionales (antes de dar por completa la funcionalidad)

- `tsc --noEmit` sin errores.
- ESLint y Prettier sin errores.
- Ningún monto ni identificador financiero sensible aparece en la consola del navegador en build de producción.

## Estado de verificación (implementación en este entorno)

Este entorno de desarrollo no tiene un proyecto Supabase real ni el CLI de Supabase instalado, por lo que los Escenarios 1–8 (que requieren una base de datos y usuarios de prueba reales) **no pudieron ejecutarse de punta a punta** aquí. Lo que sí se verificó:

- ✅ `tsc --noEmit`, ESLint y Prettier pasan sin errores sobre todo `src/`.
- ✅ `npm run build` genera un bundle de producción válido, incluyendo el manifest y service worker de la PWA (`vite-plugin-pwa`).
- ✅ El servidor de desarrollo (`npm run dev`) sirve la aplicación y el shell de React monta sin errores de compilación.
- ✅ Revisión estática de `supabase/migrations/0004_rls_policies.sql`: `ENABLE ROW LEVEL SECURITY` presente en `accounts`, `categories` y `movements`; todas las políticas usan `auth.uid() = user_id` (o la variante condicional de `categories`).
- ✅ Revisión estática de `supabase/migrations/0005_balance_views.sql`: ninguna vista usa `SECURITY DEFINER`; la función `period_totals` es `SECURITY INVOKER` y filtra explícitamente por `auth.uid()`.
- ✅ `grep` sobre `src/` confirma que no hay llamadas a `console.*` en el código de la aplicación (T054).

**Pendiente de ejecutar por el usuario** antes de considerar la funcionalidad lista para producción:

1. Crear un proyecto Supabase (o usar Supabase local con el CLI) y aplicar las migraciones de `supabase/migrations/` en orden.
2. Copiar `.env.local.example` a `.env.local` con las credenciales reales del proyecto.
3. Crear dos usuarios de prueba y al menos una cuenta `spending` por usuario (la creación de cuentas no tiene UI en esta funcionalidad — ver Assumptions de `spec.md` — puede insertarse directamente en Supabase Studio/SQL).
4. Ejecutar los Escenarios 1–8 de este documento tal como están descritos, prestando especial atención al Escenario 6 (aislamiento entre usuarios), que es el único marcado como crítico.
5. Regenerar `src/types/database.types.ts` con `supabase gen types typescript` una vez exista el proyecto real, y confirmar que coincide con la versión escrita a mano en este repositorio.
