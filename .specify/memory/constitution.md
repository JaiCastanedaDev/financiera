<!--
SYNC IMPACT REPORT
==================
Versión: 1.0.0 → 2.0.0
Tipo de cambio: MAJOR (redefinición incompatible de los Artículos III y IV)

Principios modificados:
  III.  Seguridad y Privacidad por Defecto (NO NEGOCIABLE)
        → se elimina el requisito de RLS/multiusuario; se sustituye por
          protección de un solo usuario vía API key compartida.
  IV.   Supabase como Backend Único
        → renombrado a "Express + Neon como Backend Único"; el backend
          propio (Node/Express en funciones serverless de Vercel) y Neon
          Postgres (vía Drizzle ORM) reemplazan a Supabase.

Principios sin cambios de fondo: I, II, V, VI, VII (ajustes menores de
redacción en V y VII para reflejar el nuevo stack).

Secciones actualizadas:
  - Stack Tecnológico Obligatorio (backend, base de datos, cliente de datos)
  - Restricciones de Arquitectura y Datos (sin user_id/RLS; transacciones
    atómicas ahora en el backend Express en vez de RPC de Postgres)
  - Flujo de Desarrollo y Puertas de Calidad (verificación de API key en vez
    de verificación de RLS)

Plantillas dependientes revisadas:
  ✅ .specify/templates/plan-template.md    (genérica, no requiere cambios)
  ✅ .specify/templates/spec-template.md    (genérica, no requiere cambios)
  ✅ .specify/templates/tasks-template.md   (genérica, no requiere cambios)

Notas:
  - Motivo del cambio: la App es de uso personal de un solo usuario. Centralizar
    backend+datos en Supabase dejó de ser la opción preferida; se opta por
    control directo vía un backend Express propio y Neon como base de datos.
  - Los artículos I, II, VI y VII permanecen NO NEGOCIABLES/vigentes sin
    cambios de fondo.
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
  wrappers innecesarios sobre Express o Drizzle, patrones de arquitectura empresarial).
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

Los datos financieros son sensibles. La seguridad no es una fase posterior. La App es
de **un solo usuario**: no existe Supabase Auth ni ningún sistema de cuentas
multiusuario, por lo que el Row Level Security por `auth.uid()` ya no aplica.

- Toda ruta de la API bajo `/api` DEBE exigir un secreto compartido (`API_SECRET`)
  enviado como header `x-api-key`, validado por un middleware del backend antes de
  tocar la base de datos. Una ruta de datos sin este middleware es un defecto
  bloqueante.
- `API_SECRET` DEBE vivir únicamente en variables de entorno del servidor. PROHIBIDO
  exponerlo en variables `VITE_*`, en el bundle del frontend, o en cualquier artefacto
  entregado al cliente.
- El frontend solicita la contraseña una única vez (pantalla de acceso) y la guarda en
  `localStorage`, reenviándola en cada request subsiguiente. No hay UI de
  registro/gestión de usuarios, porque no hay más de un usuario.
- PROHIBIDO registrar (logs) importes, identificadores de cuenta u otros datos
  financieros sensibles del usuario en consola de producción o servicios de terceros.
- La validación de entrada ocurre en el cliente (UX) **y** se respalda con validación
  Zod en el backend antes de ejecutar cualquier operación de base de datos, además de
  restricciones a nivel de Postgres (checks, tipos, `not null`, claves foráneas). La
  validación del cliente nunca es la única barrera.

*Justificación:* sin multiusuario, el riesgo relevante no es el aislamiento entre
cuentas sino el acceso no autorizado a la única cuenta existente; una API key de
servidor, nunca expuesta al cliente, es la barrera correcta y proporcional para ese
riesgo.

### Artículo IV — Express + Neon como Backend Único

El backend propio (Node.js + Express, desplegado como funciones serverless en Vercel)
y Neon Postgres son el **único** backend y base de datos del proyecto.

- El backend Express es responsable de toda la lógica de negocio no trivial:
  validaciones cruzadas (p. ej. que un movimiento solo referencie una cuenta
  `spending`), cálculos de balances y totales, y cualquier operación que deba ser
  atómica (p. ej. una transferencia entre cuentas), implementada como una transacción
  de base de datos ejecutada desde el backend — no como RPC/Edge Functions de
  Supabase.
- El acceso a datos se realiza vía **Drizzle ORM** (`drizzle-orm` +
  `@neondatabase/serverless`). El esquema de la base de datos se define en código
  TypeScript (`api/db/schema.ts`) como fuente de verdad.
- Los cambios de esquema DEBEN gestionarse mediante **migraciones versionadas**
  generadas con `drizzle-kit` y guardadas en el repositorio, nunca aplicadas solo
  manualmente contra Neon.
- Los tipos de TypeScript de las tablas se derivan automáticamente del esquema
  Drizzle (inferencia de tipos). NO se escriben a mano los tipos de las tablas.
- El frontend nunca se conecta directamente a Neon: toda lectura/escritura de datos
  pasa por la API Express (`/api/*`).

*Justificación:* con un solo usuario, la complejidad de Supabase (Auth, RLS,
Edge Functions) deja de aportar valor proporcional; un backend Express propio da
control directo sobre la lógica y las validaciones, con Neon como Postgres
completamente gestionado y con buen soporte serverless.

### Artículo V — Type-Safety de Punta a Punta

TypeScript en modo estricto es obligatorio en todo el proyecto (frontend y backend).

- `tsconfig` DEBE tener `strict: true` en ambos. PROHIBIDO deshabilitar checks
  estrictos para "avanzar más rápido".
- El uso de `any` está prohibido salvo justificación documentada en el código. Se
  prefiere `unknown` + validación.
- Los datos que cruzan la frontera de confianza (body de requests entrantes al backend,
  respuestas de la API en el frontend, entradas de formularios) DEBEN validarse con
  **Zod** antes de tratarse como confiables. Los schemas Zod de validación se
  comparten entre frontend y backend cuando describen la misma entidad, para no
  duplicar reglas.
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
- El código DEBE pasar sin errores: verificación de tipos (`tsc --noEmit`) en frontend
  y backend, linting (ESLint) y formato (Prettier). Estas verificaciones son puertas
  bloqueantes.
- Debe verificarse manualmente que **ninguna ruta de la API sea accesible sin el header
  `x-api-key` correcto** antes de dar por completa una funcionalidad.
- La lógica monetaria (cálculos de saldo, totales) DEBE validarse manualmente con casos
  representativos documentados en el quickstart, dada la ausencia de tests automáticos.
- Las rutas de la API con lógica no trivial DEBEN incluir manejo de errores explícito y
  validación de entradas (Zod) antes de tocar la base de datos.

*Justificación:* renunciar a las pruebas unitarias es aceptable en un proyecto personal
sencillo, pero exige compensar con verificación de tipos estricta, validación manual
estructurada y comprobación explícita de la seguridad.

---

## Stack Tecnológico Obligatorio

El siguiente stack es una restricción de la constitución. Cualquier plan que proponga
tecnologías distintas DEBE justificarlo como enmienda.

- **Build & framework (frontend):** Vite + React 18 + TypeScript (`strict`).
- **Backend:** Node.js + Express, desplegado como funciones serverless en Vercel
  (`api/`).
- **Base de datos:** Neon Postgres, acceso vía Drizzle ORM (`drizzle-orm` +
  `@neondatabase/serverless`); migraciones con `drizzle-kit`.
- **Cliente de datos (frontend):** wrapper `fetch` propio (`apiClient`) contra `/api/*`,
  con schemas Zod compartidos para validar requests/respuestas.
- **Estado de servidor / caché:** TanStack Query (React Query).
- **Estado de UI (opcional):** Zustand, solo si se justifica; por defecto, no se usa.
- **Formularios y validación:** React Hook Form + Zod (frontend); Zod (backend).
- **UI y estilos:** Tailwind CSS + shadcn/ui.
- **Gráficas:** Recharts.
- **Fechas:** date-fns.
- **Despliegue:** frontend y backend (funciones serverless) en Vercel; base de datos en
  Neon (hosted).

Restricción de simplicidad estructural: la implementación se mantiene como un único
proyecto (frontend en `src/`, backend en `api/`) dentro del mismo repositorio y
despliegue. No se introducen monorepos con paquetes publicados por separado ni
microservicios en el MVP.

---

## Restricciones de Arquitectura y Datos

- **Modelo de datos mínimo esperado:** `accounts` (cuentas), `movements` (movimientos:
  ingreso o gasto, con tipo y categoría), y las tablas de apoyo necesarias (p. ej.
  `categories`). Los ahorros se modelan como cuentas o como atributo de cuenta, no como
  una lógica paralela y duplicada.
- Al ser un proyecto de un solo usuario, las tablas de datos NO incluyen `user_id` ni
  políticas de Row Level Security.
- Los importes se almacenan en `bigint` (centavos), conforme al Artículo II.
- Las transferencias entre cuentas u otras operaciones que toquen varias tablas DEBEN
  ser atómicas, implementadas como transacciones de base de datos ejecutadas desde el
  backend Express (no como llamadas encadenadas e independientes desde el cliente).
- Las migraciones de esquema (Drizzle) viven versionadas en el repositorio.
- La lógica de negocio crítica (consistencia de saldos, atomicidad, validaciones
  cruzadas) reside en el backend Express; el cliente frontend orquesta la UI, no reglas
  financieras críticas.

---

## Flujo de Desarrollo y Puertas de Calidad

- El flujo de Spec-Driven Development se respeta:
  `constitution → specify → clarify → plan → tasks → analyze → implement`.
- Todo plan DEBE incluir un "Constitution Check" que confirme adherencia a estos
  principios antes de generar tareas.
- Puertas bloqueantes antes de considerar una funcionalidad completa:
    1. `tsc --noEmit` sin errores (frontend y backend).
    2. ESLint y Prettier sin errores.
    3. Verificado manualmente que ninguna ruta de `/api` responde sin un `x-api-key`
       válido.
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

**Versión:** 2.0.0 | **Ratificada:** 2026-07-02 | **Última enmienda:** 2026-07-08
