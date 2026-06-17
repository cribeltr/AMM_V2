/* build.js — Ensambla el entregable: un único index.html autónomo.
 * Inserta CSS en <style>, la semilla en un <script type="application/json">,
 * y logic.js + app.js en <script>. Sin dependencias externas ni CDN.
 * Uso:  node build.js
 */
const fs = require('fs');
const path = require('path');
const D = __dirname;
const read = (p) => fs.readFileSync(path.join(D, p), 'utf8');

const css = read('src/styles.css');
const logic = read('src/logic.js');
const app = read('src/app.js');
const seed = read('src/seed.json'); // se valida que sea JSON
JSON.parse(seed);

// Evita que "</script>" dentro de la semilla rompa el documento.
const seedSafe = seed.replace(/<\/script>/gi, '<\\/script>');

const html = `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>MP 2026 · HHHA — Gestión y trazabilidad de equipos clínicos</title>
<meta name="description" content="Sistema local de gestión de mantención de equipos clínicos del Hospital Hernán Henríquez Aravena. Uso personal, sin servidor.">
<style>
${css}
</style>
</head>
<body>
<noscript>Esta aplicación necesita JavaScript activado.</noscript>

<!-- Datos semilla incrustados (datos_semilla.json) -->
<script id="seed-data" type="application/json">
${seedSafe}
</script>
<script>window.__SEED__ = JSON.parse(document.getElementById('seed-data').textContent);</script>

<!-- Núcleo de lógica pura -->
<script>
${logic}
</script>

<!-- Interfaz, persistencia y automatizaciones -->
<script>
${app}
</script>
</body>
</html>
`;

fs.writeFileSync(path.join(D, 'index.html'), html);
const kb = (Buffer.byteLength(html) / 1024).toFixed(0);
console.log(`index.html generado (${kb} KB).`);
