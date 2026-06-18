# Plan de etapas (boceto sugerido)

Un punto de partida para construir el sistema con Claude Code. **No es una imposición:** el mensaje
de arranque le pide a Claude Code que **proponga su propio plan**; usa este boceto para contrastarlo,
ver que no falte nada y aprobarlo con confianza. El orden busca tener algo funcionando pronto y dejar
lo más delicado (automatizaciones y métricas) para cuando la base ya es sólida.

---

## Etapa 0 — Cimientos: datos y guardado
**Objetivo:** que la app cargue los datos reales y guarde de forma segura, antes de cualquier
pantalla. Estructura del estado en memoria a partir de `03_Esquema_de_Datos.md`; carga de
`datos_semilla.json`; persistencia en este orden: archivo del computador (File System Access API en
Chrome/Edge) → respaldo en `localStorage` → exportar / importar `.json`. N° de inventario y serie
como **texto**; fechas `dd-mm-aaaa`.
**Listo cuando:** la app levanta con 893 equipos, 15 casos, 1.242 mantenciones y 59 pendientes; un
cambio cualquiera sobrevive al recargar y queda escrito en el archivo vinculado.

## Etapa 1 — Esqueleto e identidad visual
**Objetivo:** el armazón de la app y su estilo. Navegación de las cinco vistas (en móvil, menú
colapsable); lenguaje visual tomado de los prototipos (`mantencion_correctiva_hhha.html` y
`pendientes-app-3.html`): sobrio, verde-azulado, con verde = ok, naranja = pendiente, rojo = crítico.
Responsive de entrada.
**Listo cuando:** se navega entre las cinco vistas (aunque estén vacías) y se ve y se siente como los
prototipos, en computador y en móvil.

## Etapa 2 — Equipos: el centro (la vista clave)
**Objetivo:** la vista Equipos como puerta de entrada. Buscador / filtro sobre los 893 equipos; Ficha
360 con identidad, estado actual, calendario preventivo mes a mes y los tres historiales
(correctivo, preventivo, pendientes); autocompletar identidad por N° de inventario.
**Listo cuando:** busco un equipo, abro su ficha y veo su estado y toda su historia. (Los botones de
registrar vienen en la etapa 4.)

## Etapa 3 — Motor de formularios y la cola de pendientes
**Objetivo:** la mecánica de altas/edición reutilizable, estrenada con los pendientes (el módulo con
prototipo más claro). Formularios con campos condicionales; cola de pendientes con filtros (estado,
situación, prioridad, responsable) y cálculo **en vivo** de situación y días de atraso; crear / editar
/ completar / eliminar; **plantillas de tareas por tipo** (§4.2: reprogramación, pendiente documental…).
**Listo cuando:** creo un pendiente de "Reprogramación" y aparecen solas sus tareas; los filtros y los
días de atraso responden a la fecha de hoy.

## Etapa 4 — Registrar desde el equipo + ciclo correctivo
**Objetivo:** que desde la ficha del equipo se registre un **preventivo, un correctivo (OT) o un
pendiente** con la identidad precargada; y el ciclo correctivo completo: alta de OT, expediente por
folio y las etapas (reparación en terreno, línea de compra —con Informe Técnico si es Trato Directo—,
repuestos, visita, servicio técnico, baja), con herencia del folio y de la identidad.
**Listo cuando:** abro una OT desde un equipo, registro sus etapas y la cierro; el expediente muestra
todo lo del folio.

## Etapa 5 — Preventivo y sus registros
**Objetivo:** la vista Preventivo (resumen con avance por mes y por servicio + registro filtrable) y
el alta de mantención siguiendo el recorrido del árbol (§2): interno/externo, protocolos, resultado/
código, estado del equipo.
**Listo cuando:** registro una mantención y el resumen y el calendario del equipo se actualizan.

## Etapa 6 — Automatizaciones y cruces (§4)
**Objetivo:** conectar los tres mundos. Cambios de estado del equipo según la etapa correctiva;
**pendiente documental** cuando la OT cierra sin reporte recibido; la cola que **se alimenta sola**
desde preventivo y correctivo; **abrir OT** cuando una MP deja el equipo No Operativo; y **proponer el
cruce C2 / C3 / Baja** hacia la carta (lógica Borrador → Oficial solo en esos puntos).
**Listo cuando:** marcar "¿Reporte recibido? = No" genera el pendiente documental; un equipo en
servicio técnico con MP del mes propone C2.

## Etapa 7 — Panel y verificación de métricas
**Objetivo:** el Panel (operatividad, preventivo, pendientes, equipos críticos, próximos/vencidos) y
el cuadre de cifras. Contrastar con la sección de **Aceptación** del `CLAUDE.md`.
**Listo cuando:** el Panel muestra casos abiertos 11, no operativos 11, en servicio técnico 8,
documentales 2, preventivo 1234/888/72 %/299/47, y los cinco equipos críticos correctos.

## Etapa 8 — Pulido
**Objetivo:** detalles de uso. Revisión móvil, mensajes y confirmaciones, casos borde, recordatorio de
"guardar en archivo" y de respaldo. Repaso final de las tres piezas de documentación contra lo
construido.
**Listo cuando:** la herramienta se siente terminada y cómoda para el uso diario.

---

### Sugerencia para trabajar con Claude Code
Avanza **una etapa a la vez**: que construya, la pruebas, y recién entonces sigue. Al cierre de cada
etapa, pídele que verifique su "Listo cuando" antes de continuar. Si algo del proceso no calza con tu
realidad, díselo en el momento: corrige la documentación y sigue.
