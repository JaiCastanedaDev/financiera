<!--
SYNC IMPACT REPORT
==================
Versión: (nueva) → 1.0.0
Tipo de cambio: MAJOR (ratificación inicial de la constitución)

Principios definidos:
  I.    Simplicidad Primero
  II.   Integridad de los Datos Monetarios (NO NEGOCIABLE)
  III.  Seguridad y Privacidad por Defecto (NO NEGOCIABLE)
  IV.   Supabase como Backend Único
  V.    Type-Safety de Punta a Punta
  VI.   Experiencia Orientada al Hábito Diario
  VII.  Calidad sin Pruebas Unitarias

Secciones añadidas:
  - Stack Tecnológico Obligatorio
  - Restricciones de Arquitectura y Datos
  - Flujo de Desarrollo y Puertas de Calidad
  - Gobernanza

Plantillas dependientes a revisar tras cualquier enmienda:
  ⚠ .specify/templates/plan-template.md    (verificar checks de constitución)
  ⚠ .specify/templates/spec-template.md    (alinear requisitos no funcionales)
  ⚠ .specify/templates/tasks-template.md   (reflejar puertas de calidad sin unit tests)

Notas:
  - El artículo original "Test-First" de Spec Kit se sustituye deliberadamente por
    el Artículo VII (Calidad sin Pruebas Unitarias) por decisión explícita del proyecto.
-->

# Constitución — Administrador Financiero Personal

**Nombre del proyecto:** Administrador Financiero Personal (en adelante, "la App")
**Propósito:** Aplicación web personal para registrar gastos, ingresos y ahorros
distribuidos en distintas cuentas, con un flujo que incentiva al usuario a registrar
sus movimientos todos los días.

Este documento define los principios **no negociables** que gobiernan cómo las
especificaciones se convierten en código. Todo plan, tarea e implementación DEBE
adherirse a esta constitución. Ante un conflicto entre un requisito y esta
constitución, la constitución prevalece: lo correcto es enmendarla con justificación,
no ignorarla.

---

## Principios Fundamentales

### Artículo I — Simplicidad Primero

La App es, por diseño, un producto **sencillo**. La complejidad debe justificarse,
nunca asumirse.

- El alcance inicial se limita a: cuentas, ingresos, gastos, ahorros y el recordatorio
  de registro diario. Cualquier funcionalidad fuera de esto DEBE proponerse como
  enmienda o spec separada.
- PROHIBIDO introducir capas de abstracción "por si acaso" (repositorios genéricos,
  wrappers sobre el cliente de Supabase, patrones de arquitectura empresarial).
- Se usa cada herramienta y framework tal como está diseñado, sin envoltorios
  innecesarios (anti-abstracción).
- Preferir siempre la solución más directa que resuelva el requisito actual. YAGNI
  ("You Aren't Gonna Need It") es la regla por defecto.

*Justificación:* el mayor riesgo de un proyecto personal pequeño es la sobre-ingeniería.
La simplicidad mantiene el código mantenible y el tiempo de desarrollo bajo.

### Artículo II — Integridad de los Datos Monetarios (NO NEGOCIABLE)

El dinero es el dato central de la App y su exactitud es innegociable.

- Todo importe monetario DEBE almacenarse como **entero de la unidad mínima**
  (centavos), en columnas `bigint`. PROHIBIDO usar `float`, `double` o cualquier tipo
  de coma flotante para dinero.
- Todos los cálculos financieros (sumas de saldo, totales por cuenta, balances) DEBEN
  realizarse sobre enteros. La conversión a decimal solo ocurre en la capa de
  presentación, en el último momento posible.
- El redondeo, cuando exista, DEBE ser explícito, consistente y documentado.
- Cada movimiento DEBE tener una moneda asociada. El MVP puede operar en una sola
  moneda, pero el modelo de datos DEBE registrarla explícitamente en cada registro.
- Los saldos de cuenta NUNCA se almacenan de forma calculada y desincronizada: o se
  derivan de los movimientos, o se mantienen mediante restricciones/transacciones que
  garanticen consistencia.

*Justificación:* los errores de coma flotante en dinero son el fallo clásico y más
costoso de una app financiera. Trabajar en enteros lo elimina de raíz.

### Artículo III — Seguridad y Privacidad por Defecto (NO NEGOCIABLE)

Los datos financieros son sensibles. La seguridad no es una fase posterior.

- **Row Level Security (RLS) DEBE estar habilitado en TODAS las tablas** que contengan
  datos de usuario, sin excepción. Una tabla sin políticas RLS explícitas es un
  defecto bloqueante.
- Toda política RLS DEBE garantizar que un usuario solo puede leer y escribir sus
  propios registros (`auth.uid()` = `user_id`).
- La autenticación es obligatoria para acceder a cualquier dato. No existen datos
  financieros accesibles de forma anónima.
- PROHIBIDO exponer la `service_role key` en el cliente. El frontend solo usa la
  `anon key`.
- PROHIBIDO registrar (logs) importes, identificadores de cuenta u otros datos
  financieros sensibles del usuario en consola de producción o servicios de terceros.
- La validación de entrada ocurre en el cliente (UX) **y** se respalda con
  restricciones a nivel de base de datos (checks, tipos, `not null`, claves foráneas).
  La validación del cliente nunca es la única barrera.

*Justificación:* con Supabase, la seguridad real vive en RLS y las restricciones de
Postgres. Si RLS falla, cualquier persona con la anon key podría ver datos ajenos.

### Artículo IV — Supabase como Backend Único

Supabase (Postgres + Auth + RLS + Storage/Edge Functions) es el **único** backend del
proyecto.

- NO se construye un servidor backend propio (Express, Nest, etc.). La lógica reside en:
  (a) el esquema y restricciones de Postgres, (b) políticas RLS, (c) funciones RPC de
  Postgres o Edge Functions cuando una operación requiera lógica atómica del lado del
  servidor (p. ej. una transferencia entre cuentas).
- Las operaciones que deban ser atómicas o involucren varias tablas (transferencias,
  ajustes de saldo) DEBEN implementarse como funciones de base de datos (RPC), no como
  múltiples llamadas encadenadas desde el cliente.
- Los tipos de TypeScript del esquema DEBEN generarse desde Supabase
  (`supabase gen types typescript`) y mantenerse sincronizados. NO se escriben a mano
  los tipos de las tablas.
- Los cambios de esquema DEBEN gestionarse mediante **migraciones versionadas** en el
  repositorio, nunca solo desde el panel web.

*Justificación:* consolidar el backend en Supabase es lo que optimiza el tiempo de
desarrollo, siempre que la lógica crítica viva en la base de datos y no dispersa en el
cliente.

### Artículo V — Type-Safety de Punta a Punta

TypeScript en modo estricto es obligatorio en todo el proyecto.

- `tsconfig` DEBE tener `strict: true`. PROHIBIDO deshabilitar checks estrictos para
  "avanzar más rápido".
- El uso de `any` está prohibido salvo justificación documentada en el código. Se
  prefiere `unknown` + validación.
- Los datos que cruzan la frontera de confianza (respuestas de Supabase, entradas de
  formularios) DEBEN validarse con **Zod** antes de tratarse como confiables.
- Los formularios usan **React Hook Form + Zod** para validación declarativa y tipada.

*Justificación:* sin pruebas unitarias, el sistema de tipos y la validación en runtime
son la primera línea de defensa contra errores.

### Artículo VI — Experiencia Orientada al Hábito Diario

La App existe para crear un hábito: registrar movimientos **cada día**. La UX se
subordina a ese objetivo.

- El registro de un gasto o ingreso DEBE ser rápido y de baja fricción: pocos campos,
  valores por defecto sensatos (fecha = hoy, última cuenta usada) y accesible en el
  menor número de toques/clics posible.
- La pantalla principal DEBE comunicar de un vistazo si el usuario ya registró
  movimientos hoy e incentivar el registro cuando no lo ha hecho (recordatorio, racha,
  o indicador de progreso diario).
- La interfaz DEBE ser accesible: navegación por teclado, contraste suficiente y
  etiquetas ARIA donde corresponda.
- La App DEBE ser responsive y usable en móvil, ya que el registro diario suele ocurrir
  desde el teléfono.
- Los estados de carga, vacío y error DEBEN diseñarse explícitamente; nunca una
  pantalla en blanco ante una petición en curso o fallida.

*Justificación:* una app financiera solo aporta valor si el usuario la alimenta con
constancia; la fricción es el enemigo del hábito.

### Artículo VII — Calidad sin Pruebas Unitarias

Este proyecto **no utiliza pruebas unitarias** por decisión explícita. La calidad se
garantiza mediante otras puertas obligatorias.

- Toda funcionalidad DEBE contar con un **quickstart de validación manual** en su spec:
  pasos concretos y verificables para comprobar el comportamiento esperado, incluyendo
  casos límite.
- El código DEBE pasar sin errores: verificación de tipos (`tsc --noEmit`), linting
  (ESLint) y formato (Prettier). Estas verificaciones son puertas bloqueantes.
- Las políticas RLS DEBEN verificarse manualmente antes de dar por completa una
  funcionalidad: comprobar explícitamente que un usuario NO puede acceder a datos de
  otro.
- La lógica monetaria (cálculos de saldo, totales) DEBE validarse manualmente con casos
  representativos documentados en el quickstart, dada la ausencia de tests automáticos.
- Las Edge Functions o RPC con lógica no trivial DEBEN incluir manejo de errores
  explícito y validación de entradas.

*Justificación:* renunciar a las pruebas unitarias es aceptable en un proyecto personal
sencillo, pero exige compensar con verificación de tipos estricta, validación manual
estructurada y comprobación explícita de la seguridad.

---

## Stack Tecnológico Obligatorio

El siguiente stack es una restricción de la constitución. Cualquier plan que proponga
tecnologías distintas DEBE justificarlo como enmienda.

- **Build & framework:** Vite + React 18 + TypeScript (`strict`).
- **Backend / base de datos / auth:** Supabase (Postgres, Auth, RLS).
- **Cliente de datos:** `@supabase/supabase-js` con tipos generados del esquema.
- **Estado de servidor / caché:** TanStack Query (React Query).
- **Estado de UI (opcional):** Zustand, solo si se justifica; por defecto, no se usa.
- **Formularios y validación:** React Hook Form + Zod.
- **UI y estilos:** Tailwind CSS + shadcn/ui.
- **Gráficas:** Recharts.
- **Fechas:** date-fns.
- **Despliegue:** frontend en Vercel o Netlify; datos y auth en Supabase (hosted).

Restricción de simplicidad estructural: la implementación inicial se mantiene como un
único proyecto frontend + el esquema de Supabase. No se introducen monorepos, paquetes
compartidos ni microservicios en el MVP.

---

## Restricciones de Arquitectura y Datos

- **Modelo de datos mínimo esperado:** `accounts` (cuentas), `transactions`
  (movimientos: ingreso o gasto, con tipo y categoría), y las tablas de apoyo necesarias
  (p. ej. `categories`). Los ahorros se modelan como cuentas o como atributo de cuenta,
  no como una lógica paralela y duplicada.
- Cada tabla de datos de usuario DEBE incluir `user_id` referenciando a `auth.users`, y
  DEBE tener RLS con políticas basadas en `auth.uid()`.
- Los importes se almacenan en `bigint` (centavos), conforme al Artículo II.
- Las transferencias entre cuentas DEBEN ser operaciones atómicas (RPC de Postgres).
- Las migraciones de esquema viven versionadas en el repositorio.
- La lógica de negocio crítica (consistencia de saldos, atomicidad) reside en la base de
  datos; el cliente orquesta la UI, no reglas financieras críticas.

---

## Flujo de Desarrollo y Puertas de Calidad

- El flujo de Spec-Driven Development se respeta:
  `constitution → specify → clarify → plan → tasks → analyze → implement`.
- Todo plan DEBE incluir un "Constitution Check" que confirme adherencia a estos
  principios antes de generar tareas.
- Puertas bloqueantes antes de considerar una funcionalidad completa:
    1. `tsc --noEmit` sin errores.
    2. ESLint y Prettier sin errores.
    3. RLS verificada manualmente (aislamiento entre usuarios comprobado).
    4. Quickstart de validación manual ejecutado con éxito, incluidos casos límite.
    5. Sin datos financieros sensibles en logs de producción.
- El código se revisa contra el Artículo I (Simplicidad): toda abstracción o dependencia
  nueva requiere justificación explícita.

---

## Gobernanza

- Esta constitución es la autoridad máxima del proyecto en decisiones técnicas y de
  proceso. Prevalece sobre preferencias puntuales o atajos de conveniencia.
- **Enmiendas:** cualquier cambio a esta constitución DEBE (a) documentarse con su
  justificación, (b) incrementar la versión según versionado semántico, y (c) propagar
  su impacto a las plantillas y specs dependientes (ver Sync Impact Report al inicio del
  archivo).
- **Versionado semántico de la constitución:**
    - **MAJOR:** eliminación o redefinición incompatible de un principio.
    - **MINOR:** adición de un principio o sección, o ampliación material de guía.
    - **PATCH:** aclaraciones, correcciones de redacción o ajustes no semánticos.
- **Cumplimiento:** durante `plan` y `analyze`, se verifica que specs, plan y tareas no
  violen ningún artículo. Una violación detectada es bloqueante hasta resolverse o hasta
  enmendar la constitución con justificación.
- Los principios usan lenguaje normativo (MUST/DEBE, SHOULD/DEBERÍA) de forma
  deliberada; su interpretación debe favorecer la seguridad de los datos y la
  simplicidad del producto.

**Versión:** 1.0.0 | **Ratificada:** 2026-07-02 | **Última enmienda:** 2026-07-02