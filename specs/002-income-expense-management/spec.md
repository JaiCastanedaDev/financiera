# Feature Specification: Gestión de Ingresos y Gastos con Categorías y Balances

**Feature Branch**: `[002-income-expense-management]`

**Created**: 2026-07-02

**Status**: Draft

**Input**: User description: "el usaurio debe poder crear/editar/ver/eliminar sus datos de ingresos y y gastos, categorizar movimientos, ver totales y balances. cada usuario solo puede ver sus propios datos, el registro de un movimiento, gasto debe ser rápido, los datos deben ser exactos, la aplicación se debe poder usar en los celulares. ten en cuenta que pasaría si un gasto deja la cuenta en negativo, si se van a poder editar gastos anteriores"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Registrar un ingreso o gasto rápidamente (Priority: P1)

Como usuario, quiero crear un movimiento (ingreso o gasto) indicando monto, tipo, categoría y cuenta en pocos pasos, para llevar mis finanzas al día sin fricción.

**Why this priority**: Es la operación fundacional: sin poder crear movimientos no existen datos que ver, categorizar, totalizar ni balancear. Es la base de todo lo demás en esta funcionalidad.

**Independent Test**: Puede probarse por completo abriendo el flujo de registro, creando un ingreso y un gasto por separado, y verificando que ambos quedan guardados con los datos correctos (monto, tipo, categoría, cuenta, fecha) — sin depender de las demás historias.

**Acceptance Scenarios**:

1. **Given** que el usuario abre el flujo de registro, **When** elige el tipo (ingreso o gasto), ingresa un monto, selecciona una categoría y confirma, **Then** el movimiento queda guardado con la fecha de hoy en pocos pasos y el usuario recibe confirmación inmediata.
2. **Given** que el usuario intenta confirmar un movimiento sin monto, con monto igual a cero, negativo o no numérico, **When** presiona confirmar, **Then** el sistema rechaza el guardado y muestra un mensaje de error claro y específico.
3. **Given** que el usuario no selecciona explícitamente una cuenta o categoría, **When** confirma el registro, **Then** el sistema aplica valores por defecto sensatos (última cuenta usada, categoría "Sin categorizar") en lugar de bloquear el registro.
4. **Given** que un gasto haría que el saldo de la cuenta quede negativo, **When** el usuario confirma el gasto, **Then** el sistema guarda el movimiento igualmente y muestra una advertencia clara de que la cuenta quedó en saldo negativo.

---

### User Story 2 - Ver, editar y eliminar movimientos existentes (Priority: P1)

Como usuario quiero ver el detalle de mis ingresos y gastos ya registrados, poder corregirlos si me equivoqué (monto, categoría, cuenta, fecha o nota) o eliminarlos, para que mis finanzas reflejen siempre la realidad.

**Why this priority**: Los errores de digitación son inevitables; sin poder editar o eliminar, un solo error de captura contamina permanentemente los totales y balances. Es igual de crítica que la creación para garantizar la exactitud de los datos.

**Independent Test**: Puede probarse creando un movimiento, editando uno o más de sus campos y verificando que el cambio se refleje en el detalle y en los totales/balances; luego eliminándolo y verificando que desaparece de listados y cálculos — de forma independiente de las demás historias.

**Acceptance Scenarios**:

1. **Given** que existe un movimiento registrado (de cualquier fecha pasada), **When** el usuario lo abre y modifica uno o más campos (monto, categoría, cuenta, fecha, nota), **Then** el sistema guarda los cambios y los totales, balances y categorización se recalculan de inmediato para reflejarlo.
2. **Given** que existe un movimiento registrado, **When** el usuario elige eliminarlo, **Then** el sistema pide confirmación antes de borrar y, tras confirmar, el movimiento desaparece de los listados y de todos los totales/balances asociados.
3. **Given** que el usuario edita un movimiento para dejarlo con monto cero, negativo o inválido, **When** intenta guardar, **Then** el sistema rechaza el cambio con el mismo mensaje de validación usado al crear.
4. **Given** que el usuario quiere revisar su historial, **When** abre la lista de movimientos, **Then** puede ver cada ingreso/gasto con su monto, tipo, categoría, cuenta y fecha, ordenados del más reciente al más antiguo.

---

### User Story 3 - Categorizar movimientos (Priority: P2)

Como usuario quiero asignar una categoría a cada ingreso o gasto (y poder cambiarla después), para poder entender en qué se me va o de dónde viene el dinero.

**Why this priority**: La categorización enriquece el valor de los totales y balances (permite desglosarlos), pero el registro y la consulta básica de movimientos ya aportan valor sin ella. Depende de que existan movimientos (Historia 1) para tener sentido.

**Independent Test**: Puede probarse creando movimientos con distintas categorías y verificando que cada uno se pueda filtrar o agrupar por su categoría, y que la categoría se pueda cambiar después desde la edición del movimiento.

**Acceptance Scenarios**:

1. **Given** que el usuario está registrando o editando un movimiento, **When** abre el selector de categoría, **Then** ve una lista de categorías disponibles apropiadas para el tipo de movimiento (ingreso o gasto) y puede elegir una.
2. **Given** que las categorías predefinidas no cubren su necesidad, **When** el usuario crea una categoría nueva, **Then** puede usarla de inmediato para categorizar movimientos.
3. **Given** que existen movimientos categorizados, **When** el usuario consulta sus totales, **Then** puede ver el desglose de ingresos o gastos agrupados por categoría.

---

### User Story 4 - Ver totales y balances (Priority: P1)

Como usuario quiero ver el total de mis ingresos, el total de mis gastos y el balance resultante por cuenta y general, para conocer en todo momento mi situación financiera real.

**Why this priority**: Es el motivo principal por el que el usuario registra sus movimientos: sin totales y balances confiables, capturar los datos no genera valor. Depende de que existan movimientos (Historia 1) pero es igual de crítica que el registro mismo.

**Independent Test**: Puede probarse cargando un conjunto conocido de ingresos y gastos en distintas cuentas y verificando que los totales y el balance mostrado coincidan exactamente con la suma esperada, de forma independiente de las demás historias.

**Acceptance Scenarios**:

1. **Given** que el usuario tiene ingresos y gastos registrados, **When** abre la vista de resumen, **Then** ve el total de ingresos, el total de gastos y el balance (ingresos menos gastos) del periodo consultado.
2. **Given** que el usuario tiene varias cuentas, **When** consulta el balance, **Then** puede ver el balance individual de cada cuenta además del balance general agregado.
3. **Given** que el usuario no tiene movimientos registrados todavía, **When** abre la vista de totales, **Then** ve un estado vacío explícito en lugar de una cifra ambigua o en blanco.
4. **Given** que el usuario acaba de crear, editar o eliminar un movimiento, **When** vuelve a la vista de totales/balances, **Then** los valores mostrados ya reflejan ese cambio sin necesitar pasos adicionales.

---

### Edge Cases

- ¿Qué pasa si un gasto deja el saldo de una cuenta en negativo? El sistema DEBE permitir guardar el movimiento (refleja dinero realmente gastado) y mostrar una advertencia visible de saldo negativo en esa cuenta (ver FR-006).
- ¿Se pueden editar o eliminar movimientos de fechas pasadas, sin límite de tiempo? Sí: el sistema DEBE permitir editar o eliminar cualquier movimiento propio sin importar su antigüedad, siempre recalculando totales y balances afectados (ver FR-008, FR-009).
- ¿Qué pasa si el usuario intenta crear o editar un movimiento con monto cero, negativo o no numérico? El sistema DEBE rechazarlo con un mensaje de error claro, tanto al crear como al editar.
- ¿Qué pasa si el usuario cambia la fecha de un movimiento a un periodo distinto (por ejemplo, lo mueve del mes actual a un mes anterior)? Los totales y balances de ambos periodos (el original y el nuevo) DEBEN reflejar el cambio correctamente.
- ¿Qué pasa si el usuario elimina la última categoría personalizada usada por movimientos existentes? Los movimientos ya categorizados conservan su categoría; el sistema no debe eliminar silenciosamente la categorización histórica.
- ¿Qué pasa si dos ediciones o eliminaciones concurrentes intentan modificar el mismo movimiento? El sistema DEBE garantizar que el resultado final sea consistente y que los totales/balances no queden desincronizados.
- ¿Qué pasa si ocurre un error de red o del servidor al guardar, editar o eliminar un movimiento? El usuario DEBE recibir un mensaje de error claro y no debe perder los datos ya ingresados en el formulario.
- ¿Qué pasa si un usuario intenta acceder, editar o eliminar un movimiento que pertenece a otro usuario (por ejemplo, manipulando una URL o identificador)? El sistema DEBE impedirlo por completo, como si el movimiento no existiera.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El sistema DEBE permitir a un usuario crear un movimiento financiero especificando tipo (ingreso o gasto), monto, categoría, cuenta y fecha, con nota opcional. Un movimiento solo puede asociarse a una cuenta de tipo `spending`; las cuentas de tipo `savings` no reciben movimientos de esta funcionalidad.
- **FR-002**: El sistema DEBE permitir crear un movimiento en pocos pasos, precargando valores por defecto sensatos (fecha = hoy, cuenta = última usada) para minimizar la interacción requerida.
- **FR-003**: El sistema DEBE rechazar la creación o edición de un movimiento con monto igual a cero, negativo o inválido, mostrando un mensaje de error claro.
- **FR-004**: El sistema DEBE confirmar visualmente y de forma inmediata que un movimiento fue creado, editado o eliminado con éxito.
- **FR-005**: El sistema DEBE permitir a un usuario ver el listado de sus movimientos (ingresos y gastos) con monto, tipo, categoría, cuenta y fecha, ordenados del más reciente al más antiguo.
- **FR-006**: El sistema DEBE permitir que un gasto deje el saldo de una cuenta en negativo, guardando el movimiento y mostrando una advertencia visible de saldo negativo en dicha cuenta.
- **FR-007**: El sistema DEBE mostrar de forma clara y persistente (no solo en el momento de guardar) qué cuentas tienen saldo negativo.
- **FR-008**: El sistema DEBE permitir a un usuario editar cualquier movimiento propio, sin importar su antigüedad, modificando monto, tipo, categoría, cuenta, fecha o nota.
- **FR-009**: El sistema DEBE permitir a un usuario eliminar cualquier movimiento propio, solicitando confirmación antes de borrar de forma definitiva.
- **FR-010**: El sistema DEBE recalcular de inmediato los totales, balances por cuenta y balance general afectados cada vez que se crea, edita o elimina un movimiento.
- **FR-011**: El sistema DEBE permitir asignar una categoría a cada movimiento, con categorías apropiadas según el tipo (ingreso o gasto).
- **FR-012**: El sistema DEBE permitir al usuario crear categorías propias además de las predefinidas por el sistema.
- **FR-013**: El sistema DEBE mostrar el total de ingresos, el total de gastos y el balance (ingresos menos gastos) de un periodo consultado; por defecto ese periodo es el mes calendario en curso.
- **FR-014**: El sistema DEBE mostrar el balance individual de cada cuenta `spending` del usuario (derivado de sus movimientos) y el saldo de sus cuentas `savings` (mantenido manualmente), además del balance general agregado de las cuentas `spending`.
- **FR-015**: El sistema DEBE mostrar el desglose de ingresos y de gastos agrupados por categoría.
- **FR-016**: El sistema DEBE restringir el acceso a los movimientos, categorías, totales y balances exclusivamente al usuario propietario de los datos; ningún usuario puede ver, editar ni eliminar datos de otro usuario bajo ninguna circunstancia.
- **FR-017**: El sistema DEBE mostrar estados de carga y estados vacíos explícitos (por ejemplo, "aún no tienes movimientos") en lugar de pantallas en blanco ante datos ausentes o peticiones en curso.
- **FR-018**: El sistema DEBE ser completamente usable desde un teléfono móvil, incluyendo la creación, edición, eliminación y consulta de movimientos, totales y balances.
- **FR-019**: El sistema DEBE garantizar que los montos y los cálculos de totales/balances sean exactos, sin errores de redondeo perceptibles por el usuario, incluso tras múltiples ediciones.

### Key Entities *(include if feature involves data)*

- **Movimiento**: Representa un ingreso o un gasto. Atributos clave: tipo (ingreso/gasto), monto, categoría, cuenta asociada, fecha, nota opcional, momento de creación y de última edición, usuario propietario.
- **Cuenta**: Lugar donde el usuario tiene dinero. Atributos: nombre, tipo (`spending` para efectivo/cuenta corriente o `savings` para ahorro), saldo y usuario propietario. El saldo de una cuenta `spending` se deriva siempre de la suma de sus movimientos (ingresos/gastos de esta funcionalidad); el saldo de una cuenta `savings` es mantenido manualmente por el usuario (fuera del alcance de esta funcionalidad, consistente con `001-daily-expense-tracker`) y no recibe movimientos de ingreso/gasto. Este es el mismo modelo de "Cuenta" usado por `001-daily-expense-tracker`, unificado para evitar dos entidades paralelas.
- **Categoría**: Clasificación de un movimiento (por ejemplo, salario, comida, transporte). Atributos: nombre, tipo aplicable (ingreso, gasto o ambos), predefinida o creada por el usuario, usuario propietario (para las personalizadas).
- **Balance**: Vista agregada derivada de los movimientos de una cuenta o del total de cuentas del usuario en un periodo determinado (total ingresos − total gastos).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Un usuario puede registrar un ingreso o gasto nuevo en menos de 10 segundos, desde que inicia el registro hasta que recibe la confirmación de guardado.
- **SC-002**: Un usuario puede completar el registro de un movimiento con 4 interacciones o menos (tipo, monto, categoría, confirmar).
- **SC-003**: Un usuario puede editar o eliminar un movimiento existente en menos de 15 segundos desde que lo localiza en el listado.
- **SC-004**: Al consultar la vista de totales, el balance mostrado coincide al 100% con la suma real de los movimientos registrados, verificado en pruebas con datos conocidos.
- **SC-005**: Un usuario puede identificar el total de ingresos, gastos y el balance general en menos de 5 segundos al abrir la vista de resumen, sin cálculos manuales.
- **SC-006**: Un usuario puede saber si alguna de sus cuentas está en saldo negativo con una sola mirada a la pantalla principal o de balances.
- **SC-007**: Ningún usuario puede acceder, ver, editar o eliminar movimientos, categorías o balances de otro usuario, verificado explícitamente en pruebas de aislamiento de datos.
- **SC-008**: El flujo completo de creación, edición, eliminación y consulta de movimientos funciona sin pérdida de funcionalidad en un teléfono móvil, con controles usables con una sola mano en pantallas de tamaño estándar.
- **SC-009**: El 100% de los cambios (creación, edición, eliminación) se reflejan en los totales y balances mostrados de inmediato, sin requerir recargar manualmente ni esperar más de 2 segundos.

## Assumptions

- El usuario gestiona sus finanzas personales de forma individual; no hay finanzas compartidas, roles ni multiusuario dentro de una misma cuenta.
- La app opera en una sola moneda para esta funcionalidad, conforme al alcance de MVP definido para el proyecto.
- Un movimiento eliminado se borra de forma definitiva (no se conserva una papelera ni historial de auditoría) salvo que una funcionalidad futura lo requiera explícitamente.
- El saldo de una cuenta de tipo `spending` se deriva siempre de la suma de sus movimientos (ingresos menos gastos); no existe un ajuste manual de saldo independiente de los movimientos registrados. Las cuentas de tipo `savings` (heredadas del modelo de `001-daily-expense-tracker`) mantienen un saldo manual y quedan fuera del alcance funcional de esta funcionalidad (no reciben movimientos, no se editan aquí), pero comparten la misma tabla `accounts` para evitar un modelo de datos paralelo y duplicado.
- El periodo consultado por defecto en la vista de totales (FR-013) es el mes calendario en curso; esta funcionalidad no incluye un selector de rango de fechas personalizado.
- Dejar una cuenta en saldo negativo es una situación válida y esperada (por ejemplo, sobregiro o registro tardío de un gasto ya realizado); el sistema informa mediante advertencia visible pero nunca bloquea el registro por este motivo.
- No existe límite de tiempo para editar o eliminar movimientos pasados; el usuario puede corregir errores de cualquier antigüedad.
- Las categorías predefinidas cubren los casos de uso más comunes (por ejemplo: salario, comida, transporte, entretenimiento, servicios); el usuario puede complementar con categorías propias.
- El acceso a cualquier dato financiero requiere autenticación previa del usuario, y el aislamiento entre usuarios se garantiza a nivel de datos, no solo de interfaz.
