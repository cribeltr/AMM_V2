/* Smoke test de pendientes_equipos.html en jsdom. */
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const html = fs.readFileSync(path.join(__dirname, '../pendientes_equipos.html'), 'utf8');
const errors = [];
const dom = new JSDOM(html, { runScripts: 'dangerously', pretendToBeVisual: true });
const { window } = dom;
window.addEventListener('error', (e) => errors.push(e.error && e.error.stack || e.message));
// jsdom no implementa estos; stubs inocuos
window.URL.createObjectURL = () => 'blob:x';
window.URL.revokeObjectURL = () => {};
global.TextEncoder = global.TextEncoder || require('util').TextEncoder;

let pass = 0, fail = 0;
const ok = (n, c) => { if (c) { console.log('  ✓ ' + n); pass++; } else { console.log('  ✗ ' + n); fail++; } };

setTimeout(() => {
  const doc = window.document;
  const P = window.__PEND__;
  ok('app booteó (__PEND__)', !!P);
  ok('sin errores en boot', errors.length === 0);
  errors.forEach((e) => console.log('    · ' + e));

  ok('semilla cargó (10 pendientes)', P.STATE.pendientes.length === 10);

  // KPIs presentes
  ok('7 KPIs renderizados', doc.querySelectorAll('#kpis .kpi').length === 7);
  ok('recordatorio renderizado', !!doc.getElementById('recordatorio').textContent.trim());

  // Cambio de pestañas
  ['tablero', 'calendario', 'carga', 'tabla'].forEach((t) => {
    const before = errors.length;
    [...doc.querySelectorAll('#tabs button')].find((b) => b.dataset.tab === t).click();
    ok('pestaña ' + t + ' renderiza', errors.length === before && doc.getElementById('view').children.length > 0);
  });

  // Tablero: 4 columnas de estado
  [...doc.querySelectorAll('#tabs button')].find((b) => b.dataset.tab === 'tablero').click();
  ok('tablero con 4 columnas', doc.querySelectorAll('.kanban .kcol').length === 4);

  // Situación: hay vencidos y un completado en la semilla
  const sits = P.STATE.pendientes.map((p) => P.situacion(p).key);
  ok('hay vencidos en semilla', sits.includes('venc'));
  ok('hay completado en semilla', P.STATE.pendientes.some((p) => p.estado === 'Completado'));
  ok('hay duplicado en semilla', P.STATE.pendientes.some((p) => /duplicado/i.test(p.nota || '')));

  // Formulario: abrir nuevo y verificar plantilla por tipo
  [...doc.querySelectorAll('#tabs button')].find((b) => b.dataset.tab === 'tabla').click();
  doc.getElementById('btnNuevo').click();
  ok('modal de nuevo abre', !!doc.querySelector('.modal'));
  const selects = [...doc.querySelectorAll('.modal select')];
  const tipoSel = selects.find((s) => [...s.options].some((o) => o.value === 'Reprogramación Mantención Preventiva'));
  ok('select de tipo existe', !!tipoSel);
  tipoSel.value = 'Reprogramación Mantención Preventiva';
  tipoSel.dispatchEvent(new window.Event('change'));
  ok('plantilla cargó 4 subtareas', doc.querySelectorAll('.modal .tareas-ed .te').length === 4);
  // autocompletado por inventario
  const invIn = [...doc.querySelectorAll('.modal input[list="eqlist"]')][0];
  ok('campo inventario existe', !!invIn);
  invIn.value = '2-113999'; invIn.dispatchEvent(new window.Event('input'));
  const eqInput = [...doc.querySelectorAll('.modal input')].find((i) => i.value === 'Máquina Diálisis');
  ok('autocompleta equipo por inventario', !!eqInput);
  doc.querySelector('.modal .x').click();

  // Exportaciones
  const csv = P.buildCSV();
  ok('CSV con BOM', csv.charCodeAt(0) === 0xFEFF);
  ok('CSV con cabecera Folio SIGEM', csv.includes('Folio SIGEM'));
  const json = JSON.parse(P.buildJSON());
  ok('JSON exporta pendientes', Array.isArray(json.pendientes) && json.pendientes.length === 10);
  const xlsx = P.buildXLSX();
  ok('XLSX es array de bytes', xlsx && typeof xlsx.length === 'number' && xlsx.length > 500);
  ok('XLSX firma ZIP (PK)', xlsx[0] === 0x50 && xlsx[1] === 0x4B);
  ok('XLSX cierra con EOCD', (() => { for (let i = xlsx.length - 22; i < xlsx.length - 3; i++) if (xlsx[i] === 0x50 && xlsx[i + 1] === 0x4B && xlsx[i + 2] === 0x05 && xlsx[i + 3] === 0x06) return true; return false; })());

  console.log(`\n${pass} pasaron, ${fail} fallaron`);
  process.exit(fail || errors.length ? 1 : 0);
}, 300);
