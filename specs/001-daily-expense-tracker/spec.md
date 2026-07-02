# Feature Specification: Registro Rápido de Gastos y Panorama Financiero Diario

**Feature Branch**: `[001-daily-expense-tracker]`

**Created**: 2026-07-02

**Status**: Draft

**Input**: User description: "realiza una app web para para poder registrar un gasto en segundos y que sea de manera fácil, para que se vuelva un habito de todos los días, ver un vistazo de lo que llevo gastado hoy/este mes y la comparación con otros meses/días, ver mi dinero ahorrado en total y como está distribuido, marcar el progreso del registro diario. el usuario debe sentir que no pierde tiempo registrando sus gastos y debe sentir que es muy claro la información sobre su dinero"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Registrar un gasto en segundos (Priority: P1)

Como usuario, quiero registrar un gasto con el mínimo de pasos posible (monto, categoría y confirmación) para no sentir que pierdo tiempo y pueda convertirlo en un hábito diario.

**Why this priority**: Es la acción fundacional de toda la app. Sin un registro rápido y de baja fricción, no existen datos para alimentar los vistazos, comparaciones ni el ahorro. Es el corazón del hábito diario que la app busca crear.

**Independent Test**: Puede probarse por completo abriendo la app, registrando un gasto con el número mínimo de campos, y verificando que queda guardado con la fecha/hora correcta — sin depender de ninguna otra historia.

**Acceptance Scenarios**:

1. **Given** que el usuario abre la app, **When** ingresa un monto, elige una categoría y confirma, **Then** el gasto queda registrado con la fecha de hoy en 3 interacciones o menos.
2. **Given** que el usuario ya registró un gasto hoy, **When** vuelve a abrir el flujo de registro, **Then** puede registrar gastos adicionales sin ninguna restricción.
3. **Given** que el usuario no selecciona explícitamente una cuenta, **When** confirma el registro, **Then** el sistema usa una cuenta por defecto (la última usada) en lugar de bloquear el registro.
4. **Given** que el usuario intenta confirmar un gasto sin monto o con monto igual a cero, **When** presiona confirmar, **Then** el sistema le impide guardar y muestra un mensaje de error claro.

---

### User Story 2 - Vistazo de gasto de hoy y del mes, con comparación (Priority: P2)

Como usuario quiero ver de un vistazo cuánto he gastado hoy y en el mes en curso, comparado con días/meses anteriores, para entender mis hábitos de gasto sin hacer cálculos manuales.

**Why this priority**: Es el valor de "claridad" que el usuario pidió explícitamente. Una vez que hay datos registrados (Historia 1), este es el segundo valor más crítico: entender esos datos sin esfuerzo.

**Independent Test**: Puede probarse cargando gastos históricos y abriendo la pantalla principal para verificar que las cifras de "hoy", "este mes" y su comparación se muestren correctamente, de forma independiente de las demás historias.

**Acceptance Scenarios**:

1. **Given** que existen gastos registrados hoy, **When** el usuario abre la pantalla principal, **Then** ve el total gastado hoy y el total acumulado del mes en curso.
2. **Given** que existen datos del mes anterior, **When** el usuario ve el resumen mensual, **Then** ve una comparación clara (monto y/o dirección) entre el mes actual y el mes anterior.
3. **Given** que no hay gastos registrados en el periodo consultado, **When** se muestra el resumen, **Then** aparece un estado vacío explícito en lugar de una cifra ambigua.
4. **Given** que el usuario quiere comparar días, **When** consulta el gasto de hoy frente a un día de referencia anterior, **Then** ve la diferencia (monto y si gastó más o menos) de forma clara.

---

### User Story 3 - Ver el dinero ahorrado total y su distribución (Priority: P3)

Como usuario quiero ver cuánto dinero tengo ahorrado en total y cómo está distribuido entre mis distintas cuentas o metas de ahorro, para tener una imagen completa de mi situación financiera, no solo de mis gastos.

**Why this priority**: Complementa el vistazo de gastos con la otra mitad de la claridad financiera pedida. Tiene menor prioridad que el registro y el vistazo de gasto porque no es necesaria para sostener el hábito diario de registro, pero sí para la percepción de "información muy clara sobre mi dinero".

**Independent Test**: Puede probarse configurando saldos en una o más cuentas/metas de ahorro y verificando que la vista de ahorro sume el total correctamente y muestre el desglose, sin depender de las otras historias.

**Acceptance Scenarios**:

1. **Given** que el usuario tiene ahorro distribuido en más de una cuenta o meta, **When** abre la vista de ahorro, **Then** ve el total ahorrado y el desglose por cada cuenta/meta.
2. **Given** que el usuario no tiene ahorro configurado todavía, **When** abre la vista de ahorro, **Then** ve un estado vacío que lo invita a configurar su primer ahorro.
3. **Given** que el saldo de una cuenta de ahorro cambia, **When** el usuario vuelve a la vista de ahorro, **Then** el total y la distribución reflejan el valor actualizado.

---

### User Story 4 - Ver y mantener el progreso del registro diario (Priority: P4)

Como usuario quiero ver un indicador claro de si ya registré mis movimientos hoy, junto con mi racha de días consecutivos, para sentirme motivado a mantener el hábito.

**Why this priority**: Es un refuerzo motivacional que ayuda a la adherencia al hábito a largo plazo, pero el valor central de la app ya se entrega con las historias 1 a 3; esta historia mejora la retención, no la funcionalidad base.

**Independent Test**: Puede probarse registrando (o no) un gasto en un día determinado y verificando que el indicador de progreso y la racha cambien en consecuencia, de forma aislada del resto de las pantallas.

**Acceptance Scenarios**:

1. **Given** que el usuario aún no ha registrado ningún movimiento hoy, **When** abre la app, **Then** ve un indicador visible de "pendiente de registrar hoy".
2. **Given** que el usuario ya registró al menos un gasto hoy, **When** abre la app, **Then** el indicador cambia a "completado" para el día.
3. **Given** que el usuario ha registrado movimientos en días consecutivos, **When** abre la app, **Then** ve su racha actual de días consecutivos con registro.
4. **Given** que el usuario no registra nada en un día, **When** vuelve a abrir la app al día siguiente, **Then** la racha se reinicia y esto se refleja claramente.

---

### Edge Cases

- ¿Qué pasa si el usuario intenta registrar un gasto con monto cero, negativo o no numérico? El sistema debe rechazarlo con un mensaje claro (ver FR-004).
- ¿Qué pasa si el usuario registra un gasto con una fecha pasada distinta a hoy? Ese gasto debe contarse en los totales del periodo correspondiente a su fecha, pero no debe usarse para "completar" la racha del día actual (la racha depende del día en que se realiza el registro, no de la fecha del gasto).
- ¿Cómo se comporta la comparación de periodos cuando no hay datos del periodo anterior (usuario nuevo)? Debe mostrarse un estado de "sin datos suficientes para comparar", nunca un error o un porcentaje engañoso (p. ej. infinito).
- ¿Qué pasa si el usuario edita o elimina un gasto ya registrado? Los totales, comparaciones y el estado de la racha deben recalcularse de forma consistente.
- ¿Qué pasa si el usuario tiene varias cuentas de gasto? El vistazo principal debe mostrar el total agregado, con la posibilidad de ver el detalle por cuenta.
- ¿Qué pasa si ocurre un error de red o del servidor al intentar guardar un gasto? El usuario debe recibir un mensaje de error claro y no debe perder el dato ingresado (debe poder reintentar sin volver a escribirlo).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El sistema DEBE permitir registrar un gasto especificando como mínimo un monto y una categoría, en un flujo de pocos pasos.
- **FR-002**: El sistema DEBE precargar valores por defecto sensatos al iniciar un registro (fecha = hoy, cuenta = la última usada) para minimizar la interacción requerida.
- **FR-003**: El sistema DEBE confirmar visualmente y de forma inmediata al usuario que el gasto fue guardado con éxito.
- **FR-004**: El sistema DEBE rechazar el registro de un gasto con monto igual a cero, negativo o inválido, mostrando un mensaje de error claro.
- **FR-005**: El sistema DEBE mostrar, en la pantalla principal, el total gastado en el día actual y el total gastado en el mes en curso.
- **FR-006**: El sistema DEBE mostrar una comparación del gasto del día actual contra un día de referencia anterior, y del mes actual contra el mes anterior.
- **FR-007**: El sistema DEBE indicar explícitamente cuando no existen suficientes datos históricos para calcular una comparación, en lugar de mostrar un valor erróneo o engañoso.
- **FR-008**: El sistema DEBE mostrar el total de dinero ahorrado del usuario y su distribución entre las distintas cuentas o metas de ahorro configuradas.
- **FR-009**: El sistema DEBE indicar, en un lugar visible de la pantalla principal, si el usuario ya registró movimientos en el día actual.
- **FR-010**: El sistema DEBE calcular y mostrar al usuario una racha de días consecutivos con al menos un registro diario.
- **FR-011**: El sistema DEBE permitir al usuario ver, editar y eliminar gastos previamente registrados, y reflejar esos cambios en los totales, comparaciones y estado de la racha.
- **FR-012**: El sistema DEBE asociar cada gasto a una categoría, para permitir futuras vistas de desglose por categoría.
- **FR-013**: El sistema DEBE restringir el acceso a los datos financieros exclusivamente al usuario propietario; ningún dato es visible sin autenticación ni compartido entre usuarios.
- **FR-014**: El sistema DEBE mostrar estados de carga y estados vacíos explícitos (por ejemplo, "aún no tienes gastos este mes") en lugar de pantallas en blanco ante datos ausentes o peticiones en curso.
- **FR-015**: El registro rápido (Historia 1) DEBE limitarse a gastos; el registro de ingresos no forma parte de esta funcionalidad y se resuelve en una funcionalidad separada.
- **FR-016**: Los saldos de ahorro que se muestran en el vistazo (Historia 3) DEBEN provenir de un saldo que el usuario mantiene y ajusta directamente sobre cada cuenta/meta de ahorro (no se calculan automáticamente a partir de ingresos menos gastos en esta funcionalidad).

### Key Entities *(include if feature involves data)*

- **Gasto**: Representa un movimiento de dinero saliente. Atributos clave: monto, categoría, cuenta asociada, fecha, nota opcional, momento de creación.
- **Cuenta**: Representa un lugar donde el usuario tiene dinero (por ejemplo, efectivo, cuenta corriente o cuenta/meta de ahorro). Atributos: nombre, tipo (gasto o ahorro), saldo.
- **Categoría**: Clasificación de un gasto (por ejemplo, comida, transporte, entretenimiento). Atributos: nombre, ícono o color opcional.
- **Registro Diario**: Representa si el usuario realizó al menos un registro en una fecha determinada; se usa para calcular la racha de días consecutivos.
- **Resumen de Ahorro**: Vista agregada, derivada de las cuentas de ahorro, que muestra el total ahorrado y su distribución.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Un usuario puede registrar un gasto nuevo en menos de 10 segundos, desde que inicia el registro hasta que recibe la confirmación de guardado.
- **SC-002**: Un usuario puede completar el registro de un gasto con 3 interacciones o menos (por ejemplo: ingresar monto, elegir categoría, confirmar).
- **SC-003**: Al abrir la pantalla principal, un usuario puede identificar cuánto ha gastado hoy y en el mes en curso en menos de 5 segundos, sin necesitar cálculos adicionales.
- **SC-004**: Un usuario puede determinar si gastó más o menos que el periodo de referencia anterior (día o mes) con una sola mirada a la pantalla principal, sin navegar a otra pantalla.
- **SC-005**: Un usuario puede consultar el total ahorrado y su distribución en un máximo de 2 toques o clics desde la pantalla principal.
- **SC-006**: Un usuario puede saber si ya cumplió con su registro del día en menos de 2 segundos de observar la pantalla principal.
- **SC-007**: En una prueba de usabilidad, al menos el 90% de los usuarios califica la información de gasto y ahorro mostrada como "clara" o "muy clara".
- **SC-008**: Tras dos semanas de uso regular, al menos el 70% de los días del usuario cuentan con al menos un registro (medida orientativa de adherencia al hábito).

## Assumptions

- El usuario gestiona sus finanzas personales de forma individual; no hay finanzas compartidas, roles ni multiusuario dentro de una misma cuenta.
- La app opera en una sola moneda para esta funcionalidad, conforme al alcance de MVP definido para el proyecto.
- Existe siempre al menos una cuenta de gasto disponible (por defecto o creada previamente) para que el registro rápido nunca quede bloqueado por falta de cuentas; la gestión detallada de creación/edición de cuentas puede vivir en una funcionalidad de soporte separada.
- El registro de ingresos y la actualización automática de saldos de ahorro a partir de ingresos menos gastos quedan fuera del alcance de esta funcionalidad (ver FR-015 y FR-016); podrán abordarse en una funcionalidad futura si se requiere.
- "Hoy" y los límites de "este mes" se calculan según la fecha y zona horaria local del usuario.
- La comparación entre periodos usa por defecto el periodo inmediatamente anterior equivalente (ayer para "hoy"; mes calendario anterior para "este mes").
- El acceso a cualquier dato financiero requiere autenticación previa del usuario.
