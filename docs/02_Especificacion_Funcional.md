# 02 · Especificación Funcional — Sistema de Gestión MP 2026 (HHHA)

Detalle del proceso, las cinco vistas, la gestión (altas, edición, avance, cierre) y las reglas de
negocio. Acompaña a `CLAUDE.md` (contexto y arquitectura) y a `03_Esquema_de_Datos.md` (datos).

---

## 1. El proceso de Mantención Correctiva

Cuando un equipo falla, el servicio clínico genera una **Orden de Trabajo (OT)** en SIGEM
(plataforma del hospital). Cada OT tiene un **folio SIGEM** que es la **raíz del expediente**: todo
cuelga de él. El Jefe de Equipamiento Clínico la asigna a un ingeniero interno, que **siempre
intenta repararla en terreno primero**. Si lo logra, escribe la tarea en SIGEM y cierra. Si no, el
caso toma una de **cuatro rutas**:

1. **Repuestos** — equipo No Operativo → se cotiza y compra la pieza (línea de compra) → llega → el
   ingeniero la instala y prueba → cierra.
2. **Visita técnica** — viene un especialista externo al hospital (se gestiona y paga por línea de
   compra) → revisa el equipo → entrega un **Reporte de Servicio** → o lo dejó operativo, o detectó
   que faltan repuestos (**bucle**: se cotiza el repuesto y se coordina otra visita).
3. **Servicio técnico** — el equipo se envía afuera (se genera una hoja de envío; el estado pasa a
   "en servicio técnico") → vuelve con un reporte y una guía de despacho → operativo, o se
   **reevalúa** (repuestos / visita / reenvío / baja).
4. **Baja** — el equipo no tiene reparación: se genera un documento de baja.

### Línea de compra (compartida por las rutas con gasto: A, B y C)

Cotización → ¿**Trato Directo** o **Compra Ágil**? → Leslie tramita la Orden de Compra (OC) →
Finanzas la emite (registra el N°) → el ingeniero envía la OC al proveedor.

### Reglas clave del correctivo

- **Trato Directo vs Compra Ágil depende de la empresa, no del monto:** si la empresa es la
  **representante exclusiva de la marca** del equipo → **Trato Directo** (requiere un **Informe
  Técnico** con folio, fecha y responsable). Si no lo es → **Compra Ágil** (sin informe técnico).
- **Solo el ingeniero interno asignado** escribe la tarea en SIGEM y cierra la OT (nunca el externo).
- El **Reporte de Servicio** se entrega en **toda** visita y servicio técnico (repare o no); lo
  archiva Cristián Beltrán en la **carpeta física** del equipo.

### Los dos cierres de un caso (concepto central)

Un caso tiene **dos cierres independientes** que no siempre coinciden en el tiempo:

- **Cierre operativo:** el ingeniero cierra la OT en SIGEM cuando el equipo **vuelve a funcionar**.
  Es lo que importa para el servicio clínico y suele ocurrir primero.
- **Cierre documental:** ocurre cuando llega el **Reporte de Servicio** (de visita o servicio
  técnico) y se archiva. Es el respaldo administrativo de que la reparación se hizo.

Si el equipo ya opera (OT cerrada) pero el reporte aún no llega, el caso queda como **pendiente
documental**: operativamente terminado, administrativamente abierto. Para controlarlo, las etapas
de **Visita** y **Servicio técnico** llevan la marca **¿Reporte recibido? (Sí/No)**, y el Panel
lista los casos con reporte en "No" aunque la OT esté cerrada. Las rutas internas (reparación en
terreno y repuestos instalados por el propio ingeniero) **no** generan pendiente documental,
porque no hay reporte externo que esperar.

Sobre el pendiente documental hay **dos responsabilidades**: el **responsable de conseguir el
reporte**, que gestiona directamente con el proveedor su entrega (por defecto el ingeniero de la
OT, p. ej. Ricardo Matus; modificable por caso), y el **responsable administrativo**, que responde
por que esa gestión se cumpla (Cristián Beltrán por defecto). Una misma persona puede ocupar ambos
roles.

---

## 2. El proceso de Mantención Preventiva

Programa anual masivo (la base es de ~893 equipos). Cada equipo tiene su mantención **programada en
la carta** (PMP_2026), donde el mes que corresponde va marcado con una «X». El recorrido de cada
mantención, según el árbol de decisión, es el siguiente.

### El recorrido de una mantención (tronco, del árbol)

1. **Programada** — la carta marca «X» en el mes que toca. Esa «X» por ejecutar alimenta la cola de
   pendientes (MP pendiente del mes; ver §4.3).
2. **¿Quién la ejecuta?**
   - **Interno** — se usa el **protocolo interno** (lista de tareas); se imprime y se entrega.
   - **Externo** — además del protocolo interno, la empresa aporta **su propio protocolo**.
   El protocolo interno por imprimir / entregar es, en sí mismo, un pendiente.
3. **Se ejecuta la MP.**
4. **¿Se hizo?**
   - **Sí** → se registra el código **Sí** (o **Si-RA** si corresponde a una mantención del año
     anterior).
   - **No** → se registra **fecha, observaciones, estado del equipo e ingeniero** (si fue externo,
     más el protocolo de la empresa) y el **código** que explica por qué no se hizo: una causal de
     reprogramación **C1–C8**, o **FS**, **No**, **NU** o **Baja** (ver tabla y causales abajo).
5. **Estado del equipo tras la MP:**
   - **Operativo** → la MP queda **cerrada OK**.
   - **No Operativo** → se **abre una OT** y el equipo entra al circuito correctivo (ver §1 y §4.6).
6. **Oficialización (Borrador → Oficial):** nada es oficial hasta que el resultado se **escribe en
   la carta y esta se recarga**. Ese paso vive solo en los puntos de cruce (ver §4.5).

Cada mantención programada se ejecuta (interno o externo) y se cierra con uno de estos **códigos de
resultado**:

| Código | Significado |
| --- | --- |
| Sí | Mantención Preventiva Realizada |
| Si-RA | Mantención de Año Anterior Realizada |
| C1–C8 | Reprogramada (con causal, ver abajo) |
| FS | Fuera de Servicio |
| No | No Realizada |
| NU | No Ubicable |
| Baja | Equipo Dado de Baja |

**Causales de reprogramación (C1–C8):** C1 imposibilidad de desocupar el equipo del paciente ·
C2 equipo en servicio técnico · C3 equipo no operativo esperando repuestos · C4 equipo en préstamo ·
C5 sin horas-hombre del funcionario SEC · C6 sin horas-hombre del servicio externo · C7 ausencia
justificada del funcionario >15 días · C8 contingencia hospitalaria.

### Cruce con el correctivo

**C2, C3 y Baja son los puntos donde el correctivo se refleja en el preventivo:** un equipo en
servicio técnico con MP programada ese mes da **C2**; uno no operativo esperando repuestos da
**C3**; uno dado de baja da **Baja**. El correctivo es la *causa*; el código de reprogramación es
el *resultado* que se oficializa.

### Resumen ("carta") y mapeo de códigos

Para los tableros se usa un resumen tipo matriz **equipo × mes** con un catálogo reducido de 6
códigos. El mapeo desde los 14 códigos del registro es:

```
Sí, Si-RA                          → E   (ejecutada)
C2                                 → C2
C3                                 → C3
C1, C4, C5, C6, C7, C8, No, NU, FS → R   (reprogramada / no ejecutada)
Baja                               → B
```

Métricas derivadas: **Programadas** = E + C2 + C3 + R ; **Ejecutadas** = E ;
**Por correctivo** = C2 + C3 ; **% avance** = E / Programadas. El registro detallado es la **única
fuente de verdad**; el resumen se calcula a partir de él, nunca se mantiene a mano.

---

## 3. Los pendientes (cola transversal)

Es una **cola única de acción** que cruza todo el sistema: protocolos por subir, reportes por
conseguir, reprogramaciones por gestionar, etc. Cada pendiente apunta a un equipo y tiene tipo,
fecha de vencimiento, prioridad (Alta/Media/Baja), estado (Por hacer/Completado), un responsable de
ejecución y uno administrativo, descripción y subtareas. **La situación (Vencido/Vigente/Completado)
y los días de atraso se calculan en vivo** contra la fecha de hoy.

---

## 4. Automatizaciones y generación automática (los tres módulos)

Principio: la app no es un formulario pasivo. Cuando ocurre un hecho, debe **encadenar** lo que
corresponde —generar tareas, cambiar estados, alimentar la cola de pendientes y proponer el cruce
con la carta preventiva— para que el usuario no tenga que recordarlo. Las reglas marcadas
**(prototipo)** ya están implementadas en los prototipos de referencia; las marcadas **(árbol)**
están definidas en `Arbol_Decision_Integrado.pdf` y deben implementarse en la app integrada.

### 4.1 Comunes a todo registro
- **Autocompletar por N° de inventario (prototipo):** al escribir el inventario en cualquier alta
  (OT, pendiente, mantención) se rellenan solos el equipo, la serie y el servicio desde la base.
- **Herencia del expediente (prototipo):** al abrir una OT, su folio e identidad del equipo viajan
  a todas las etapas (solo lectura); cada folio que se genera (cotización, informe, OC, hoja de
  envío, reporte, guía, baja) queda disponible para los pasos siguientes.

### 4.2 Pendientes — tareas automáticas por tipo (prototipo)
Al crear un pendiente y elegir su **tipo**, se generan solas sus subtareas (si el usuario aún no
escribió ninguna). Plantillas actuales:

- **Reprogramación Mantención Preventiva:** (1) generar reporte de reprogramación · (2) imprimir
  reporte de reprogramación · (3) firma del supervisor de servicio clínico · (4) firma del jefe de
  equipos médicos.
- **Pendiente documental (Reporte no recibido):** (1) gestionar el Reporte de Servicio con el
  proveedor · (2) recibir y verificar el Reporte de Servicio · (3) archivar el reporte en la carpeta
  física (Cristián).
- **Protocolo Interno / Protocolo Externo / Otro:** sin tareas predefinidas (el usuario las agrega).

Las plantillas son editables y la lista debe poder crecer (nuevos tipos con sus tareas).

### 4.3 La cola de pendientes se alimenta sola (árbol)
La cola es transversal y recibe entradas automáticas de los otros dos procesos. Cuando se produce
el hecho, debe aparecer el pendiente correspondiente —con su tipo y, por 4.2, sus tareas—:

- Del **preventivo**: MP por ejecutar (la «X» del mes y las incumplidas/atrasadas); reprogramaciones
  C1–C8 por retomar; protocolos internos por imprimir / entregar.
- Del **correctivo**: reportes de servicio por recibir (cada pendiente documental); repuestos en
  espera; casos (OT) abiertos.

### 4.4 Correctivo — estados y pendiente documental (prototipo)
- **Estado del equipo según la etapa:** enviar a servicio técnico deja el equipo «en servicio
  técnico»; un retorno o un cierre operativo lo devuelven a «Operativo»; abrir una OT con estado
  inicial No Operativo lo deja no operativo. Esto alimenta el Panel de operatividad.
- **Pendiente documental:** si la OT se cierra (cierre operativo) pero ¿Reporte recibido? = No, el
  caso queda como pendiente documental y se muestra aunque la OT figure cerrada; al marcar el reporte
  como recibido se marca también archivado y el caso cierra documentalmente. (Solo visita y servicio
  técnico lo generan; terreno y repuestos instalados por el propio ingeniero, no.)
- **Trato Directo → Informe Técnico:** en la línea de compra, elegir Trato Directo despliega y exige
  el Informe Técnico (folio, fecha, responsable); Compra Ágil lo oculta.

### 4.5 Cruce correctivo → preventivo (árbol)
El correctivo es la causa; lo que se oficializa en la carta es el resultado de la preventiva
afectada. La app debe **proponer** el cruce y aplicar la lógica Borrador → Oficial solo aquí:

- Equipo **en servicio técnico** con MP programada ese mes → **C2** en la carta.
- Equipo **no operativo esperando repuestos** con MP del mes → **C3**.
- Equipo **dado de baja** → **Baja** en la carta.

### 4.6 Preventivo → correctivo (árbol)
Al registrar una mantención cuyo resultado deja el equipo **No Operativo**, corresponde **abrir una
OT** correctiva (el equipo entra al circuito correctivo). En los datos reales varias OT nacen así
(«…al realizar la mantención preventiva, el equipo queda fuera de servicio…»).

## 5. Las cinco vistas

La app se organiza en cinco vistas con navegación lateral (en móvil, menú colapsable).

### 5.1 Panel — el pulso, de un vistazo (solo lectura)

Cabecera con el total de equipos y accesos rápidos para **crear**: caso correctivo, tarea,
mantención. Tres bloques de tarjetas:

- **Operatividad:** casos abiertos · equipos no operativos · en servicio técnico · bajas ·
  pendientes documentales.
- **Programa preventivo:** programadas · ejecutadas · % avance · reprogramadas · por correctivo.
- **Pendientes:** por hacer · vencidos · completados.

Más dos tablas: **equipos críticos** (los que están a la vez en correctivo + preventivo +
pendientes, con su servicio, si tienen caso abierto y cuántos pendientes) y **pendientes próximos /
vencidos**. Las tarjetas y filas usan color para señalar el estado (ver §7).

### 5.2 Pendientes — la cola de acción (gestión completa)

Lista filtrable de todos los pendientes. **Filtros:** por estado, por situación (vencido/vigente),
por prioridad y por responsable; más búsqueda libre. Cada fila muestra equipo, tipo, vencimiento,
días de atraso (en vivo) y situación. **Acciones:** completar / reabrir (un clic), **editar**,
**agregar** nueva tarea y **eliminar**. Al crear o editar se abre un formulario con: equipo
(N° inventario), tipo, descripción, vencimiento, prioridad, estado, responsable de ejecución y
responsable administrativo, y subtareas.

### 5.3 Equipos — el centro de operación (buscar un equipo y gestionarlo)

Es la **vista central** del sistema y la puerta de entrada natural: primero encuentro el equipo,
luego actúo. Un **buscador / filtro** sobre los 893 equipos (por N° de inventario, serie, nombre,
servicio o marca); al encontrar el equipo se abre su **Ficha 360**, donde se ve y se hace todo lo de
ese equipo:

- **Identidad:** N° inventario, equipo, marca, modelo, serie, servicio, unidad, ubicación.
- **Estado actual de un vistazo:** ¿operativo / no operativo?, ¿tiene caso correctivo abierto?,
  ¿está en servicio técnico?, ¿cuántos pendientes tiene y cuántos vencidos?
- **Registrar desde aquí (acción central):** desde la ficha se puede **registrar un preventivo, abrir
  un correctivo (OT) o crear un pendiente** para ese equipo, con su identidad ya precargada. Estos
  tres botones son el corazón de la vista.
- **Preventivo 2026 mes a mes:** el calendario del equipo con el resultado de cada mes.
- **Trazabilidad — historial completo:** las tres historias del equipo en orden —correctivo (sus OT
  y todas las etapas), preventivo (sus mantenciones) y pendientes—, para seguir todo lo que le ha
  pasado y saber en qué estado está.
- **Editar** los datos del equipo.

Esta vista materializa el objetivo del sistema: cada equipo con su estado, su historia y sus
acciones en un solo lugar (control y trazabilidad).

### 5.4 Correctivo — casos + Expediente (gestión completa del ciclo)

Lista de casos (OT) con su estado, filtrable por Abierto / Cerrado. Acción: **Nuevo caso**
(crear OT). Al abrir un caso se entra a su **Expediente completo**: los datos de la OT (heredados a
todas las etapas) y un **menú de acciones** para registrar cada etapa asociada por folio, en el
estilo "registro en un clic":

- **Reparar en terreno** → tarea realizada · estado final · cierra.
- **Línea de compra** → cotización → OC. **Subformulario condicional:** si es **Trato Directo**,
  aparece el **Informe Técnico** (N°, fecha, responsable); con Compra Ágil, se oculta.
- **Repuestos** → reparación · estado · cierra.
- **Visita técnica** → datos de la visita y del Reporte de Servicio · **¿Reparó?**
  (subformulario condicional: si reparó, pide tarea, estado y cierre) · **¿Reporte recibido?** y
  responsables (para el pendiente documental).
- **Servicio técnico (envío)** → hoja de envío · retorno (fecha, guía, estado) ·
  **subformulario condicional:** si vuelve No Operativo, pide la decisión de reevaluación ·
  **¿Reporte recibido?** y responsables.
- **Cerrar caso** → fecha de cierre en SIGEM (cierre operativo).
- **Dar de baja** → documento de baja (folio, responsable, fecha, motivo).

Toda etapa **hereda** del expediente la identidad del equipo y el técnico (solo lectura), y los
folios que va generando quedan disponibles para los pasos siguientes.

### 5.5 Preventivo — avance + registro (gestión: registrar mantención)

Dos pestañas:

- **Resumen:** las métricas del programa, **avance por mes** y **avance por servicio**.
- **Registro:** tabla filtrable de las mantenciones (equipo, mes, resultado, fecha, ingeniero…).

Acción: **Registrar mantención** (equipo, mes, ejecución interno/externo —subformulario
condicional: si es externo, empresa—, resultado/código, fecha, ingeniero, protocolos, observación).

---

## 6. Campos heredables (la OT es la raíz)

Al abrir la OT se fija un **núcleo heredable** que viaja a todas las etapas y es de solo lectura
(salvo el responsable): **Folio SIGEM, Equipo, N° Inventario, N° Serie, Servicio, Técnico asignado**.
El **estado del equipo** se hereda como "último estado conocido" y cada etapa lo actualiza
(la ruta C lo lleva a "Servicio Técnico"; retornos y cierres lo devuelven a Operativo); alimenta el
Panel de operatividad. Los **folios que genera el expediente** quedan disponibles para los pasos
siguientes: N° cotización → N° informe técnico → N° OC → N° hoja de envío → N° reporte de servicio →
folio guía de despacho → folio documento de baja.

---

## 7. Diseño (sobrio, de herramienta clínica)

No decorativo: el **estado se lee por color**.

- **Verde** = operativo / ejecutado / al día.
- **Naranja** = pendiente / reprogramado / en proceso de gestión.
- **Rojo** = crítico / no operativo / vencido.
- **Verde-azulado oscuro** = institucional / encabezados / informativo.

La **referencia visual son los prototipos** `mantencion_correctiva_hhha.html` y `pendientes-app-3.html`: estética sobria en **tonos verde-azulados** (verdes profundos tipo `#0d4f4f` / `#13302f` y grises azulados como `#26424d`), naranja reservado para lo pendiente/atrasado y rojo para lo crítico. Inspecciónalos para tomar de ahí la paleta exacta, la tipografía y el espaciado, en lugar de fijar colores aquí.
Navegación lateral + contenido principal; **responsive a móvil** (menú colapsable, tarjetas y tablas
que se adaptan). Tipografía legible, densidad de información alta pero ordenada. Todo en **español**.

---

## 8. Personas y roles del proceso

(Para entender el flujo; **no** hay control de acceso: la app es de un solo usuario.)

- **Servicio clínico** — reporta la falla y genera la OT en SIGEM.
- **Jefe de Equipamiento Clínico** — asigna la OT a un ingeniero.
- **Ingeniero interno asignado** — repara en terreno, cotiza, genera el informe técnico, envía la
  OC, coordina visitas, escribe la tarea en SIGEM y cierra. Los **10 ingenieros**: Carlos
  Bahamondes Seguel, Cristián Beltrán Oviedo, Cristina Rozas Urrutia, Daniel Díaz Neira, Ignacio
  Berner Bergara, Macarena Toledo, Marco Ulloa, Matías Soazo Garrido, Ricardo Matus Aroca, Tito
  Millapán Riquelme (+ **Personal Externo**).
- **Leslie** — tramita la Orden de Compra. **Finanzas** — la emite (registra el N°).
- **Ingeniero externo / proveedor** — realiza la visita o el servicio técnico y entrega el Reporte.
- **Cristián Beltrán** — archiva los Reportes de Servicio en la carpeta física y es el responsable
  administrativo de los pendientes documentales.

---

## 9. Métricas de aceptación

Con `datos_semilla.json` recién cargado, el Panel debe mostrar: casos abiertos **11**, no operativos
**11**, en servicio técnico **8**, bajas **0**, pendientes documentales **2**; preventivo programadas
**1234**, ejecutadas **888**, % avance **72%**, reprogramadas **299**, por correctivo **47**;
pendientes total **59** (por hacer **54**, completados **5**; vencidos/vigentes según la fecha).
Equipos críticos: `2-013590`, `2-110571`, `2-119890`, `2-119891`, `2-121203`. Estas cifras se
derivan de `datos_semilla.json`; tu implementación debe reproducirlas al cargar la semilla.
