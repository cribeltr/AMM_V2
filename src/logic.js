/* ============================================================================
 * logic.js — Núcleo de lógica pura (sin DOM)
 * Sistema de Gestión MP 2026 — HHHA
 *
 * Todo lo que es "fuente de verdad derivada" vive aquí: parseo de fechas,
 * mapeo de códigos del preventivo, estado actual de un equipo, situación de un
 * pendiente, métricas del Panel y equipos críticos. Sin dependencias del DOM
 * para poder probarlo con Node.
 * ==========================================================================*/
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.MPLogic = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const MESES = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio',
    'Agosto','Septiembre','Octubre','Noviembre','Diciembre'];

  /* --- Fechas (formato dd-mm-aaaa, "" = sin dato) ------------------------ */
  function parseDate(s) {
    if (!s || typeof s !== 'string') return null;
    const m = s.trim().match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/);
    if (!m) return null;
    const d = +m[1], mo = +m[2], y = +m[3];
    const dt = new Date(y, mo - 1, d);
    if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return null;
    dt.setHours(0, 0, 0, 0);
    return dt;
  }
  function fmtDate(dt) {
    if (!(dt instanceof Date) || isNaN(dt)) return '';
    const p = (n) => String(n).padStart(2, '0');
    return `${p(dt.getDate())}-${p(dt.getMonth() + 1)}-${dt.getFullYear()}`;
  }
  function today() { const d = new Date(); d.setHours(0, 0, 0, 0); return d; }
  function daysBetween(a, b) { return Math.round((b - a) / 86400000); }

  /* --- Preventivo: mapeo de los 14 códigos al catálogo reducido de 6 ----- */
  function mapMP(res) {
    if (res === 'Sí' || res === 'Si-RA') return 'E';
    if (res === 'C2') return 'C2';
    if (res === 'C3') return 'C3';
    if (res === 'Baja') return 'B';
    // C1,C4,C5,C6,C7,C8,No,NU,FS  → R (reprogramada / no ejecutada)
    return 'R';
  }

  /* --- Correctivo: ¿está la OT actualmente en servicio técnico? ---------- */
  // Una etapa de servicio técnico con fEnvio y sin fRetorno = enviado, sin volver.
  function folioEnServicioTecnico(db, folio) {
    return (db.correctivo.servicioTecnico || []).some(
      (s) => s.folio === folio && s.fEnvio && !s.fRetorno
    );
  }

  // OT abiertas de un equipo (por inventario).
  function otsAbiertasDe(db, inv) {
    return (db.correctivo.ot || []).filter((o) => o.inv === inv && o.evento === 'Abierto');
  }
  function otsDe(db, inv) {
    return (db.correctivo.ot || []).filter((o) => o.inv === inv);
  }

  /* --- Estado actual de un equipo (derivado del correctivo) -------------- */
  // Operativo | No Operativo | Servicio Técnico
  function estadoEquipo(db, inv) {
    // ¿dado de baja?
    const folios = otsDe(db, inv).map((o) => o.folio);
    if ((db.correctivo.bajas || []).some((b) => folios.includes(b.folio))) return 'Baja';
    const abiertas = otsAbiertasDe(db, inv);
    if (abiertas.length === 0) return 'Operativo';
    // Si alguna OT abierta está enviada a servicio técnico → Servicio Técnico
    if (abiertas.some((o) => folioEnServicioTecnico(db, o.folio))) return 'Servicio Técnico';
    return 'No Operativo';
  }

  /* --- Pendientes: situación y días de atraso, en vivo ------------------- */
  function situacionPendiente(p, ref) {
    ref = ref || today();
    if (p.estado === 'Completado') return 'Completado';
    const v = parseDate(p.vence);
    if (!v) return 'Vigente';
    return v < ref ? 'Vencido' : 'Vigente';
  }
  // Días de atraso: positivo = atrasado; negativo = días que faltan; 0 = vence hoy.
  function diasAtraso(p, ref) {
    ref = ref || today();
    if (p.estado === 'Completado') return null;
    const v = parseDate(p.vence);
    if (!v) return null;
    return daysBetween(v, ref);
  }

  /* --- Pendiente documental: etapas de visita/ST con reporte No recibido - */
  function etapasDocumentalesPendientes(db) {
    const out = [];
    (db.correctivo.visitas || []).forEach((v) => {
      if (v.repRecibido === 'No') out.push({ tipo: 'visita', folio: v.folio, etapa: v });
    });
    (db.correctivo.servicioTecnico || []).forEach((s) => {
      if (s.repRecibido === 'No') out.push({ tipo: 'servicioTecnico', folio: s.folio, etapa: s });
    });
    return out;
  }

  /* --- Equipos críticos: a la vez en correctivo + preventivo + pendientes  */
  function criticos(db) {
    const corr = new Set((db.correctivo.ot || []).map((o) => o.inv));
    const prev = new Set((db.preventivo || []).map((p) => p.inv));
    const pend = new Set((db.pendientes || []).map((p) => p.inv));
    const out = [];
    corr.forEach((inv) => { if (prev.has(inv) && pend.has(inv)) out.push(inv); });
    return out.sort();
  }

  /* --- Métricas del Panel ----------------------------------------------- */
  function metrics(db, ref) {
    ref = ref || today();

    // Operatividad
    const otAbiertas = (db.correctivo.ot || []).filter((o) => o.evento === 'Abierto');
    const casosAbiertos = otAbiertas.length;

    // Estado actual por equipo con OT abierta
    const invsAbiertos = [...new Set(otAbiertas.map((o) => o.inv))];
    let enServicioTecnico = 0, noOperativosEstrictos = 0;
    invsAbiertos.forEach((inv) => {
      const st = estadoEquipo(db, inv);
      if (st === 'Servicio Técnico') enServicioTecnico++;
      else if (st === 'No Operativo') noOperativosEstrictos++;
    });
    // "no operativos" del Panel = todos los equipos no operativos (incluye ST)
    const noOperativos = enServicioTecnico + noOperativosEstrictos;
    const bajas = (db.correctivo.bajas || []).length;
    const documentales = etapasDocumentalesPendientes(db).length;

    // Preventivo
    const c = { E: 0, C2: 0, C3: 0, R: 0, B: 0 };
    (db.preventivo || []).forEach((p) => { c[mapMP(p.res)]++; });
    const programadas = c.E + c.C2 + c.C3 + c.R;
    const ejecutadas = c.E;
    const avance = programadas ? Math.round((ejecutadas / programadas) * 100) : 0;
    const reprogramadas = c.R;
    const porCorrectivo = c.C2 + c.C3;

    // Pendientes
    const pend = db.pendientes || [];
    const total = pend.length;
    const completados = pend.filter((p) => p.estado === 'Completado').length;
    const porHacer = total - completados;
    let vencidos = 0, vigentes = 0;
    pend.forEach((p) => {
      const s = situacionPendiente(p, ref);
      if (s === 'Vencido') vencidos++;
      else if (s === 'Vigente') vigentes++;
    });

    return {
      operatividad: { casosAbiertos, noOperativos, enServicioTecnico, bajas, documentales },
      preventivo: { programadas, ejecutadas, avance, reprogramadas, porCorrectivo, _c: c },
      pendientes: { total, porHacer, completados, vencidos, vigentes },
    };
  }

  /* --- Resumen preventivo por mes y por servicio ------------------------ */
  function resumenPreventivo(db) {
    const porMes = {}; const porServicio = {};
    const equipoServicio = {};
    (db.equipos || []).forEach((e) => { equipoServicio[e.inv] = e.servicio || '—'; });
    MESES.forEach((m) => { porMes[m] = { E: 0, prog: 0 }; });
    (db.preventivo || []).forEach((p) => {
      const code = mapMP(p.res);
      if (code === 'B') return; // baja no cuenta en programadas
      const prog = (code === 'E' || code === 'C2' || code === 'C3' || code === 'R');
      if (porMes[p.mes]) { if (prog) porMes[p.mes].prog++; if (code === 'E') porMes[p.mes].E++; }
      const sv = equipoServicio[p.inv] || '—';
      if (!porServicio[sv]) porServicio[sv] = { E: 0, prog: 0 };
      if (prog) porServicio[sv].prog++;
      if (code === 'E') porServicio[sv].E++;
    });
    return { porMes, porServicio };
  }

  // Plantillas de subtareas por tipo de pendiente (§4.2)
  const PLANTILLAS_PENDIENTE = {
    'Reprogramación Mantención Preventiva': [
      'generar reporte de reprogramación',
      'imprimir reporte de reprogramación',
      'firma del supervisor de servicio clínico',
      'firma del jefe de equipos médicos',
    ],
    'Pendiente documental (Reporte no recibido)': [
      'gestionar el Reporte de Servicio con el proveedor',
      'recibir y verificar el Reporte de Servicio',
      'archivar el reporte en la carpeta física (Cristián)',
    ],
    'Protocolo Interno': [],
    'Protocolo Externo': [],
    'Otro': [],
  };

  return {
    MESES, PLANTILLAS_PENDIENTE,
    parseDate, fmtDate, today, daysBetween,
    mapMP, folioEnServicioTecnico, otsAbiertasDe, otsDe, estadoEquipo,
    situacionPendiente, diasAtraso, etapasDocumentalesPendientes,
    criticos, metrics, resumenPreventivo,
  };
});
