# LÉEME — Cómo pedirle a Claude Code que construya la app

Esta carpeta tiene todo lo que Claude Code necesita para crear, desde cero, tu aplicación de
gestión de mantención de equipos clínicos (HHHA). Es para **uso personal tuyo**: una app que se
abre con doble clic, sin servidores ni cuentas.

## Qué hay en la carpeta

| Archivo | Para qué sirve |
| --- | --- |
| `CLAUDE.md` | **Pieza 1 — Contexto y arquitectura.** Claude Code lo lee primero, solo. Explica para quién es, qué construir y cómo debe guardar los datos. |
| `02_Especificacion_Funcional.md` | **Pieza 2 — Especificación.** El proceso completo (correctivo, preventivo, pendientes), las cinco vistas, la gestión y las reglas. |
| `03_Esquema_de_Datos.md` | **Pieza 3 — Datos.** Cada entidad, sus campos y tipos. |
| `datos_semilla.json` | Tus datos reales actuales (893 equipos, 15 casos, 1.242 mantenciones, 59 pendientes). La app arranca con esto cargado. |
| `mantencion_correctiva_hhha.html` | **Prototipo de referencia del módulo correctivo** (expedientes, rutas, pendientes documentales), con tus datos reales. Muestra el estilo y la forma de operar que quieres. |
| `pendientes-app-3.html` | **Prototipo de referencia del módulo de pendientes** (tablero, ficha, tipos), con tus datos reales. |
| `Arbol_Decision_Integrado.pdf` | **Diagrama del proceso completo** (preventivo + correctivo + línea de compra + pendientes). La referencia del flujo. |
| `PLAN_de_etapas_sugerido.md` | **Boceto del plan de construcción** por etapas. Para que llegues con una idea del camino y puedas contrastar el plan que Claude Code te proponga. |
| `Sistema_Gestion_MP2026_Integrado.xlsx` | El sistema actual en planilla Excel (de donde salieron los datos). Referencia del dominio; no es necesario para que la app funcione. |

## Pasos

1. Pon **todos estos archivos en una carpeta**.
2. Abre **Claude Code** en esa carpeta (desde la app de escritorio de Claude, pestaña **Code**, o
   con el comando `claude` en la terminal dentro de la carpeta).
3. Pega este mensaje como primera instrucción:

   > Actúa como un equipo senior —ingeniería de software, arquitectura y diseño UX/UI, y cualquier
   > otra especialidad que haga falta—: **razona el problema, propón un plan, evalúalo y luego
   > constrúyelo**. Lee `CLAUDE.md`, luego `02_Especificacion_Funcional.md` y `03_Esquema_de_Datos.md`,
   > e inspecciona los prototipos `mantencion_correctiva_hhha.html` (correctivo) y `pendientes-app-3.html`
   > (pendientes) y el diagrama `Arbol_Decision_Integrado.pdf` (el proceso completo, incluido el
   > **preventivo**, que no tiene prototipo y se especifica en el árbol y en §2 de la especificación).
   >
   > Quiero un **sistema de gestión y trazabilidad de mis equipos clínicos** —llámalo ERP/CRM si
   > quieres— que me deje **saber en todo momento el estado de cada equipo** (operativo / no operativo /
   > en servicio técnico), **gestionar los pendientes** y **seguir la historia completa de cada equipo**
   > (control y trazabilidad). El **centro es la vista Equipos**: busco o filtro un equipo y, al
   > encontrarlo, desde su ficha **registro un preventivo, un correctivo o un pendiente** y veo todo su
   > historial.
   >
   > Es de **uso personal mío** (un solo usuario, sin servidor, base de datos ni login): un **único
   > archivo HTML autónomo** que abra con doble clic, sin internet, con los datos de `datos_semilla.json`
   > ya cargados, guardado en un archivo de mi computador (File System Access API en Chrome/Edge) con
   > respaldo en el navegador y exportar/importar, en el **estilo visual de los prototipos**. Implementa
   > las cinco vistas y las **automatizaciones de §4** (tareas que se generan solas, cómo se alimenta la
   > cola de pendientes, cambios de estado y los cruces C2/C3/Baja).
   >
   > **Antes de programar, evalúa y muéstrame el plan por etapas para aprobarlo.** Al final, verifica
   > que las métricas del Panel cuadren con la sección de Aceptación del `CLAUDE.md`.

4. Revisa el plan que te proponga, ajústalo si quieres y deja que construya por etapas.

## Cosas que conviene recordarle si hace falta

- El N° de inventario y el N° de serie son **texto** (conservan los ceros a la izquierda).
- La situación y los días de atraso de los pendientes se **calculan solos** según la fecha; no se
  guardan fijos.
- El resumen del preventivo se **deriva** del registro de mantenciones.
- El resultado final debe abrirse con **doble clic**, sin tener que levantar un servidor.

## Consejo

Si en algún momento quieres cambiar algo (una columna, un filtro, un color, un paso del proceso),
basta con decírselo a Claude Code describiendo el cambio: él edita el archivo y lo prueba.
