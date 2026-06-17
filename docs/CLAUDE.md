# CLAUDE.md — Sistema de Gestión MP 2026 (HHHA)

Brief del proyecto para construir, **desde cero**, la aplicación de gestión de mantención de
equipos clínicos del **Hospital Hernán Henríquez Aravena (HHHA)**. Este archivo es el punto de
partida; el detalle está repartido en tres documentos que debes leer antes de escribir código:

1. **`CLAUDE.md`** (este archivo) — contexto, alcance y arquitectura. **Léelo primero.**
2. **`02_Especificacion_Funcional.md`** — el proceso completo (correctivo, preventivo y
   pendientes), las cinco vistas, las reglas de negocio, la gestión (altas/edición/cierre), las
   **automatizaciones** (§4: tareas que se generan solas por tipo de pendiente, cómo se alimenta la
   cola, cambios de estado y los cruces C2/C3/Baja) y las métricas que deben cuadrar.
3. **`03_Esquema_de_Datos.md`** — el modelo de datos: cada entidad, sus campos y sus tipos.

Y estos insumos:

- **`datos_semilla.json`** — los datos reales actuales (893 equipos, 15 casos correctivos con sus
  rutas, 1.242 mantenciones preventivas, 59 pendientes y los catálogos). La app arranca con estos
  datos ya cargados.
- **`Sistema_Gestion_MP2026_Integrado.xlsx`** — el **sistema actual en planilla Excel** (15 hojas:
  tablero, registro de mantenciones, catálogos, equipos y una hoja por etapa correctiva). Es la
  fuente de la que se extrajo `datos_semilla.json`; sirve como referencia del sistema vigente y de
  las relaciones entre datos. No hace falta para ejecutar la app, pero ayuda a entender el dominio.
- **`mantencion_correctiva_hhha.html`** — **prototipo de referencia del módulo correctivo**, hecho
  por el responsable, autónomo (sin internet, dependencias embebidas) y con la base real de equipos.
  Es la referencia de UX y de lógica de todo lo correctivo: expedientes por folio, alta de OT, las
  cuatro rutas, los dos cierres y los pendientes documentales. Replica su lenguaje visual y su forma
  de operar.
- **`pendientes-app-3.html`** — **prototipo de referencia del módulo de pendientes** (tablero, ficha
  de equipo, pendientes por tipo), también autónomo y con datos reales. Referencia de UX y lógica
  para la cola de pendientes.
- **`Arbol_Decision_Integrado.pdf`** — **diagrama del proceso completo integrado**: cómo se conectan
  el preventivo, el correctivo, la línea de compra y la capa de pendientes, con todas las rutas,
  causales (C1–C8) y cruces (C2/C3/Baja). Es la referencia del flujo de negocio de punta a punta.

> Toma de los prototipos el **lenguaje visual** (sobrio, tonos verde-azulados) y la **forma de
> operar**; el árbol fija el **proceso**. Los prototipos cubren correctivo y pendientes; la app
> final integra las cinco vistas de la especificación, así que **Panel, Equipos y Preventivo se
> construyen en el mismo estilo**. Si reutilizas código de los prototipos, mantén el resultado
> **autónomo y sin dependencias por CDN**.

---

## Para quién es y para qué

La usa **una sola persona**: Cristián Beltrán, encargado de Equipamiento Clínico del HHHA. Su
objetivo real no es llenar planillas, sino **saber en todo momento el estado de cada equipo y
asegurar su operatividad**. La app debe responder rápido a preguntas como: ¿qué equipos están no
operativos ahora?, ¿qué casos llevan más días abiertos?, ¿qué reportes me faltan?, ¿cómo va el
programa preventivo?, ¿qué tengo pendiente y vencido?

Maneja tres mundos conectados:

- **Correctivo** — reparar equipos que fallan (el corazón del proceso, con cuatro rutas).
- **Preventivo** — el programa anual de mantenciones (~893 equipos, registro mes a mes).
- **Pendientes** — una cola única de tareas transversales (protocolos, reportes, reprogramaciones…).

**El eje de todo es el equipo.** En el fondo, esto es una herramienta de **gestión y trazabilidad de
equipos clínicos** (un ERP/CRM ligero de mantención, de uso personal). La vista **Equipos es el
centro de operación**: la persona busca un equipo y, desde su ficha, **registra un preventivo, un
correctivo o un pendiente** y ve **toda su historia**. Cada equipo debe tener, en un solo lugar, su
**estado, su historial y sus acciones** —eso es control y trazabilidad—.

---

## Qué construir (alcance y arquitectura)

**Una aplicación que no solo registra, sino que gestiona y da trazabilidad**: la persona busca un
equipo y desde su ficha registra preventivos, correctivos y pendientes; crea, edita, avanza y cierra
casos; administra su cola de pendientes; y consulta en todo momento el estado de cada equipo y su
historia completa. Fácil de usar, pensada también para móvil.

### Arquitectura: app local de un solo usuario (sin nube)

Es de uso **personal**, no multiusuario. **No** lleva servidor, base de datos centralizada, login
ni roles. Mantenlo simple y portátil:

- **Un único archivo HTML autónomo**, que se abre con doble clic, **sin instalar ni servir nada** y
  **sin conexión a internet**. (Si en desarrollo prefieres separar HTML/CSS/JS, perfecto, pero el
  entregable final para la persona debe ser un solo `.html` que funcione con doble clic. No
  introduzcas dependencias que requieran un servidor para abrir la app.)
- **Sin frameworks ni librerías externas por CDN**: HTML, CSS y JavaScript "a mano". Esto evita
  romper el funcionamiento offline y mantiene el archivo estable en el tiempo.
- **Datos incrustados** en el archivo como semilla inicial (el contenido de `datos_semilla.json`).

### Persistencia (importante para uso personal)

El punto delicado es **dónde se guardan los cambios**. Implementa esta estrategia, en este orden:

1. **Guardado en un archivo del computador** vía **File System Access API**
   (`showSaveFilePicker` / `showOpenFilePicker`), disponible en **Chrome y Edge de escritorio**.
   La persona vincula una vez un archivo `.json` y desde ahí **cada cambio se autoguarda** en él.
   Al volver, "Abrir archivo…" recupera el trabajo. Este es el modo recomendado: los datos viven
   en un archivo propio, no dentro del navegador.
2. **Respaldo en `localStorage`** del navegador, siempre activo, por si no hay archivo vinculado.
3. **Exportar / Importar** un `.json` manualmente (botón de descarga), como copia de seguridad y
   para mover los datos entre equipos.

Si el navegador no soporta File System Access API, la app igual debe funcionar con localStorage +
exportar/importar, avisándolo con claridad en la interfaz.

---

## Reglas que no se pueden romper (resumen; detalle en la especificación)

- **N° de inventario y N° de serie son texto**, nunca números: conservan ceros a la izquierda
  (p. ej. `2-013590`). Vale lo mismo para folios y números de documento.
- **La situación y los días de atraso de los pendientes se calculan en vivo** contra la fecha de
  hoy; no se guardan fijos. (Completado → Completado; vence < hoy → Vencido; si no → Vigente.)
- **El resumen del preventivo se deriva del registro** de mantenciones; no se mantiene a mano.
- **Trato Directo vs Compra Ágil depende de la empresa, no del monto** (ver especificación).
- **Solo el ingeniero interno cierra la OT**; el externo nunca.
- Todo el expediente correctivo se agrupa por su **folio SIGEM** (la raíz; todo cuelga de él).

---

## Aceptación (cómo saber que está bien)

Con los datos de `datos_semilla.json` recién cargados, la app debe reproducir exactamente estas
cifras en el Panel (las del programa son independientes de la fecha; las de pendientes que dependen
del calendario —vencidos/vigentes— variarán con el día):

- **Operatividad:** casos abiertos = **11**, equipos no operativos = **11**, en servicio técnico =
  **8**, bajas = **0**, pendientes documentales = **2**.
- **Preventivo:** programadas = **1234**, ejecutadas = **888**, % avance = **72%**,
  reprogramadas = **299**, por correctivo = **47**.
- **Pendientes:** total = **59**, por hacer = **54**, completados = **5** (vencidos/vigentes según
  la fecha actual).
- **Equipos críticos** (están a la vez en correctivo, preventivo y pendientes):
  `2-013590`, `2-110571`, `2-119890`, `2-119891`, `2-121203`.

Además, debe ser posible, sin errores: crear una OT y verla en su expediente; registrar cada
etapa (reparación en terreno, línea de compra, repuestos, visita, servicio técnico, baja) con sus
campos condicionales; cerrar un caso (y que las métricas se actualicen); registrar una mantención;
crear/editar/completar/eliminar un pendiente; y editar un equipo. Todo debe **persistir** al
recargar.

---

## Cómo empezar (sugerido)

1. Lee este archivo, luego `02_Especificacion_Funcional.md` y `03_Esquema_de_Datos.md`, abre
   e inspecciona los prototipos `mantencion_correctiva_hhha.html` y `pendientes-app-3.html`, y
   revisa el diagrama `Arbol_Decision_Integrado.pdf` para entender el comportamiento y el proceso.
2. Propón un plan breve por etapas **antes** de escribir código (estructura del estado y
   persistencia → vistas de consulta → formularios de gestión → verificación de métricas).
3. Construye con los datos de `datos_semilla.json` cargados desde el inicio.
4. Verifica contra la sección de Aceptación.

> Mantén la app en **español** y con un tono sobrio de herramienta clínica (ver el bloque de
> diseño en la especificación).
