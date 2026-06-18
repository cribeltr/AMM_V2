# 03 · Esquema de Datos — Sistema de Gestión MP 2026 (HHHA)

Estructura de `datos_semilla.json`, la semilla con la que arranca la app. Acompaña a `CLAUDE.md` y a
`02_Especificacion_Funcional.md`.

## Convenciones

- **Todos los campos son texto (`string`)**, incluidos números de inventario, serie, folios, montos
  y fechas. Es deliberado: así se conservan los ceros a la izquierda (`2-013590`) y los formatos.
- **Fechas** en formato `dd-mm-aaaa` (p. ej. `06-04-2026`). Una cadena vacía `""` significa "sin
  dato".
- **Vínculos entre entidades:**
  - Las etapas correctivas se unen a su OT por **`folio`** (el folio SIGEM).
  - El preventivo y los pendientes se unen al equipo por **`inv`** (N° de inventario). La identidad
    del equipo (equipo, marca, modelo, serie, servicio, unidad, ubicación) se obtiene uniendo por
    `inv` con `equipos`.
- La app puede añadir internamente un identificador propio a cada registro para manejarlos; no es
  necesario que venga en la semilla.

## Forma general

```json
{
  "equipos":     [ ... ],
  "preventivo":  [ ... ],
  "pendientes":  [ ... ],
  "correctivo": {
    "ot":                [ ... ],
    "lineaCompra":       [ ... ],
    "repuestos":         [ ... ],
    "reparacionTerreno": [ ... ],
    "visitas":           [ ... ],
    "servicioTecnico":   [ ... ],
    "bajas":             [ ... ]
  },
  "catalogos": { ... },
  "criticos": [ "2-013590", "2-110571", "2-119890", "2-119891", "2-121203" ]
}
```

Conteos en la semilla: equipos **893**, preventivo **1242**, pendientes **59**, correctivo.ot **15**
(11 abiertas, 4 cerradas), lineaCompra **4**, visitas **4**, servicioTecnico **9**, reparacionTerreno
**1**, repuestos **0**, bajas **0**.

---

## equipos[]

El inventario. `inv` es la clave.

| Campo | Tipo | Notas |
| --- | --- | --- |
| `inv` | texto | N° de inventario. **Clave.** Conserva ceros a la izquierda |
| `equipo` | texto | Descripción (p. ej. "Ventilador Mecánico") |
| `servicio` | texto | Servicio clínico (p. ej. "UPC Adulto") |
| `unidad` | texto | Unidad dentro del servicio |
| `ubic` | texto | Ubicación física |
| `marca` | texto |  |
| `modelo` | texto |  |
| `serie` | texto | N° de serie. Conserva ceros a la izquierda |

## correctivo.ot[] — Orden de Trabajo (raíz del expediente)

| Campo | Tipo | Notas |
| --- | --- | --- |
| `folio` | texto | Folio SIGEM. **Clave del expediente** |
| `fecha` | fecha | Fecha de la OT |
| `tecnico` | texto | Ingeniero asignado (del catálogo) |
| `req` | texto | Requerimiento / falla reportada |
| `equipo` | texto | Heredado del equipo |
| `inv` | texto | N° inventario del equipo |
| `serie` | texto | Serie del equipo |
| `estIni` | texto | Estado inicial: `Operativo` / `No Operativo` |
| `servicio` | texto | Servicio clínico de origen |
| `evento` | texto | Estado del caso: `Abierto` / `Cerrado` |
| `cierre` | fecha | Fecha de cierre en SIGEM (si está cerrado) |

## correctivo.lineaCompra[] — cotización y OC (compartida por A, B, C)

| Campo | Tipo | Notas |
| --- | --- | --- |
| `folio` | texto | Vincula a la OT |
| `ruta` | texto | Ruta que originó la compra (repuestos / visita / servicio técnico) |
| `fechaCot` | fecha | Fecha de solicitud de cotización |
| `prov` | texto | Proveedor cotizado (del catálogo de empresas) |
| `nCot` | texto | N° de cotización |
| `monto` | texto | Monto cotizado |
| `tipo` | texto | `Trato Directo` / `Compra Ágil` |
| `nInf` | texto | N° (folio) Informe Técnico — **solo Trato Directo** |
| `fInf` | fecha | Fecha del informe técnico — **solo Trato Directo** |
| `respInf` | texto | Responsable del informe — **solo Trato Directo** |
| `nOC` | texto | N° de OC (lo emite Finanzas) |
| `fOC` | fecha | Fecha de emisión de la OC |
| `descOC` | texto | Descripción de la OC |
| `fEnvio` | fecha | Fecha de envío de la OC al proveedor |

## correctivo.reparacionTerreno[] y correctivo.repuestos[]

Misma forma (cierre directo tras reparar):

| Campo | Tipo | Notas |
| --- | --- | --- |
| `folio` | texto | Vincula a la OT |
| `fecha` | fecha | Fecha de la reparación / cierre |
| `desc` | texto | Descripción de la tarea realizada |
| `estFinal` | texto | Estado final del equipo (`Operativo`) |

## correctivo.visitas[] — visita técnica

| Campo | Tipo | Notas |
| --- | --- | --- |
| `folio` | texto | Vincula a la OT |
| `fecha` | fecha | Fecha coordinada de la visita |
| `prov` | texto | Proveedor / empresa |
| `ingExt` | texto | Nombre del ingeniero externo |
| `nRep` | texto | N° del Reporte de Servicio (se entrega siempre) |
| `fRep` | fecha | Fecha del reporte |
| `arch` | texto | Archivado en carpeta física (Sí/No) — responsable: Cristián Beltrán |
| `reparo` | texto | ¿Reparó? `Sí` / `No` (necesita repuestos) |
| `desc` | texto | Tarea realizada — **solo si reparó** |
| `estFinal` | texto | Estado final — **solo si reparó** (`Operativo`) |
| `cierre` | fecha | Fecha de cierre — **solo si reparó** |
| `repRecibido` | texto | ¿Reporte recibido? `Sí` / `No` · si `No` → **pendiente documental** |
| `respCons` | texto | Responsable de conseguir el reporte (por defecto, el de la OT) |
| `respAdm` | texto | Responsable administrativo (Cristián Beltrán por defecto) |

## correctivo.servicioTecnico[] — envío a servicio técnico

| Campo | Tipo | Notas |
| --- | --- | --- |
| `folio` | texto | Vincula a la OT |
| `nHoja` | texto | N° (folio) de la hoja de envío |
| `respEnvia` | texto | Responsable que envía (normalmente el asignado) |
| `fEnvio` | fecha | Fecha de envío (estado → Servicio Técnico) |
| `empresa` | texto | Empresa / servicio técnico destino |
| `nRep` | texto | N° del Reporte de Servicio (se entrega siempre) |
| `fRep` | fecha | Fecha del reporte |
| `arch` | texto | Archivado en carpeta física (Sí/No) |
| `fRetorno` | fecha | Fecha de retorno |
| `guia` | texto | Folio de la guía de despacho |
| `estRetorno` | texto | Estado al retorno: `Operativo` / `No Operativo` |
| `decision` | texto | Decisión de reevaluación — **solo si No Operativo** (repuestos/visita/reenvío/baja) |
| `repRecibido` | texto | ¿Reporte recibido? `Sí` / `No` · si `No` → **pendiente documental** |
| `respCons` | texto | Responsable de conseguir el reporte |
| `respAdm` | texto | Responsable administrativo |

## correctivo.bajas[] — baja del equipo

| Campo | Tipo | Notas |
| --- | --- | --- |
| `folio` | texto | Vincula a la OT |
| `folioDoc` | texto | Folio del documento de baja |
| `resp` | texto | Responsable interno de la baja |
| `fecha` | fecha | Fecha de la baja |
| `motivo` | texto | Motivo de la baja |

> (En la semilla, `repuestos` y `bajas` vienen vacíos; sus campos son los descritos arriba.)

## preventivo[] — registro de mantenciones

Una fila por mantención programada/ejecutada. La identidad del equipo se obtiene por `inv`.

| Campo | Tipo | Notas |
| --- | --- | --- |
| `inv` | texto | N° de inventario del equipo |
| `mes` | texto | `Enero` … `Diciembre` |
| `ejec` | texto | Ejecución: `Interno` / `Externo` |
| `emp` | texto | Empresa (si es externo) |
| `res` | texto | Resultado: uno de los 14 códigos (`Sí`, `Si-RA`, `C1`–`C8`, `FS`, `No`, `NU`, `Baja`) |
| `fec` | fecha | Fecha de ejecución |
| `est` | texto | Estado del equipo |
| `ing` | texto | Ingeniero |
| `pi` | texto | Protocolo interno (subido / pendiente) |
| `pe` | texto | Protocolo externo (subido / pendiente) |
| `obs` | texto | Observación |

## pendientes[] — cola de acción

| Campo | Tipo | Notas |
| --- | --- | --- |
| `inv` | texto | N° de inventario del equipo |
| `equipo` | texto | Descripción del equipo |
| `serie` | texto | Serie del equipo |
| `tipo` | texto | Tipo de pendiente (protocolo, reporte, reprogramación…) |
| `vence` | fecha | Fecha de vencimiento |
| `dias` | texto | (Informativo) — la app **recalcula** los días de atraso en vivo |
| `situacion` | texto | (Informativo) — la app **recalcula** en vivo: `Vencido`/`Vigente`/`Completado` |
| `estado` | texto | `Por hacer` / `Completado` |
| `prioridad` | texto | `Alta` / `Media` / `Baja` |
| `respEjec` | texto | Responsable de ejecución |
| `respAdm` | texto | Responsable administrativo |
| `enEspera` | texto | Marca de "en espera" |
| `desc` | texto | Descripción |
| `tareas` | texto | Subtareas |
| `completado` | fecha | Fecha de completado |
| `creado` | fecha | Fecha de creación |

> `dias` y `situacion` vienen en la semilla por comodidad, pero **no son fuente de verdad**: la app
> los calcula contra la fecha de hoy (Completado → Completado; `vence` < hoy → Vencido; si no →
> Vigente).

## catalogos

Listas que alimentan los desplegables. Claves presentes:

- `ingenieros` — 10 ingenieros + `Personal Externo`.
- `estadoEquipo` — `Operativo` / `No Operativo`.
- `tipoCompra` — `Trato Directo` / `Compra Ágil`.
- `resultadoVisita` — resultado de la visita (reparó / no).
- `estadoEvento` — `Abierto` / `Cerrado`.
- `decisionReev` — decisiones de reevaluación al retorno (repuestos / visita / reenvío / baja).
- `empresas` — proveedores / servicios técnicos (**editable** por la persona).
- `servicios` — servicios clínicos (**editable**).
- `resultadoMP` — los 14 códigos de resultado del preventivo.
- `ejecucionMP` — `Interno` / `Externo`.

## criticos[]

Lista de N° de inventario de los equipos que están **a la vez** en correctivo, preventivo y
pendientes (atención integral). En la semilla: `2-013590`, `2-110571`, `2-119890`, `2-119891`,
`2-121203`. La app puede recalcularla, pero debe coincidir con esta lista para los datos semilla.
