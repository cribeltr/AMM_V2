/* ============================================================================
 * app.js — Interfaz, persistencia, motor de formularios y automatizaciones.
 * Sistema de Gestión MP 2026 — HHHA. App local de un solo usuario, sin servidor.
 * Depende de MPLogic (logic.js). La semilla llega en window.__SEED__.
 * ==========================================================================*/
(function () {
  'use strict';
  const L = window.MPLogic;
  const LS_KEY = 'mp2026_hhha_db';

  /* ---------------------------------------------------------------- estado */
  let DB = null;            // base de datos en memoria
  let fileHandle = null;    // FileSystemFileHandle (si hay archivo vinculado)
  let route = { view: 'panel', id: null, tab: null };
  let _seq = 0;
  const uid = () => 'r' + (++_seq) + Math.random().toString(36).slice(2, 7);
  let saveTimer = null;

  /* --------------------------------------------------------------- helpers */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  function el(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      if (k === 'class') e.className = attrs[k];
      else if (k === 'html') e.innerHTML = attrs[k];
      else if (k.startsWith('on') && typeof attrs[k] === 'function') e.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] != null && attrs[k] !== false) e.setAttribute(k, attrs[k]);
    }
    for (const kid of kids.flat()) {
      if (kid == null || kid === false) continue;
      e.appendChild(typeof kid === 'string' || typeof kid === 'number' ? document.createTextNode(String(kid)) : kid);
    }
    return e;
  }
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function toast(msg, kind) {
    let box = $('.toasts'); if (!box) { box = el('div', { class: 'toasts' }); document.body.appendChild(box); }
    const t = el('div', { class: 'toast ' + (kind || '') }, msg);
    box.appendChild(t);
    setTimeout(() => { t.style.opacity = '0'; t.style.transition = 'opacity .3s'; setTimeout(() => t.remove(), 300); }, 2600);
  }

  /* ----------------------------------------------------------- índice equipos */
  let EQ = {};
  function reindex() { EQ = {}; (DB.equipos || []).forEach((e) => { EQ[e.inv] = e; }); }
  const equipoDe = (inv) => EQ[inv] || null;

  /* ------------------------------------------------------------ persistencia */
  function assignIds(db) {
    const tag = (arr) => (arr || []).forEach((r) => { if (!r._id) r._id = uid(); });
    tag(db.equipos); tag(db.preventivo); tag(db.pendientes);
    const c = db.correctivo || {};
    ['ot','lineaCompra','repuestos','reparacionTerreno','visitas','servicioTecnico','bajas']
      .forEach((k) => { if (!c[k]) c[k] = []; tag(c[k]); });
    return db;
  }
  function cleanDB() {
    const strip = (arr) => (arr || []).map((r) => { const o = { ...r }; delete o._id; return o; });
    const c = DB.correctivo;
    return {
      meta: DB.meta || { sistema: 'MP 2026 HHHA' },
      equipos: strip(DB.equipos), preventivo: strip(DB.preventivo), pendientes: strip(DB.pendientes),
      correctivo: {
        ot: strip(c.ot), lineaCompra: strip(c.lineaCompra), repuestos: strip(c.repuestos),
        reparacionTerreno: strip(c.reparacionTerreno), visitas: strip(c.visitas),
        servicioTecnico: strip(c.servicioTecnico), bajas: strip(c.bajas),
      },
      catalogos: DB.catalogos,
      criticos: L.criticos(DB),
    };
  }
  function persist() {
    try { localStorage.setItem(LS_KEY, JSON.stringify(cleanDB())); } catch (e) { /* cuota */ }
    if (fileHandle) { clearTimeout(saveTimer); saveTimer = setTimeout(writeFile, 600); }
    updatePersistUI();
  }
  async function writeFile() {
    if (!fileHandle) return;
    try {
      const w = await fileHandle.createWritable();
      await w.write(JSON.stringify(cleanDB(), null, 2));
      await w.close();
    } catch (e) { toast('No se pudo escribir el archivo vinculado', 'err'); }
  }
  // mutación + render + guardado
  function commit() { reindex(); persist(); render(); }

  async function linkFile() {
    if (!window.showSaveFilePicker) { toast('Tu navegador no soporta guardar en archivo. Usa Exportar/Importar.', 'warn'); return; }
    try {
      fileHandle = await window.showSaveFilePicker({
        suggestedName: 'mp2026_hhha.json',
        types: [{ description: 'Datos MP 2026', accept: { 'application/json': ['.json'] } }],
      });
      await writeFile(); toast('Archivo vinculado. Los cambios se autoguardan.', 'ok'); updatePersistUI();
    } catch (e) { /* cancelado */ }
  }
  async function openFile() {
    if (!window.showOpenFilePicker) { toast('Tu navegador no soporta abrir archivo. Usa Importar.', 'warn'); return; }
    try {
      const [h] = await window.showOpenFilePicker({ types: [{ accept: { 'application/json': ['.json'] } }] });
      const f = await h.getFile(); const data = JSON.parse(await f.text());
      loadDB(data); fileHandle = h; toast('Archivo abierto y vinculado.', 'ok'); commit();
    } catch (e) { if (e && e.name !== 'AbortError') toast('No se pudo abrir el archivo.', 'err'); }
  }
  function exportFile() {
    const blob = new Blob([JSON.stringify(cleanDB(), null, 2)], { type: 'application/json' });
    const a = el('a', { href: URL.createObjectURL(blob), download: 'mp2026_hhha_' + L.fmtDate(L.today()) + '.json' });
    document.body.appendChild(a); a.click(); a.remove(); toast('Respaldo descargado.', 'ok');
  }
  function importFile() {
    const inp = el('input', { type: 'file', accept: '.json' });
    inp.addEventListener('change', async () => {
      const f = inp.files[0]; if (!f) return;
      try { loadDB(JSON.parse(await f.text())); toast('Datos importados.', 'ok'); commit(); }
      catch (e) { toast('Archivo inválido.', 'err'); }
    });
    inp.click();
  }
  function resetSeed() {
    confirmDialog('Restablecer datos', '¿Volver a la semilla original? Se perderán los cambios no exportados.', () => {
      loadDB(JSON.parse(JSON.stringify(window.__SEED__))); fileHandle = null;
      localStorage.removeItem(LS_KEY); toast('Datos restablecidos a la semilla.', 'ok'); commit();
    });
  }

  function loadDB(raw) {
    DB = assignIds(JSON.parse(JSON.stringify(raw)));
    if (!DB.catalogos) DB.catalogos = {};
    reindex();
  }

  function updatePersistUI() {
    const stat = $('#persistStat'); if (!stat) return;
    const supported = !!window.showSaveFilePicker;
    let dot = 'orange', txt = 'Respaldo en navegador';
    if (fileHandle) { dot = 'green'; txt = 'Archivo vinculado (autoguardado)'; }
    else if (!supported) { dot = 'orange'; txt = 'Sin soporte de archivo · usa Exportar'; }
    stat.innerHTML = `<span class="dot ${dot}"></span><span>${esc(txt)}</span>`;
  }

  /* --------------------------------------------------------- modal genérico */
  function modal({ title, body, footer, wide }) {
    closeModal();
    const m = el('div', { class: 'modal-bg', onclick: (e) => { if (e.target === m) closeModal(); } },
      el('div', { class: 'modal' + (wide ? ' wide' : '') },
        el('div', { class: 'mhead' }, el('h3', null, title), el('button', { class: 'x', onclick: closeModal }, '×')),
        el('div', { class: 'mbody' }, body),
        footer ? el('div', { class: 'mfoot' }, footer) : null));
    document.body.appendChild(m);
    document.addEventListener('keydown', escClose);
    return m;
  }
  function escClose(e) { if (e.key === 'Escape') closeModal(); }
  function closeModal() { const m = $('.modal-bg'); if (m) m.remove(); document.removeEventListener('keydown', escClose); }
  function confirmDialog(title, msg, onYes, yesLabel) {
    modal({
      title, body: el('p', { class: 'muted' }, msg),
      footer: [
        el('button', { class: 'btn ghost', onclick: closeModal }, 'Cancelar'),
        el('button', { class: 'btn primary', onclick: () => { closeModal(); onYes(); } }, yesLabel || 'Confirmar'),
      ],
    });
  }

  /* ------------------------------------------------------ motor de formularios
   * fields: [{name,label,type,value,options,readonly,full,hint,when,placeholder,required}]
   * type: text | date | textarea | select | tareas
   * when(values) -> bool : visibilidad condicional (se reevalúa al cambiar)
   * onChange(name,values,api): hook para autocompletar / sugerencias
   */
  function openForm({ title, fields, onSubmit, submitLabel, wide, intro, onChange }) {
    const values = {};
    fields.forEach((f) => { values[f.name] = f.value != null ? f.value : ''; });
    const grid = el('div', { class: 'form-grid' });

    function api() { return { setValue, setOptions, setTareas, getValues: () => ({ ...values }) }; }
    function setValue(name, v) { values[name] = v; const inp = grid.querySelector(`[data-f="${name}"] .inp`); if (inp) inp.value = v; }
    function setTareas(name, txt) {
      values[name] = txt;
      const wrap = grid.querySelector(`[data-f="${name}"]`); if (!wrap) return;
      const old = wrap.querySelector('.checklist'); if (!old) return;
      old.replaceWith(buildTareas(txt, (t) => { values[name] = t; }));
    }
    function setOptions(name, opts, keep) {
      const sel = grid.querySelector(`[data-f="${name}"] select.inp`); if (!sel) return;
      const cur = keep ? sel.value : '';
      sel.innerHTML = '';
      sel.appendChild(el('option', { value: '' }, '—'));
      opts.forEach((o) => sel.appendChild(el('option', { value: o }, o)));
      sel.value = cur; values[name] = sel.value;
    }
    function refresh() {
      fields.forEach((f) => {
        const wrap = grid.querySelector(`[data-f="${f.name}"]`); if (!wrap) return;
        wrap.style.display = (f.when && !f.when(values)) ? 'none' : '';
      });
    }
    function fieldChanged(f, v) {
      values[f.name] = v;
      if (f.onChange) f.onChange(v, values, api());
      if (onChange) onChange(f.name, values, api());
      refresh();
    }

    fields.forEach((f) => {
      const wrap = el('div', { class: 'field' + (f.full ? ' full' : '') + (f.readonly ? ' ro' : ''), 'data-f': f.name });
      if (f.subTitle) { grid.appendChild(el('div', { class: 'subform', 'data-f': f.name }, el('div', { class: 'sf-title' }, f.subTitle))); return; }
      wrap.appendChild(el('label', null, f.label + (f.required ? ' *' : '')));
      let input;
      if (f.type === 'textarea') input = el('textarea', { class: 'inp', placeholder: f.placeholder || '' });
      else if (f.type === 'select') {
        input = el('select', { class: 'inp' });
        input.appendChild(el('option', { value: '' }, '—'));
        (f.options || []).forEach((o) => input.appendChild(el('option', { value: o }, o)));
      } else if (f.type === 'tareas') {
        input = buildTareas(f.value || '', (txt) => { values[f.name] = txt; });
      } else input = el('input', { class: 'inp', type: f.type === 'date' ? 'text' : 'text', placeholder: f.placeholder || (f.type === 'date' ? 'dd-mm-aaaa' : '') });

      if (f.type !== 'tareas') {
        if (input.tagName === 'TEXTAREA' || input.tagName === 'SELECT') input.value = f.value || '';
        else input.value = f.value || '';
        if (f.readonly) input.setAttribute('readonly', ''), input.disabled = (f.type === 'select');
        input.addEventListener('input', () => fieldChanged(f, input.value));
        input.addEventListener('change', () => fieldChanged(f, input.value));
      }
      wrap.appendChild(input);
      if (f.hint) wrap.appendChild(el('div', { class: 'hint' }, f.hint));
      grid.appendChild(wrap);
    });

    const body = el('div', null, intro ? el('p', { class: 'muted', style: 'margin-top:0' }, intro) : null, grid);
    modal({
      title, body, wide,
      footer: [
        el('button', { class: 'btn ghost', onclick: closeModal }, 'Cancelar'),
        el('button', {
          class: 'btn primary', onclick: () => {
            const miss = fields.filter((f) => f.required && (!f.when || f.when(values)) && !String(values[f.name] || '').trim());
            if (miss.length) { toast('Falta: ' + miss[0].label, 'warn'); return; }
            onSubmit({ ...values });
          },
        }, submitLabel || 'Guardar'),
      ],
    });
    refresh();
    return api();
  }

  /* --------------------------------------------------- subtareas (checklist) */
  function parseTareas(str) {
    return String(str || '').split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
      const m = l.match(/^\[( |x|X)\]\s?(.*)$/);
      return m ? { done: m[1].toLowerCase() === 'x', text: m[2] } : { done: false, text: l };
    });
  }
  const serializeTareas = (items) => items.map((t) => `[${t.done ? 'x' : ' '}] ${t.text}`).join('\n');

  function buildTareas(initial, onUpdate) {
    let items = parseTareas(initial);
    const list = el('div', { class: 'checklist' });
    function draw() {
      list.innerHTML = '';
      items.forEach((it, i) => {
        const row = el('div', { class: 'ci' + (it.done ? ' done' : '') },
          el('input', { type: 'checkbox', ...(it.done ? { checked: 'checked' } : {}), onchange: () => { items[i].done = !items[i].done; onUpdate(serializeTareas(items)); draw(); } }),
          el('span', null, it.text),
          el('button', { class: 'btn ghost sm', onclick: () => { items.splice(i, 1); onUpdate(serializeTareas(items)); draw(); } }, '✕'));
        list.appendChild(row);
      });
      const ni = el('input', { class: 'inp', placeholder: '+ agregar subtarea y Enter' });
      ni.addEventListener('keydown', (e) => { if (e.key === 'Enter' && ni.value.trim()) { items.push({ done: false, text: ni.value.trim() }); onUpdate(serializeTareas(items)); draw(); list.querySelector('input.inp').focus(); } });
      list.appendChild(ni);
    }
    draw();
    onUpdate(serializeTareas(items));
    return list;
  }

  /* ===================================================================== */
  /*  VISTAS                                                                */
  /* ===================================================================== */
  const cat = (k) => (DB.catalogos && DB.catalogos[k] ? DB.catalogos[k].filter((x) => !/Listas editables/i.test(x)) : []);

  function pillEstado(estado) {
    const map = { 'Operativo': 'ok', 'No Operativo': 'no', 'Servicio Técnico': 'st', 'Baja': 'baja' };
    return el('span', { class: 'pill ' + (map[estado] || '') }, estado);
  }

  /* --------------------------------------------------------------- PANEL */
  function renderPanel(root) {
    const m = L.metrics(DB);
    const o = m.operatividad, p = m.preventivo, pe = m.pendientes;
    root.appendChild(el('div', { class: 'view-head' },
      el('div', null, el('h1', null, 'Panel'),
        el('div', { class: 'sub' }, `${DB.equipos.length} equipos · pulso del sistema al ${L.fmtDate(L.today())}`)),
      el('div', { class: 'qa' },
        el('button', { class: 'btn', onclick: () => formOT() }, '+ Caso correctivo'),
        el('button', { class: 'btn', onclick: () => formPendiente() }, '+ Tarea'),
        el('button', { class: 'btn primary', onclick: () => formMantencion() }, '+ Mantención'))));

    const metric = (k, v, cls, h) => el('div', { class: 'metric ' + (cls || '') }, el('div', { class: 'k' }, k), el('div', { class: 'v' }, v), h ? el('div', { class: 'h' }, h) : null);

    root.appendChild(el('div', { class: 'section' }, el('h2', null, 'Operatividad'),
      el('div', { class: 'cards grid-5' },
        metric('Casos abiertos', o.casosAbiertos, 'no'),
        metric('No operativos', o.noOperativos, 'no', 'incluye servicio técnico'),
        metric('En servicio técnico', o.enServicioTecnico, 'st'),
        metric('Bajas', o.bajas, 'baja'),
        metric('Pendientes documentales', o.documentales, 'doc', 'reporte por recibir'))));

    root.appendChild(el('div', { class: 'section' }, el('h2', null, 'Programa preventivo 2026'),
      el('div', { class: 'cards grid-5' },
        metric('Programadas', p.programadas, 'brand'),
        metric('Ejecutadas', p.ejecutadas, 'ok'),
        (function () { const c = metric('% Avance', p.avance + '%', 'ok'); c.appendChild(el('div', { class: 'progress' }, el('i', { style: `width:${p.avance}%` }))); return c; })(),
        metric('Reprogramadas', p.reprogramadas, 'st'),
        metric('Por correctivo', p.porCorrectivo, 'st', 'C2 + C3'))));

    root.appendChild(el('div', { class: 'section' }, el('h2', null, 'Pendientes'),
      el('div', { class: 'cards grid-3' },
        metric('Por hacer', pe.porHacer, 'st'),
        metric('Vencidos', pe.vencidos, 'no'),
        metric('Completados', pe.completados, 'ok'))));

    // Equipos críticos
    const crit = L.criticos(DB);
    const ct = el('div', { class: 'tablewrap' }, el('table', null,
      el('thead', null, el('tr', null, ...['N° Inventario', 'Equipo', 'Servicio', 'Estado', 'Caso abierto', 'Pendientes'].map((h) => el('th', null, h)))),
      el('tbody', null, ...crit.map((inv) => {
        const e = equipoDe(inv) || { equipo: '—', servicio: '—' };
        const abierto = L.otsAbiertasDe(DB, inv).length > 0;
        const np = DB.pendientes.filter((x) => x.inv === inv).length;
        return el('tr', { class: 'click', onclick: () => go('equipos', inv) },
          el('td', { class: 'mono' }, inv), el('td', null, e.equipo), el('td', null, e.servicio),
          el('td', null, pillEstado(L.estadoEquipo(DB, inv))),
          el('td', null, abierto ? el('span', { class: 'pill no' }, 'Sí') : el('span', { class: 'pill closed' }, 'No')),
          el('td', { class: 'num' }, np));
      }))));
    root.appendChild(el('div', { class: 'section' }, el('h2', null, 'Equipos críticos (correctivo + preventivo + pendientes)'), ct));

    // Pendientes próximos / vencidos
    const prox = DB.pendientes.filter((x) => x.estado !== 'Completado')
      .map((x) => ({ x, d: L.diasAtraso(x) })).filter((r) => r.d != null)
      .sort((a, b) => b.d - a.d).slice(0, 8);
    const pt = el('div', { class: 'tablewrap' }, el('table', null,
      el('thead', null, el('tr', null, ...['Equipo', 'Tipo', 'Vence', 'Situación', 'Atraso'].map((h) => el('th', null, h)))),
      el('tbody', null, prox.length ? prox.map(({ x, d }) => {
        const s = L.situacionPendiente(x);
        return el('tr', { class: 'click', onclick: () => go('pendientes') },
          el('td', { class: 'mono' }, x.inv), el('td', null, x.tipo),
          el('td', { class: 'mono' }, x.vence || '—'),
          el('td', null, el('span', { class: 'pill ' + (s === 'Vencido' ? 'no' : 'ok') }, s)),
          el('td', { class: 'num' }, d > 0 ? d + ' d' : d === 0 ? 'hoy' : Math.abs(d) + ' d rest.'));
      }) : el('tr', null, el('td', { class: 'empty', colspan: 5 }, 'Sin pendientes próximos')))));
    root.appendChild(el('div', { class: 'section' }, el('h2', null, 'Pendientes próximos / vencidos'), pt));
  }

  /* ------------------------------------------------------------- EQUIPOS */
  let eqQuery = '';
  function renderEquipos(root) {
    if (route.id) return renderFicha(root, route.id);
    root.appendChild(el('div', { class: 'view-head' },
      el('div', null, el('h1', null, 'Equipos'), el('div', { class: 'sub' }, 'El centro de operación: busca un equipo y gestiónalo')),
      el('div', { class: 'qa' }, el('button', { class: 'btn', onclick: () => formEquipo() }, '+ Equipo'))));

    const input = el('input', { class: 'inp', placeholder: 'Buscar por inventario, serie, nombre, servicio o marca…', value: eqQuery });
    const tbody = el('tbody');
    function fill() {
      const q = eqQuery.trim().toLowerCase();
      let list = DB.equipos;
      if (q) list = list.filter((e) => [e.inv, e.serie, e.equipo, e.servicio, e.marca, e.modelo].some((v) => String(v || '').toLowerCase().includes(q)));
      const shown = list.slice(0, 200);
      tbody.innerHTML = '';
      if (!shown.length) { tbody.appendChild(el('tr', null, el('td', { class: 'empty', colspan: 6 }, 'Sin resultados'))); return; }
      shown.forEach((e) => tbody.appendChild(el('tr', { class: 'click', onclick: () => go('equipos', e.inv) },
        el('td', { class: 'mono' }, e.inv), el('td', null, e.equipo), el('td', null, e.marca || '—'),
        el('td', { class: 'mono' }, e.serie || '—'), el('td', null, e.servicio || '—'),
        el('td', null, pillEstado(L.estadoEquipo(DB, e.inv))))));
      if (list.length > shown.length) tbody.appendChild(el('tr', null, el('td', { class: 'empty', colspan: 6 }, `Mostrando 200 de ${list.length}. Afina la búsqueda.`)));
    }
    input.addEventListener('input', () => { eqQuery = input.value; fill(); });
    root.appendChild(el('div', { class: 'toolbar' }, el('div', { class: 'search' }, el('span', { class: 'mag' }, '⌕'), input)));
    root.appendChild(el('div', { class: 'tablewrap' }, el('table', null,
      el('thead', null, el('tr', null, ...['N° Inventario', 'Equipo', 'Marca', 'Serie', 'Servicio', 'Estado'].map((h) => el('th', null, h)))), tbody)));
    fill();
  }

  function field(k, v) { return el('div', { class: 'f' }, el('div', { class: 'k' }, k), el('div', { class: 'val' }, v || '—')); }

  function renderFicha(root, inv) {
    const e = equipoDe(inv);
    if (!e) { root.appendChild(el('p', null, 'Equipo no encontrado.')); return; }
    const estado = L.estadoEquipo(DB, inv);
    const ots = L.otsDe(DB, inv);
    const abierto = L.otsAbiertasDe(DB, inv);
    const pend = DB.pendientes.filter((x) => x.inv === inv);
    const pendVenc = pend.filter((x) => L.situacionPendiente(x) === 'Vencido').length;
    const prev = DB.preventivo.filter((x) => x.inv === inv);

    root.appendChild(el('div', { class: 'view-head' },
      el('div', null,
        el('button', { class: 'btn ghost sm', onclick: () => go('equipos') }, '← Equipos'),
        el('h1', { style: 'margin-top:6px' }, e.equipo + ' '),
        el('div', { class: 'sub' }, el('span', { class: 'mono' }, inv) , ` · ${e.marca || ''} ${e.modelo || ''}`)),
      el('div', { class: 'qa' },
        el('button', { class: 'btn', onclick: () => formMantencion(inv) }, '+ Preventivo'),
        el('button', { class: 'btn', onclick: () => formOT(inv) }, '+ Correctivo (OT)'),
        el('button', { class: 'btn', onclick: () => formPendiente(inv) }, '+ Pendiente'),
        el('button', { class: 'btn ghost', onclick: () => formEquipo(inv) }, 'Editar'))));

    // Estado actual
    root.appendChild(el('div', { class: 'card pad section' },
      el('div', { style: 'display:flex;gap:14px;flex-wrap:wrap;align-items:center' },
        el('div', null, el('div', { class: 'k', style: 'font-size:11px;color:var(--muted);text-transform:uppercase' }, 'Estado actual'), el('div', { style: 'margin-top:4px' }, pillEstado(estado))),
        el('div', null, el('div', { class: 'k', style: 'font-size:11px;color:var(--muted);text-transform:uppercase' }, 'Caso correctivo'), el('div', { style: 'margin-top:4px' }, abierto.length ? el('span', { class: 'pill no' }, abierto.length + ' abierto(s)') : el('span', { class: 'pill closed' }, 'Sin casos abiertos'))),
        el('div', null, el('div', { class: 'k', style: 'font-size:11px;color:var(--muted);text-transform:uppercase' }, 'Pendientes'), el('div', { style: 'margin-top:4px' }, el('span', { class: 'pill ' + (pendVenc ? 'no' : 'pm') }, `${pend.length} (${pendVenc} vencidos)`))))));

    // Identidad
    root.appendChild(el('div', { class: 'section' }, el('h2', null, 'Identidad'),
      el('div', { class: 'card pad' }, el('div', { class: 'ficha-id' },
        field('N° Inventario', el('span', { class: 'mono' }, e.inv)), field('Equipo', e.equipo),
        field('Marca', e.marca), field('Modelo', e.modelo),
        field('Serie', el('span', { class: 'mono' }, e.serie)), field('Servicio', e.servicio),
        field('Unidad', e.unidad), field('Ubicación', e.ubic)))));

    // Calendario preventivo
    const byMes = {}; prev.forEach((p) => { byMes[p.mes] = p; });
    const calc = el('div', { class: 'calendar' });
    L.MESES.forEach((mes) => {
      const r = byMes[mes]; const code = r ? L.mapMP(r.res) : '';
      calc.appendChild(el('div', { class: 'mo ' + code, title: r ? r.res : 'sin programa' },
        el('div', { class: 'mn' }, mes.slice(0, 3)), el('div', { class: 'mc' }, r ? (r.res || '·') : '·')));
    });
    root.appendChild(el('div', { class: 'section' }, el('h2', null, 'Preventivo 2026 mes a mes'), el('div', { class: 'card pad' }, calc)));

    // Trazabilidad
    const tl = el('div', { class: 'timeline' });
    const evs = [];
    ots.forEach((o) => {
      evs.push({ d: o.fecha, t: `OT ${o.folio} — ${o.evento}`, det: `${o.req || ''} · técnico: ${o.tecnico || '—'}`, click: () => go('correctivo', o.folio) });
    });
    prev.forEach((p) => { if (p.fec || p.res) evs.push({ d: p.fec, t: `Preventiva ${p.mes}: ${p.res}`, det: `${p.ejec || ''} ${p.ing ? '· ' + p.ing : ''} ${p.obs ? '· ' + p.obs : ''}` }); });
    pend.forEach((p) => evs.push({ d: p.creado, t: `Pendiente: ${p.tipo}`, det: `${p.desc || ''} · ${L.situacionPendiente(p)}` }));
    evs.sort((a, b) => (L.parseDate(b.d) || 0) - (L.parseDate(a.d) || 0));
    if (!evs.length) tl.appendChild(el('p', { class: 'muted' }, 'Sin historial.'));
    evs.forEach((ev) => tl.appendChild(el('div', { class: 'ev' + (ev.click ? ' click' : ''), ...(ev.click ? { onclick: ev.click } : {}) },
      el('div', { class: 'when' }, ev.d || 'sin fecha'), el('div', { class: 'what' }, ev.t), ev.det ? el('div', { class: 'det' }, ev.det) : null)));
    root.appendChild(el('div', { class: 'section' }, el('h2', null, 'Trazabilidad — historial completo'), el('div', { class: 'card pad' }, tl)));
  }

  /* ----------------------------------------------------------- PENDIENTES */
  const pf = { q: '', estado: '', situacion: '', prioridad: '', resp: '' };
  function renderPendientes(root) {
    root.appendChild(el('div', { class: 'view-head' },
      el('div', null, el('h1', null, 'Pendientes'), el('div', { class: 'sub' }, 'La cola de acción · situación y atraso calculados en vivo')),
      el('div', { class: 'qa' }, el('button', { class: 'btn primary', onclick: () => formPendiente() }, '+ Nuevo pendiente'))));

    const resp = [...new Set(DB.pendientes.flatMap((p) => [p.respEjec, p.respAdm]).filter(Boolean))].sort();
    const search = el('input', { class: 'inp', placeholder: 'Buscar equipo, tipo, descripción…', value: pf.q });
    const tbody = el('tbody');
    const selEstado = mkSelect(['Por hacer', 'Completado'], pf.estado, 'Estado');
    const selSit = mkSelect(['Vigente', 'Vencido', 'Completado'], pf.situacion, 'Situación');
    const selPrio = mkSelect(['Alta', 'Media', 'Baja'], pf.prioridad, 'Prioridad');
    const selResp = mkSelect(resp, pf.resp, 'Responsable');

    function fill() {
      const q = pf.q.trim().toLowerCase();
      let list = DB.pendientes.slice();
      if (q) list = list.filter((p) => [p.inv, p.equipo, p.tipo, p.desc, p.respEjec].some((v) => String(v || '').toLowerCase().includes(q)));
      if (pf.estado) list = list.filter((p) => p.estado === pf.estado);
      if (pf.prioridad) list = list.filter((p) => p.prioridad === pf.prioridad);
      if (pf.resp) list = list.filter((p) => p.respEjec === pf.resp || p.respAdm === pf.resp);
      if (pf.situacion) list = list.filter((p) => L.situacionPendiente(p) === pf.situacion);
      list.sort((a, b) => (L.diasAtraso(b) ?? -1e9) - (L.diasAtraso(a) ?? -1e9));
      tbody.innerHTML = '';
      if (!list.length) { tbody.appendChild(el('tr', null, el('td', { class: 'empty', colspan: 8 }, 'Sin pendientes'))); return; }
      list.forEach((p) => {
        const s = L.situacionPendiente(p); const d = L.diasAtraso(p);
        const prioCls = { 'Alta': 'pa', 'Media': 'pm', 'Baja': 'pb' }[p.prioridad] || '';
        tbody.appendChild(el('tr', null,
          el('td', { class: 'mono' }, p.inv), el('td', null, p.equipo || (equipoDe(p.inv) || {}).equipo || '—'),
          el('td', null, p.tipo), el('td', { class: 'mono' }, p.vence || '—'),
          el('td', null, el('span', { class: 'pill ' + (s === 'Vencido' ? 'no' : s === 'Completado' ? 'closed' : 'ok') }, s)),
          el('td', { class: 'num' }, d == null ? '—' : (d > 0 ? d + ' d' : d === 0 ? 'hoy' : Math.abs(d) + ' rest.')),
          el('td', null, el('span', { class: 'pill ' + prioCls }, p.prioridad || '—')),
          el('td', { class: 'nowrap' },
            el('button', { class: 'btn ghost sm', title: p.estado === 'Completado' ? 'Reabrir' : 'Completar', onclick: () => togglePendiente(p) }, p.estado === 'Completado' ? '↺' : '✓'),
            el('button', { class: 'btn ghost sm', onclick: () => formPendiente(p.inv, p) }, '✎'),
            el('button', { class: 'btn ghost sm danger', onclick: () => delPendiente(p) }, '🗑'))));
      });
    }
    search.addEventListener('input', () => { pf.q = search.value; fill(); });
    [['estado', selEstado], ['situacion', selSit], ['prioridad', selPrio], ['resp', selResp]].forEach(([k, s]) => s.addEventListener('change', () => { pf[k] = s.value; fill(); }));

    root.appendChild(el('div', { class: 'toolbar' },
      el('div', { class: 'search' }, el('span', { class: 'mag' }, '⌕'), search),
      el('div', { class: 'filters' }, selEstado, selSit, selPrio, selResp)));
    root.appendChild(el('div', { class: 'tablewrap' }, el('table', null,
      el('thead', null, el('tr', null, ...['Inv.', 'Equipo', 'Tipo', 'Vence', 'Situación', 'Atraso', 'Prioridad', 'Acciones'].map((h) => el('th', null, h)))), tbody)));
    fill();
  }
  function mkSelect(opts, value, ph) {
    const s = el('select', { class: 'inp' }); s.appendChild(el('option', { value: '' }, ph));
    opts.forEach((o) => s.appendChild(el('option', { value: o, ...(o === value ? { selected: 'selected' } : {}) }, o)));
    s.value = value || ''; return s;
  }

  function togglePendiente(p) {
    if (p.estado === 'Completado') { p.estado = 'Por hacer'; p.completado = '—'; }
    else { p.estado = 'Completado'; p.completado = L.fmtDate(L.today()); }
    commit();
  }
  function delPendiente(p) {
    confirmDialog('Eliminar pendiente', `¿Eliminar el pendiente "${p.tipo}" de ${p.inv}?`, () => {
      DB.pendientes = DB.pendientes.filter((x) => x !== p); toast('Pendiente eliminado.', 'ok'); commit();
    });
  }

  /* ----------------------------------------------------------- CORRECTIVO */
  let corrFilter = 'Abierto';
  function renderCorrectivo(root) {
    if (route.id) return renderExpediente(root, route.id);
    root.appendChild(el('div', { class: 'view-head' },
      el('div', null, el('h1', null, 'Correctivo'), el('div', { class: 'sub' }, 'Casos (OT) y expedientes por folio SIGEM')),
      el('div', { class: 'qa' }, el('button', { class: 'btn primary', onclick: () => formOT() }, '+ Nuevo caso'))));

    const tabs = el('div', { class: 'tabs' });
    [['Abierto', 'Abiertos'], ['Cerrado', 'Cerrados'], ['', 'Todos']].forEach(([v, lbl]) =>
      tabs.appendChild(el('button', { class: corrFilter === v ? 'active' : '', onclick: () => { corrFilter = v; render(); } }, lbl)));
    root.appendChild(tabs);

    let list = DB.correctivo.ot.slice();
    if (corrFilter) list = list.filter((o) => o.evento === corrFilter);
    list.sort((a, b) => (L.parseDate(b.fecha) || 0) - (L.parseDate(a.fecha) || 0));
    const tbody = el('tbody');
    if (!list.length) tbody.appendChild(el('tr', null, el('td', { class: 'empty', colspan: 7 }, 'Sin casos')));
    list.forEach((o) => {
      const docPend = L.etapasDocumentalesPendientes(DB).some((x) => x.folio === o.folio);
      tbody.appendChild(el('tr', { class: 'click', onclick: () => go('correctivo', o.folio) },
        el('td', { class: 'mono' }, o.folio), el('td', { class: 'mono' }, o.inv), el('td', null, o.equipo),
        el('td', null, o.tecnico || '—'), el('td', { class: 'mono' }, o.fecha || '—'),
        el('td', null, pillEstado(L.estadoEquipo(DB, o.inv))),
        el('td', null, o.evento === 'Abierto' ? el('span', { class: 'pill no' }, 'Abierto') : el('span', { class: 'pill closed' }, 'Cerrado'),
          docPend ? el('span', { class: 'pill doc', style: 'margin-left:4px' }, 'doc.') : null)));
    });
    root.appendChild(el('div', { class: 'tablewrap' }, el('table', null,
      el('thead', null, el('tr', null, ...['Folio SIGEM', 'Inv.', 'Equipo', 'Técnico', 'Fecha', 'Estado equipo', 'Caso'].map((h) => el('th', null, h)))), tbody)));
  }

  function renderExpediente(root, folio) {
    const ot = DB.correctivo.ot.find((o) => o.folio === folio);
    if (!ot) { root.appendChild(el('p', null, 'Caso no encontrado.')); return; }
    const c = DB.correctivo;
    const sel = (arr) => arr.filter((x) => x.folio === folio);
    const docPend = L.etapasDocumentalesPendientes(DB).filter((x) => x.folio === folio);

    root.appendChild(el('div', { class: 'view-head' },
      el('div', null, el('button', { class: 'btn ghost sm', onclick: () => go('correctivo') }, '← Correctivo'),
        el('h1', { style: 'margin-top:6px' }, 'Expediente del caso'),
        el('div', { class: 'sub' }, el('span', { class: 'mono' }, folio), ` · ${ot.equipo}`)),
      el('div', { class: 'qa' },
        ot.evento === 'Abierto'
          ? el('button', { class: 'btn primary', onclick: () => formCerrar(ot) }, 'Cerrar caso')
          : el('button', { class: 'btn ghost', onclick: () => reabrirCaso(ot) }, 'Reabrir caso'))));

    // Cabecera (núcleo heredable)
    root.appendChild(el('div', { class: 'card pad section' }, el('div', { class: 'exp-head' },
      field('Folio SIGEM', el('span', { class: 'mono' }, ot.folio)), field('Equipo', ot.equipo),
      field('N° Inventario', el('span', { class: 'mono' }, ot.inv)), field('N° Serie', el('span', { class: 'mono' }, ot.serie)),
      field('Servicio', ot.servicio), field('Técnico asignado', ot.tecnico),
      field('Estado inicial', ot.estIni), field('Estado actual', pillEstado(L.estadoEquipo(DB, ot.inv))),
      field('Caso', ot.evento === 'Abierto' ? el('span', { class: 'pill no' }, 'Abierto') : el('span', { class: 'pill closed' }, 'Cerrado · ' + (ot.cierre || ''))),
    ), el('div', { style: 'margin-top:8px' }, field('Requerimiento', ot.req)),
      docPend.length ? el('div', { class: 'banner', style: 'margin-top:12px;margin-bottom:0' }, '⚠ Pendiente documental: ' + docPend.length + ' reporte(s) de servicio por recibir.') : null));

    // Menú de acciones
    if (ot.evento === 'Abierto') {
      root.appendChild(el('div', { class: 'actions-menu' },
        el('button', { class: 'btn', onclick: () => formTerreno(ot) }, '🔧 Reparar en terreno'),
        el('button', { class: 'btn', onclick: () => formLineaCompra(ot) }, '🧾 Línea de compra'),
        el('button', { class: 'btn', onclick: () => formRepuestos(ot) }, '⚙ Repuestos'),
        el('button', { class: 'btn', onclick: () => formVisita(ot) }, '👷 Visita técnica'),
        el('button', { class: 'btn', onclick: () => formServicioTecnico(ot) }, '📦 Servicio técnico'),
        el('button', { class: 'btn danger', onclick: () => formBaja(ot) }, '⬇ Dar de baja')));
    }

    // Etapas registradas (orden cronológico simple por sección)
    const wrap = el('div', { class: 'timeline' });
    const add = (when, what, det) => wrap.appendChild(el('div', { class: 'ev' }, el('div', { class: 'when' }, when || 'sin fecha'), el('div', { class: 'what' }, what), det ? el('div', { class: 'det' }, det) : null));
    sel(c.reparacionTerreno).forEach((r) => add(r.fecha, 'Reparación en terreno', `${r.desc || ''} · estado: ${r.estFinal || ''}`));
    sel(c.lineaCompra).forEach((r) => add(r.fechaCot, `Línea de compra (${r.ruta || ''})`, `Prov: ${r.prov || '—'} · ${r.tipo || ''} · cot ${r.nCot || '—'} $${r.monto || '—'}${r.nInf ? ' · Inf.Téc ' + r.nInf : ''}${r.nOC ? ' · OC ' + r.nOC : ''}`));
    sel(c.repuestos).forEach((r) => add(r.fecha, 'Repuestos instalados', `${r.desc || ''} · estado: ${r.estFinal || ''}`));
    sel(c.visitas).forEach((r) => add(r.fecha, 'Visita técnica', `${r.prov || ''} (${r.ingExt || ''}) · ¿reparó? ${r.reparo || '—'} · reporte ${r.nRep || '—'} recibido:${r.repRecibido || '—'}`));
    sel(c.servicioTecnico).forEach((r) => add(r.fEnvio, 'Servicio técnico (envío)', `Hoja ${r.nHoja || '—'} → ${r.empresa || ''}${r.fRetorno ? ' · retorno ' + r.fRetorno + ' (' + (r.estRetorno || '') + ')' : ' · sin retorno'}${r.decision ? ' · ' + r.decision : ''} · reporte ${r.nRep || '—'} recibido:${r.repRecibido || '—'}`));
    sel(c.bajas).forEach((r) => add(r.fecha, 'Baja del equipo', `Doc ${r.folioDoc || '—'} · ${r.motivo || ''} · ${r.resp || ''}`));
    const anything = [c.reparacionTerreno, c.lineaCompra, c.repuestos, c.visitas, c.servicioTecnico, c.bajas].some((a) => sel(a).length);
    if (!anything) wrap.appendChild(el('p', { class: 'muted' }, 'Aún no hay etapas registradas en este expediente.'));
    root.appendChild(el('div', { class: 'section' }, el('h2', null, 'Etapas del expediente'), el('div', { class: 'card pad' }, wrap)));
  }

  function reabrirCaso(ot) { ot.evento = 'Abierto'; ot.cierre = ''; toast('Caso reabierto.', 'ok'); commit(); }

  /* ----------------------------------------------------------- PREVENTIVO */
  let prevTab = 'resumen'; const prevFilter = { q: '', mes: '', res: '' };
  function renderPreventivo(root) {
    root.appendChild(el('div', { class: 'view-head' },
      el('div', null, el('h1', null, 'Preventivo'), el('div', { class: 'sub' }, 'Programa anual 2026 · el registro es la única fuente de verdad')),
      el('div', { class: 'qa' }, el('button', { class: 'btn primary', onclick: () => formMantencion() }, '+ Registrar mantención'))));
    const tabs = el('div', { class: 'tabs' });
    [['resumen', 'Resumen'], ['registro', 'Registro']].forEach(([v, l]) => tabs.appendChild(el('button', { class: prevTab === v ? 'active' : '', onclick: () => { prevTab = v; render(); } }, l)));
    root.appendChild(tabs);
    if (prevTab === 'resumen') renderPrevResumen(root); else renderPrevRegistro(root);
  }
  function renderPrevResumen(root) {
    const m = L.metrics(DB).preventivo; const r = L.resumenPreventivo(DB);
    const metric = (k, v, cls) => el('div', { class: 'metric ' + (cls || '') }, el('div', { class: 'k' }, k), el('div', { class: 'v' }, v));
    root.appendChild(el('div', { class: 'cards grid-5 section' },
      metric('Programadas', m.programadas, 'brand'), metric('Ejecutadas', m.ejecutadas, 'ok'),
      metric('% Avance', m.avance + '%', 'ok'), metric('Reprogramadas', m.reprogramadas, 'st'),
      metric('Por correctivo', m.porCorrectivo, 'st')));

    const mesRows = L.MESES.map((mes) => { const x = r.porMes[mes]; const pct = x.prog ? Math.round(x.E / x.prog * 100) : 0; return { mes, ...x, pct }; });
    root.appendChild(el('div', { class: 'section' }, el('h2', null, 'Avance por mes'),
      el('div', { class: 'tablewrap' }, el('table', null,
        el('thead', null, el('tr', null, ...['Mes', 'Programadas', 'Ejecutadas', '% Avance', ''].map((h) => el('th', null, h)))),
        el('tbody', null, ...mesRows.map((x) => el('tr', null, el('td', null, x.mes), el('td', { class: 'num' }, x.prog), el('td', { class: 'num' }, x.E), el('td', { class: 'num' }, x.pct + '%'),
          el('td', null, el('div', { class: 'progress', style: 'min-width:120px' }, el('i', { style: `width:${x.pct}%` }))))))))));

    const svRows = Object.entries(r.porServicio).map(([sv, x]) => ({ sv, ...x, pct: x.prog ? Math.round(x.E / x.prog * 100) : 0 }))
      .filter((x) => x.prog).sort((a, b) => b.prog - a.prog);
    root.appendChild(el('div', { class: 'section' }, el('h2', null, 'Avance por servicio'),
      el('div', { class: 'tablewrap' }, el('table', null,
        el('thead', null, el('tr', null, ...['Servicio', 'Programadas', 'Ejecutadas', '% Avance'].map((h) => el('th', null, h)))),
        el('tbody', null, ...svRows.map((x) => el('tr', null, el('td', null, x.sv), el('td', { class: 'num' }, x.prog), el('td', { class: 'num' }, x.E), el('td', { class: 'num' }, x.pct + '%'))))))));
  }
  function renderPrevRegistro(root) {
    const search = el('input', { class: 'inp', placeholder: 'Buscar inventario, ingeniero, observación…', value: prevFilter.q });
    const selMes = mkSelect(L.MESES, prevFilter.mes, 'Mes');
    const selRes = mkSelect(cat('resultadoMP'), prevFilter.res, 'Resultado');
    const tbody = el('tbody');
    function fill() {
      const q = prevFilter.q.trim().toLowerCase();
      let list = DB.preventivo.slice();
      if (q) list = list.filter((p) => [p.inv, p.ing, p.obs, p.emp].some((v) => String(v || '').toLowerCase().includes(q)));
      if (prevFilter.mes) list = list.filter((p) => p.mes === prevFilter.mes);
      if (prevFilter.res) list = list.filter((p) => p.res === prevFilter.res);
      const shown = list.slice(0, 300);
      tbody.innerHTML = '';
      if (!shown.length) { tbody.appendChild(el('tr', null, el('td', { class: 'empty', colspan: 7 }, 'Sin registros'))); return; }
      shown.forEach((p) => {
        const code = L.mapMP(p.res); const cls = { E: 'ok', R: 'st', C2: 'st', C3: 'no', B: 'baja' }[code] || '';
        tbody.appendChild(el('tr', { class: 'click', onclick: () => go('equipos', p.inv) },
          el('td', { class: 'mono' }, p.inv), el('td', null, p.mes), el('td', null, el('span', { class: 'pill ' + cls }, p.res || '—')),
          el('td', { class: 'mono' }, p.fec || '—'), el('td', null, p.ejec || '—'), el('td', null, p.ing || '—'), el('td', null, p.obs || '')));
      });
      if (list.length > shown.length) tbody.appendChild(el('tr', null, el('td', { class: 'empty', colspan: 7 }, `Mostrando 300 de ${list.length}.`)));
    }
    search.addEventListener('input', () => { prevFilter.q = search.value; fill(); });
    selMes.addEventListener('change', () => { prevFilter.mes = selMes.value; fill(); });
    selRes.addEventListener('change', () => { prevFilter.res = selRes.value; fill(); });
    root.appendChild(el('div', { class: 'toolbar' }, el('div', { class: 'search' }, el('span', { class: 'mag' }, '⌕'), search), el('div', { class: 'filters' }, selMes, selRes)));
    root.appendChild(el('div', { class: 'tablewrap' }, el('table', null,
      el('thead', null, el('tr', null, ...['Inv.', 'Mes', 'Resultado', 'Fecha', 'Ejecución', 'Ingeniero', 'Observación'].map((h) => el('th', null, h)))), tbody)));
    fill();
  }

  /* ===================================================================== */
  /*  FORMULARIOS + AUTOMATIZACIONES                                        */
  /* ===================================================================== */

  // Autocompletar identidad por N° de inventario (§4.1)
  function invField(value, onResolve) {
    return {
      name: 'inv', label: 'N° Inventario', type: 'text', value: value || '', required: true,
      hint: 'Autocompleta equipo, serie y servicio',
      onChange: (v, vals, api) => {
        const e = equipoDe(v.trim());
        if (e) { if ('equipo' in vals) api.setValue('equipo', e.equipo); if ('serie' in vals) api.setValue('serie', e.serie); if ('servicio' in vals) api.setValue('servicio', e.servicio); }
      },
    };
  }

  function formEquipo(inv) {
    const e = inv ? equipoDe(inv) : null;
    openForm({
      title: e ? 'Editar equipo' : 'Nuevo equipo',
      fields: [
        { name: 'inv', label: 'N° Inventario', type: 'text', value: e ? e.inv : '', required: true, readonly: !!e },
        { name: 'equipo', label: 'Equipo', type: 'text', value: e ? e.equipo : '', required: true },
        { name: 'marca', label: 'Marca', type: 'text', value: e ? e.marca : '' },
        { name: 'modelo', label: 'Modelo', type: 'text', value: e ? e.modelo : '' },
        { name: 'serie', label: 'N° Serie', type: 'text', value: e ? e.serie : '' },
        { name: 'servicio', label: 'Servicio', type: 'select', options: cat('servicios'), value: e ? e.servicio : '' },
        { name: 'unidad', label: 'Unidad', type: 'text', value: e ? e.unidad : '' },
        { name: 'ubic', label: 'Ubicación', type: 'text', value: e ? e.ubic : '' },
      ],
      onSubmit: (v) => {
        if (e) { Object.assign(e, v); toast('Equipo actualizado.', 'ok'); }
        else { if (equipoDe(v.inv)) { toast('Ese inventario ya existe.', 'warn'); return; } v._id = uid(); DB.equipos.push(v); toast('Equipo creado.', 'ok'); }
        closeModal(); commit();
      },
    });
  }

  function formPendiente(inv, existing) {
    const e = inv ? equipoDe(inv) : null;
    const tipos = ['Reprogramación Mantención Preventiva', 'Pendiente documental (Reporte no recibido)', 'Protocolo Interno', 'Protocolo Externo', 'Otro'];
    openForm({
      title: existing ? 'Editar pendiente' : 'Nuevo pendiente', wide: true,
      fields: [
        { ...invField(existing ? existing.inv : (inv || ''), null), value: existing ? existing.inv : (inv || ''), readonly: !!existing },
        { name: 'equipo', label: 'Equipo', type: 'text', value: existing ? existing.equipo : (e ? e.equipo : ''), readonly: true },
        { name: 'serie', label: 'Serie', type: 'text', value: existing ? existing.serie : (e ? e.serie : ''), readonly: true },
        {
          name: 'tipo', label: 'Tipo', type: 'select', options: tipos, value: existing ? existing.tipo : '', required: true,
          onChange: (v, vals, api) => {
            // §4.2 — generar subtareas automáticas si aún no hay
            if (!existing && (!vals.tareas || !vals.tareas.trim())) {
              const tpl = (L.PLANTILLAS_PENDIENTE[v] || []).map((t) => `[ ] ${t}`).join('\n');
              if (tpl) api.setTareas('tareas', tpl);
            }
          },
        },
        { name: 'vence', label: 'Vence', type: 'date', value: existing ? existing.vence : '' },
        { name: 'prioridad', label: 'Prioridad', type: 'select', options: ['Alta', 'Media', 'Baja'], value: existing ? existing.prioridad : 'Media' },
        { name: 'estado', label: 'Estado', type: 'select', options: ['Por hacer', 'Completado'], value: existing ? existing.estado : 'Por hacer' },
        { name: 'respEjec', label: 'Responsable de ejecución', type: 'select', options: cat('ingenieros'), value: existing ? existing.respEjec : 'Cristián Beltrán Oviedo' },
        { name: 'respAdm', label: 'Responsable administrativo', type: 'select', options: cat('ingenieros'), value: existing ? existing.respAdm : 'Cristián Beltrán Oviedo' },
        { name: 'desc', label: 'Descripción', type: 'textarea', value: existing ? existing.desc : '', full: true },
        { name: 'tareas', label: 'Subtareas', type: 'tareas', value: existing ? existing.tareas : '', full: true },
      ],
      onSubmit: (v) => {
        if (existing) {
          if (v.estado === 'Completado' && existing.estado !== 'Completado') v.completado = L.fmtDate(L.today());
          Object.assign(existing, v); toast('Pendiente actualizado.', 'ok');
        } else {
          v._id = uid(); v.creado = L.fmtDate(L.today());
          v.completado = v.estado === 'Completado' ? L.fmtDate(L.today()) : '—';
          v.enEspera = ''; DB.pendientes.push(v); toast('Pendiente creado.', 'ok');
        }
        closeModal(); commit();
      },
    });
  }
  function formOT(inv) {
    const e = inv ? equipoDe(inv) : null;
    openForm({
      title: 'Nuevo caso correctivo (OT)', wide: true,
      intro: 'El folio SIGEM es la raíz del expediente: todo cuelga de él.',
      fields: [
        { name: 'folio', label: 'Folio SIGEM', type: 'text', required: true, hint: 'Conserva el formato exacto' },
        { name: 'fecha', label: 'Fecha de la OT', type: 'date', value: L.fmtDate(L.today()), required: true },
        { ...invField(inv || ''), value: inv || '' },
        { name: 'equipo', label: 'Equipo', type: 'text', value: e ? e.equipo : '', readonly: true },
        { name: 'serie', label: 'N° Serie', type: 'text', value: e ? e.serie : '', readonly: true },
        { name: 'servicio', label: 'Servicio', type: 'text', value: e ? e.servicio : '', readonly: true },
        { name: 'tecnico', label: 'Técnico asignado', type: 'select', options: cat('ingenieros'), required: true },
        { name: 'estIni', label: 'Estado inicial', type: 'select', options: cat('estadoEquipo'), value: 'No Operativo' },
        { name: 'req', label: 'Requerimiento / falla', type: 'textarea', full: true, required: true },
      ],
      onSubmit: (v) => {
        if (!equipoDe(v.inv)) { toast('Inventario no encontrado en la base.', 'warn'); return; }
        if (DB.correctivo.ot.some((o) => o.folio === v.folio)) { toast('Ese folio ya existe.', 'warn'); return; }
        const ot = { ...v, evento: 'Abierto', cierre: '', _id: uid() };
        DB.correctivo.ot.push(ot); toast('OT creada.', 'ok'); closeModal();
        reindex(); persist(); go('correctivo', ot.folio);
      },
    });
  }

  // Núcleo heredable (solo lectura) para las etapas del expediente
  function heredables(ot) {
    return [
      { name: 'folio', label: 'Folio SIGEM', type: 'text', value: ot.folio, readonly: true },
      { name: 'equipo', label: 'Equipo', type: 'text', value: ot.equipo, readonly: true },
      { name: 'inv', label: 'N° Inventario', type: 'text', value: ot.inv, readonly: true },
      { name: 'serie', label: 'N° Serie', type: 'text', value: ot.serie, readonly: true },
      { name: 'servicio', label: 'Servicio', type: 'text', value: ot.servicio, readonly: true },
      { name: 'tecnico', label: 'Técnico', type: 'text', value: ot.tecnico, readonly: true },
    ];
  }
  function closeOT(ot, fecha) { ot.evento = 'Cerrado'; ot.cierre = fecha || L.fmtDate(L.today()); }

  function formTerreno(ot) {
    openForm({
      title: 'Reparar en terreno', wide: true,
      intro: 'Reparación interna directa: al guardar, cierra la OT (cierre operativo). No genera pendiente documental.',
      fields: [...heredables(ot),
        { name: 'fecha', label: 'Fecha', type: 'date', value: L.fmtDate(L.today()), required: true, full: true },
        { name: 'desc', label: 'Tarea realizada', type: 'textarea', full: true, required: true },
        { name: 'estFinal', label: 'Estado final', type: 'select', options: cat('estadoEquipo'), value: 'Operativo', full: true },
      ],
      onSubmit: (v) => {
        DB.correctivo.reparacionTerreno.push({ folio: ot.folio, fecha: v.fecha, desc: v.desc, estFinal: v.estFinal, _id: uid() });
        if (v.estFinal === 'Operativo') closeOT(ot, v.fecha);
        toast('Reparación en terreno registrada.', 'ok'); closeModal(); commit();
      },
    });
  }

  function formLineaCompra(ot) {
    openForm({
      title: 'Línea de compra', wide: true,
      intro: 'Trato Directo vs Compra Ágil depende de la empresa (representante exclusiva), no del monto.',
      fields: [...heredables(ot),
        { name: 'ruta', label: 'Ruta que origina', type: 'select', options: ['Repuestos', 'Visita', 'Servicio Técnico'], required: true },
        { name: 'fechaCot', label: 'Fecha cotización', type: 'date', value: L.fmtDate(L.today()) },
        { name: 'prov', label: 'Proveedor cotizado', type: 'select', options: cat('empresas') },
        { name: 'nCot', label: 'N° cotización', type: 'text' },
        { name: 'monto', label: 'Monto', type: 'text' },
        { name: 'tipo', label: 'Tipo de compra', type: 'select', options: cat('tipoCompra'), value: 'Compra Ágil' },
        { subTitle: 'Informe Técnico (solo Trato Directo)', name: '_sf', when: (v) => v.tipo === 'Trato Directo' },
        { name: 'nInf', label: 'N° Informe Técnico', type: 'text', when: (v) => v.tipo === 'Trato Directo', required: true },
        { name: 'fInf', label: 'Fecha del informe', type: 'date', when: (v) => v.tipo === 'Trato Directo' },
        { name: 'respInf', label: 'Responsable del informe', type: 'select', options: cat('ingenieros'), when: (v) => v.tipo === 'Trato Directo' },
        { name: 'nOC', label: 'N° OC (Finanzas)', type: 'text' },
        { name: 'fOC', label: 'Fecha OC', type: 'date' },
        { name: 'descOC', label: 'Descripción OC', type: 'text', full: true },
        { name: 'fEnvio', label: 'Fecha envío OC al proveedor', type: 'date' },
      ],
      onSubmit: (v) => {
        const row = { folio: ot.folio, ruta: v.ruta, fechaCot: v.fechaCot, prov: v.prov, nCot: v.nCot, monto: v.monto, tipo: v.tipo, nInf: v.tipo === 'Trato Directo' ? v.nInf : '', fInf: v.tipo === 'Trato Directo' ? v.fInf : '', respInf: v.tipo === 'Trato Directo' ? v.respInf : '', nOC: v.nOC, fOC: v.fOC, descOC: v.descOC, fEnvio: v.fEnvio, _id: uid() };
        DB.correctivo.lineaCompra.push(row); toast('Línea de compra registrada.', 'ok'); closeModal(); commit();
      },
    });
  }

  function formRepuestos(ot) {
    openForm({
      title: 'Repuestos (instalados por el ingeniero)', wide: true,
      intro: 'Reparación interna con repuesto: al guardar, cierra la OT. No genera pendiente documental.',
      fields: [...heredables(ot),
        { name: 'fecha', label: 'Fecha', type: 'date', value: L.fmtDate(L.today()), required: true, full: true },
        { name: 'desc', label: 'Tarea realizada', type: 'textarea', full: true, required: true },
        { name: 'estFinal', label: 'Estado final', type: 'select', options: cat('estadoEquipo'), value: 'Operativo', full: true },
      ],
      onSubmit: (v) => {
        DB.correctivo.repuestos.push({ folio: ot.folio, fecha: v.fecha, desc: v.desc, estFinal: v.estFinal, _id: uid() });
        if (v.estFinal === 'Operativo') closeOT(ot, v.fecha);
        toast('Repuestos registrados.', 'ok'); closeModal(); commit();
      },
    });
  }

  function formVisita(ot) {
    openForm({
      title: 'Visita técnica', wide: true,
      intro: 'El Reporte de Servicio se entrega siempre. Si ¿Reporte recibido? = No, queda pendiente documental.',
      fields: [...heredables(ot),
        { name: 'fecha', label: 'Fecha de la visita', type: 'date', value: L.fmtDate(L.today()) },
        { name: 'prov', label: 'Proveedor / empresa', type: 'select', options: cat('empresas') },
        { name: 'ingExt', label: 'Ingeniero externo', type: 'text' },
        { name: 'nRep', label: 'N° Reporte de Servicio', type: 'text' },
        { name: 'fRep', label: 'Fecha del reporte', type: 'date' },
        { name: 'reparo', label: '¿Reparó?', type: 'select', options: ['Sí', 'No'], value: '' },
        { subTitle: 'Cierre (solo si reparó)', name: '_sf1', when: (v) => v.reparo === 'Sí' },
        { name: 'desc', label: 'Tarea realizada', type: 'textarea', when: (v) => v.reparo === 'Sí', full: true },
        { name: 'estFinal', label: 'Estado final', type: 'select', options: cat('estadoEquipo'), value: 'Operativo', when: (v) => v.reparo === 'Sí' },
        { name: 'cierre', label: 'Fecha de cierre', type: 'date', value: L.fmtDate(L.today()), when: (v) => v.reparo === 'Sí' },
        { subTitle: 'Pendiente documental', name: '_sf2' },
        { name: 'repRecibido', label: '¿Reporte recibido?', type: 'select', options: ['Sí', 'No'], value: 'No' },
        { name: 'arch', label: 'Archivado en carpeta física', type: 'select', options: ['Sí', 'No'], value: 'No' },
        { name: 'respCons', label: 'Responsable de conseguir el reporte', type: 'select', options: cat('ingenieros'), value: ot.tecnico },
        { name: 'respAdm', label: 'Responsable administrativo', type: 'select', options: cat('ingenieros'), value: 'Cristián Beltrán Oviedo' },
      ],
      onSubmit: (v) => {
        const reparo = v.reparo === 'Sí';
        const row = { folio: ot.folio, fecha: v.fecha, prov: v.prov, ingExt: v.ingExt, nRep: v.nRep, fRep: v.fRep, arch: v.repRecibido === 'Sí' ? (v.arch || 'Sí') : 'No', reparo: v.reparo, desc: reparo ? v.desc : '', estFinal: reparo ? v.estFinal : '', cierre: reparo ? v.cierre : '', repRecibido: v.repRecibido, respCons: v.respCons, respAdm: v.respAdm, _id: uid() };
        DB.correctivo.visitas.push(row);
        if (reparo && v.estFinal === 'Operativo') closeOT(ot, v.cierre);
        maybeDocumental(ot, v.repRecibido, v.respCons, v.respAdm);
        toast('Visita registrada.', 'ok'); closeModal(); commit();
      },
    });
  }

  function formServicioTecnico(ot) {
    openForm({
      title: 'Servicio técnico (envío)', wide: true,
      intro: 'Al registrar el envío, el equipo pasa a "Servicio Técnico". Al retorno, define el estado.',
      fields: [...heredables(ot),
        { name: 'nHoja', label: 'N° hoja de envío', type: 'text' },
        { name: 'respEnvia', label: 'Responsable que envía', type: 'select', options: cat('ingenieros'), value: ot.tecnico },
        { name: 'fEnvio', label: 'Fecha de envío', type: 'date', value: L.fmtDate(L.today()) },
        { name: 'empresa', label: 'Empresa destino', type: 'select', options: cat('empresas') },
        { name: 'nRep', label: 'N° Reporte de Servicio', type: 'text' },
        { name: 'fRep', label: 'Fecha del reporte', type: 'date' },
        { subTitle: 'Retorno', name: '_sf0' },
        { name: 'fRetorno', label: 'Fecha de retorno', type: 'date' },
        { name: 'guia', label: 'Guía de despacho', type: 'text' },
        { name: 'estRetorno', label: 'Estado al retorno', type: 'select', options: cat('estadoEquipo'), value: '' },
        { name: 'decision', label: 'Decisión de reevaluación', type: 'select', options: cat('decisionReev'), when: (v) => v.estRetorno === 'No Operativo', hint: 'Solo si vuelve No Operativo' },
        { subTitle: 'Pendiente documental', name: '_sf2' },
        { name: 'repRecibido', label: '¿Reporte recibido?', type: 'select', options: ['Sí', 'No'], value: 'No' },
        { name: 'arch', label: 'Archivado en carpeta física', type: 'select', options: ['Sí', 'No'], value: 'No' },
        { name: 'respCons', label: 'Responsable de conseguir el reporte', type: 'select', options: cat('ingenieros'), value: ot.tecnico },
        { name: 'respAdm', label: 'Responsable administrativo', type: 'select', options: cat('ingenieros'), value: 'Cristián Beltrán Oviedo' },
      ],
      onSubmit: (v) => {
        const row = { folio: ot.folio, nHoja: v.nHoja, respEnvia: v.respEnvia, fEnvio: v.fEnvio, empresa: v.empresa, nRep: v.nRep, fRep: v.fRep, arch: v.repRecibido === 'Sí' ? (v.arch || 'Sí') : 'No', fRetorno: v.fRetorno, guia: v.guia, estRetorno: v.estRetorno, decision: v.estRetorno === 'No Operativo' ? v.decision : '', repRecibido: v.repRecibido, respCons: v.respCons, respAdm: v.respAdm, _id: uid() };
        DB.correctivo.servicioTecnico.push(row);
        // Estado: con retorno Operativo, cierra operativamente
        if (v.fRetorno && v.estRetorno === 'Operativo') closeOT(ot, v.fRetorno);
        maybeDocumental(ot, v.repRecibido, v.respCons, v.respAdm);
        toast('Servicio técnico registrado.', 'ok'); closeModal(); commit();
      },
    });
  }

  function formBaja(ot) {
    openForm({
      title: 'Dar de baja el equipo', wide: true,
      fields: [...heredables(ot),
        { name: 'folioDoc', label: 'Folio documento de baja', type: 'text', required: true },
        { name: 'resp', label: 'Responsable de la baja', type: 'select', options: cat('ingenieros'), value: ot.tecnico },
        { name: 'fecha', label: 'Fecha de la baja', type: 'date', value: L.fmtDate(L.today()) },
        { name: 'motivo', label: 'Motivo', type: 'textarea', full: true, required: true },
      ],
      onSubmit: (v) => {
        DB.correctivo.bajas.push({ folio: ot.folio, folioDoc: v.folioDoc, resp: v.resp, fecha: v.fecha, motivo: v.motivo, _id: uid() });
        closeOT(ot, v.fecha);
        toast('Equipo dado de baja.', 'ok'); closeModal(); commit();
      },
    });
  }

  function formCerrar(ot) {
    openForm({
      title: 'Cerrar caso (cierre operativo en SIGEM)',
      fields: [
        { name: 'cierre', label: 'Fecha de cierre', type: 'date', value: L.fmtDate(L.today()), required: true, full: true },
      ],
      onSubmit: (v) => {
        closeOT(ot, v.cierre);
        const doc = L.etapasDocumentalesPendientes(DB).filter((x) => x.folio === ot.folio);
        toast('Caso cerrado.' + (doc.length ? ' Queda pendiente documental.' : ''), doc.length ? 'warn' : 'ok');
        closeModal(); commit();
      },
    });
  }

  // §4.4 — al cerrar/registrar con reporte No recibido, ofrecer crear el pendiente documental
  function maybeDocumental(ot, repRecibido, respCons, respAdm) {
    if (repRecibido !== 'No') return;
    const tipo = 'Pendiente documental (Reporte no recibido)';
    const yaExiste = DB.pendientes.some((p) => p.inv === ot.inv && p.tipo === tipo && p.estado !== 'Completado' && (p.desc || '').includes(ot.folio));
    if (yaExiste) return;
    setTimeout(() => confirmDialog('Crear pendiente documental',
      `El reporte de la OT ${ot.folio} no se ha recibido. ¿Crear el pendiente documental con sus tareas?`,
      () => {
        const e = equipoDe(ot.inv) || {};
        DB.pendientes.push({
          inv: ot.inv, equipo: e.equipo || ot.equipo, serie: e.serie || ot.serie, tipo,
          vence: '', estado: 'Por hacer', prioridad: 'Media', respEjec: respCons || ot.tecnico,
          respAdm: respAdm || 'Cristián Beltrán Oviedo', enEspera: '',
          desc: `Reporte de Servicio por recibir (OT ${ot.folio}).`,
          tareas: (L.PLANTILLAS_PENDIENTE[tipo] || []).map((t) => `[ ] ${t}`).join('\n'),
          completado: '—', creado: L.fmtDate(L.today()), _id: uid(),
        });
        toast('Pendiente documental creado.', 'ok'); commit();
      }, 'Crear pendiente'), 250);
  }

  function formMantencion(inv) {
    const e = inv ? equipoDe(inv) : null;
    let suggestApi = null;
    openForm({
      title: 'Registrar mantención preventiva', wide: true,
      intro: 'El estado del equipo tras la MP decide los cruces: No Operativo → abrir OT; en ST → C2; esperando repuestos → C3.',
      fields: [
        { ...invField(inv || ''), value: inv || '' },
        { name: 'equipo', label: 'Equipo', type: 'text', value: e ? e.equipo : '', readonly: true },
        { name: 'mes', label: 'Mes', type: 'select', options: L.MESES, required: true },
        { name: 'ejec', label: 'Ejecución', type: 'select', options: cat('ejecucionMP'), value: 'Interno' },
        { name: 'emp', label: 'Empresa (si externo)', type: 'select', options: cat('empresas'), when: (v) => v.ejec === 'Externo' },
        {
          name: 'res', label: 'Resultado / código', type: 'select', options: cat('resultadoMP'), required: true,
          onChange: (v, vals, api) => { suggestCruce(vals, api); },
        },
        { name: 'fec', label: 'Fecha', type: 'date', value: L.fmtDate(L.today()) },
        {
          name: 'est', label: 'Estado del equipo tras MP', type: 'select', options: cat('estadoEquipo'), value: '',
          onChange: (v, vals, api) => { suggestCruce(vals, api); },
        },
        { name: 'ing', label: 'Ingeniero', type: 'select', options: cat('ingenieros') },
        { name: 'pi', label: 'Protocolo interno', type: 'select', options: ['Subido', 'Pendiente'], value: '' },
        { name: 'pe', label: 'Protocolo externo', type: 'select', options: ['Subido', 'Pendiente', 'No aplica'], value: '', when: (v) => v.ejec === 'Externo' },
        { name: 'obs', label: 'Observación', type: 'textarea', full: true },
      ],
      onSubmit: (v) => {
        const row = { inv: v.inv, mes: v.mes, ejec: v.ejec, emp: v.ejec === 'Externo' ? v.emp : '', res: v.res, fec: v.fec, est: v.est, ing: v.ing, pi: v.pi, pe: v.ejec === 'Externo' ? v.pe : '', obs: v.obs, _id: uid() };
        DB.preventivo.push(row);
        closeModal();
        // §4.6 — si la MP deja el equipo No Operativo, proponer abrir OT
        if (v.est === 'No Operativo') {
          setTimeout(() => confirmDialog('Abrir OT correctiva',
            `La mantención dejó el equipo ${v.inv} No Operativo. ¿Abrir una OT correctiva?`,
            () => { commit(); formOT(v.inv); }, 'Abrir OT'), 200);
        }
        toast('Mantención registrada.', 'ok'); commit();
      },
    });
    // sugerencia inicial de cruce según estado actual del equipo (C2/C3/Baja)
    function suggestCruce(vals, api) {
      if (!vals.inv) return;
      const st = L.estadoEquipo(DB, vals.inv);
      let sugerido = null;
      if (st === 'Servicio Técnico') sugerido = 'C2';
      else if (st === 'No Operativo') sugerido = 'C3';
      else if (st === 'Baja') sugerido = 'Baja';
      if (sugerido && !vals.res) api.setValue('res', sugerido);
    }
  }

  /* ===================================================================== */
  /*  NAVEGACIÓN / RENDER                                                   */
  /* ===================================================================== */
  function go(view, id) { route = { view, id: id || null, tab: null }; document.body.classList.remove('nav-open'); window.scrollTo(0, 0); render(); }

  const VIEWS = {
    panel: { label: 'Panel', ico: '◧', fn: renderPanel },
    equipos: { label: 'Equipos', ico: '▦', fn: renderEquipos },
    correctivo: { label: 'Correctivo', ico: '🔧', fn: renderCorrectivo },
    preventivo: { label: 'Preventivo', ico: '📅', fn: renderPreventivo },
    pendientes: { label: 'Pendientes', ico: '✓', fn: renderPendientes },
  };

  function render() {
    // sidebar nav activo
    $$('.nav button').forEach((b) => b.classList.toggle('active', b.dataset.view === route.view));
    const root = $('#content'); root.innerHTML = '';
    (VIEWS[route.view] || VIEWS.panel).fn(root);
  }

  function buildShell() {
    const nav = el('div', { class: 'nav' });
    Object.entries(VIEWS).forEach(([k, v]) => nav.appendChild(
      el('button', { 'data-view': k, onclick: () => go(k) }, el('span', { class: 'ico' }, v.ico), v.label)));

    const persist = el('div', { class: 'persist' },
      el('div', { class: 'pbtns' },
        el('button', { onclick: linkFile }, 'Vincular archivo'),
        el('button', { onclick: openFile }, 'Abrir'),
        el('button', { onclick: exportFile }, 'Exportar'),
        el('button', { onclick: importFile }, 'Importar'),
        el('button', { onclick: resetSeed }, 'Restablecer')),
      el('div', { class: 'stat', id: 'persistStat' }));

    const sidebar = el('aside', { class: 'sidebar' },
      el('div', { class: 'brand' }, el('b', null, 'MP 2026 · HHHA'), el('span', null, 'Gestión y trazabilidad de equipos clínicos')),
      nav, persist);

    const topbar = el('div', { class: 'topbar' },
      el('button', { class: 'hamb', onclick: () => document.body.classList.toggle('nav-open') }, '☰'),
      el('b', null, 'MP 2026 · HHHA'));

    const main = el('main', { class: 'main' }, topbar, el('div', { class: 'content', id: 'content' }));
    const scrim = el('div', { class: 'scrim', onclick: () => document.body.classList.remove('nav-open') });
    document.body.appendChild(el('div', { class: 'app' }, sidebar, main));
    document.body.appendChild(scrim);
  }

  /* --------------------------------------------------------------- boot */
  function boot() {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(LS_KEY)); } catch (e) {}
    loadDB(saved && saved.equipos ? saved : window.__SEED__);
    buildShell();
    updatePersistUI();
    render();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

  // exponer para depuración
  window.__APP__ = { get DB() { return DB; }, metrics: () => L.metrics(DB), go };
})();
