/* Smoke test de runtime con jsdom: bootea la app desde index.html, recorre las
 * cinco vistas, valida que el Panel muestre las métricas de aceptación, y abre
 * un formulario para verificar el motor de formularios y las automatizaciones. */
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const errors = [];
const dom = new JSDOM(html, { runScripts: 'dangerously', pretendToBeVisual: true });
const { window } = dom;
window.addEventListener('error', (e) => errors.push('window.error: ' + (e.error && e.error.stack || e.message)));

// Shims que jsdom no implementa (no afectan la lógica probada)
window.scrollTo = () => {};
window.confirm = () => true;

let pass = 0, fail = 0;
function ok(name, cond) { if (cond) { console.log('  ✓ ' + name); pass++; } else { console.log('  ✗ ' + name); fail++; } }

setTimeout(() => {
  const doc = window.document;
  const APP = window.__APP__;
  ok('app booteó (__APP__)', !!APP);
  ok('sin errores en boot', errors.length === 0);
  if (errors.length) errors.forEach((e) => console.log('    · ' + e));

  // Panel
  APP.go('panel');
  const txt = () => doc.getElementById('content').textContent;
  const m = APP.metrics();
  console.log('Panel:');
  ok('métricas operatividad correctas', m.operatividad.casosAbiertos === 11 && m.operatividad.noOperativos === 11 && m.operatividad.enServicioTecnico === 8 && m.operatividad.documentales === 2);
  ok('métricas preventivo correctas', m.preventivo.programadas === 1234 && m.preventivo.ejecutadas === 888 && m.preventivo.avance === 72 && m.preventivo.reprogramadas === 299 && m.preventivo.porCorrectivo === 47);
  ok('panel renderiza "Equipos críticos"', /Equipos cr/i.test(txt()));
  ok('panel muestra 893 equipos', /893 equipos/.test(txt()));

  // Recorre las cinco vistas sin lanzar
  ['equipos', 'correctivo', 'preventivo', 'pendientes', 'panel'].forEach((v) => {
    const before = errors.length; APP.go(v);
    ok('vista ' + v + ' renderiza', errors.length === before && doc.getElementById('content').children.length > 0);
  });

  // Ficha de un equipo crítico
  APP.go('equipos', '2-110571');
  ok('ficha de equipo renderiza identidad', /Trazabilidad/i.test(txt()) && /2-110571/.test(txt()));

  // Expediente de un caso
  const folio = APP.DB.correctivo.ot[0].folio;
  APP.go('correctivo', folio);
  ok('expediente renderiza', /Expediente del caso/i.test(txt()) && txt().includes(folio));

  // Abrir un formulario (motor de formularios)
  const before = errors.length;
  APP.go('pendientes');
  doc.querySelector('.view-head .btn.primary').click(); // + Nuevo pendiente
  ok('modal de pendiente abre', !!doc.querySelector('.modal'));
  // elegir tipo con plantilla → genera subtareas
  const sel = [...doc.querySelectorAll('.modal [data-f="tipo"] select')][0];
  ok('campo tipo existe', !!sel);
  if (sel) {
    sel.value = 'Reprogramación Mantención Preventiva';
    sel.dispatchEvent(new window.Event('change'));
    const items = doc.querySelectorAll('.modal [data-f="tareas"] .checklist .ci');
    ok('plantilla §4.2 generó subtareas', items.length === 4);
  }
  ok('formularios sin errores', errors.length === before);

  console.log(`\n${pass} pasaron, ${fail} fallaron`);
  if (errors.length) { console.log('\nErrores capturados:'); errors.forEach((e) => console.log(' - ' + e)); }
  process.exit(fail || errors.length ? 1 : 0);
}, 300);
