/* Verificación del núcleo (logic.js) contra la sección de Aceptación. */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const L = require('../src/logic.js');

const db = JSON.parse(fs.readFileSync(path.join(__dirname, '../src/seed.json'), 'utf8'));

let pass = 0, fail = 0;
function eq(name, got, exp) {
  try { assert.deepStrictEqual(got, exp); console.log(`  ✓ ${name} = ${JSON.stringify(got)}`); pass++; }
  catch (e) { console.log(`  ✗ ${name}: got ${JSON.stringify(got)}, expected ${JSON.stringify(exp)}`); fail++; }
}

console.log('Conteos de la semilla:');
eq('equipos', db.equipos.length, 893);
eq('preventivo', db.preventivo.length, 1242);
eq('pendientes', db.pendientes.length, 59);
eq('correctivo.ot', db.correctivo.ot.length, 15);

// Usamos una fecha de referencia fija para vencidos/vigentes (reproducible)
const ref = L.parseDate('17-06-2026');
const m = L.metrics(db, ref);

console.log('Operatividad:');
eq('casos abiertos', m.operatividad.casosAbiertos, 11);
eq('no operativos', m.operatividad.noOperativos, 11);
eq('en servicio técnico', m.operatividad.enServicioTecnico, 8);
eq('bajas', m.operatividad.bajas, 0);
eq('documentales', m.operatividad.documentales, 2);

console.log('Preventivo:');
eq('programadas', m.preventivo.programadas, 1234);
eq('ejecutadas', m.preventivo.ejecutadas, 888);
eq('% avance', m.preventivo.avance, 72);
eq('reprogramadas', m.preventivo.reprogramadas, 299);
eq('por correctivo', m.preventivo.porCorrectivo, 47);

console.log('Pendientes:');
eq('total', m.pendientes.total, 59);
eq('por hacer', m.pendientes.porHacer, 54);
eq('completados', m.pendientes.completados, 5);

console.log('Equipos críticos:');
eq('criticos', L.criticos(db), ['2-013590','2-110571','2-119890','2-119891','2-121203']);

console.log('\nEstados de equipo (muestra):');
eq('estado 2-110571 (con OT)', ['Operativo','No Operativo','Servicio Técnico','Baja'].includes(L.estadoEquipo(db,'2-110571')), true);

console.log(`\n${pass} pasaron, ${fail} fallaron`);
process.exit(fail ? 1 : 0);
