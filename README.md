# Sistema de Gestión MP 2026 — HHHA

Aplicación **local, de un solo usuario y sin servidor** para la gestión y
trazabilidad de los equipos clínicos del Hospital Hernán Henríquez Aravena.
El eje es el **equipo**: se busca, se abre su ficha 360 y desde ahí se registra
un preventivo, un correctivo o un pendiente y se ve toda su historia.

El entregable es **`index.html`**: un único archivo autónomo, sin internet, sin
dependencias por CDN y con los datos reales (`datos_semilla.json`) ya
incrustados. **Se abre con doble clic.**

## Uso

1. Abre `index.html` con doble clic (idealmente **Chrome o Edge** de escritorio).
2. Arranca con los datos cargados: 893 equipos, 15 casos, 1.242 mantenciones y
   59 pendientes.
3. Para que tus cambios queden en un archivo de tu computador, pulsa
   **«Vincular archivo»** (barra lateral): eliges un `.json` y desde ahí cada
   cambio se autoguarda. Al volver, **«Abrir»** recupera el trabajo.

### Cómo se guardan los datos (en este orden)

1. **Archivo del computador** vía *File System Access API* (Chrome/Edge de
   escritorio): autoguardado en el `.json` que vinculas. *Modo recomendado.*
2. **Respaldo en `localStorage`** del navegador, siempre activo.
3. **Exportar / Importar** `.json` manual, como copia de seguridad y para mover
   los datos entre equipos.

> Si abres el archivo con `file://` y el navegador no expone la *File System
> Access API*, la app **igual funciona** con respaldo en navegador +
> exportar/importar (lo avisa en la barra lateral). Para autoguardado en archivo
> usa Chrome/Edge.

## Las cinco vistas

- **Panel** — operatividad, programa preventivo, pendientes, equipos críticos y
  pendientes próximos/vencidos. Solo lectura, con accesos rápidos para crear.
- **Equipos** — el centro: buscador sobre los 893 equipos + ficha 360 (identidad,
  estado, calendario preventivo y trazabilidad), con botones para registrar
  preventivo / correctivo / pendiente.
- **Correctivo** — casos (OT) y **expediente por folio SIGEM**: reparación en
  terreno, línea de compra (Informe Técnico solo en Trato Directo), repuestos,
  visita, servicio técnico, baja y cierre.
- **Preventivo** — resumen (avance por mes y por servicio) y registro filtrable;
  alta de mantención.
- **Pendientes** — cola de acción con filtros y cálculo **en vivo** de situación
  y días de atraso.

## Automatizaciones (§4 de la especificación)

- Autocompletar identidad por N° de inventario y herencia del folio/identidad en
  las etapas del expediente.
- Plantillas de subtareas por tipo de pendiente.
- Estado del equipo derivado del correctivo (Operativo / No Operativo / Servicio
  Técnico / Baja).
- Pendiente documental cuando una visita/servicio técnico cierra con «Reporte
  recibido = No».
- Proponer abrir OT cuando una MP deja el equipo No Operativo.
- Proponer el cruce C2 / C3 / Baja hacia la carta preventiva.

## Verificación de métricas (Aceptación)

Con la semilla recién cargada, el Panel reproduce: casos abiertos **11**, no
operativos **11**, en servicio técnico **8**, bajas **0**, documentales **2**;
preventivo programadas **1234**, ejecutadas **888**, **72 %**, reprogramadas
**299**, por correctivo **47**; pendientes **59** (por hacer **54**, completados
**5**). Equipos críticos: `2-013590`, `2-110571`, `2-119890`, `2-119891`,
`2-121203`.

## Desarrollo

El código fuente vive en `src/` y se ensambla en el `index.html` único:

```
src/styles.css   identidad visual (paleta de los prototipos)
src/logic.js     núcleo de lógica pura, sin DOM (métricas, estados, fechas)
src/app.js       interfaz, persistencia, motor de formularios y automatizaciones
src/seed.json    datos semilla (copia de datos_semilla.json)
build.js         inserta CSS, semilla y JS en index.html
```

Comandos:

```bash
npm run build     # genera index.html
npm test          # logic.test.js + build + ui.smoke.js (requiere jsdom)
```

- `test/logic.test.js` verifica el núcleo contra la sección de Aceptación.
- `test/ui.smoke.js` bootea la app en jsdom y recorre las cinco vistas.

La documentación original del proyecto (brief, especificación funcional, esquema
de datos, prototipos y árbol de decisión) está en `docs/`.

## App independiente: Gestión de Pendientes · Equipos Médicos

`pendientes_equipos.html` es una **segunda app autónoma**, enfocada solo en la
cola de pendientes, en un único archivo (sin librerías ni red). Incluye cuatro
vistas (Tabla con ficha expandible, Tablero kanban con arrastre, Calendario y
Carga), KPIs clicables, recordatorio de vencidos, filtros/búsqueda, formulario
con autocompletado por inventario y plantillas de tareas por tipo, acciones
masivas, y **exportación a `.xlsx` construida a mano** (OOXML + ZIP con CRC32,
sin SheetJS), CSV con BOM UTF-8 y JSON. Persiste en `localStorage`
(`pendientes_equipos`) con `try/catch` y semilla embebida. Se abre con doble
clic. Pruebas en `test/pendientes.smoke.js`.
