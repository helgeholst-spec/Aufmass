/* Holst ESM – Datenerfassung: App-Logik (offline-first, IndexedDB, Fotos, Export) */
{
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const N = CALC.n;
const fmt = (v, d = 0) => isFinite(v) ? Number(v).toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d }) : '–';
const eur = v => isFinite(v) ? fmt(Math.round(v)) + ' €' : '–';
const todayISO = () => { const t = new Date(); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const IN_CLAUDE = !!(window.claude && typeof window.claude.use === 'function');

/* ---------- Speicher: IndexedDB, Fallback Arbeitsspeicher ---------- */
const DB = (() => {
  let db = null, mem = { rec: new Map(), photo: new Map() }, ok = false;
  const open = () => new Promise(res => {
    try {
      const r = indexedDB.open('holst-esm', 1);
      r.onupgradeneeded = () => { const d = r.result; d.createObjectStore('rec', { keyPath: 'id' }); const p = d.createObjectStore('photo', { keyPath: 'id' }); p.createIndex('rec', 'rec'); };
      r.onsuccess = () => { db = r.result; ok = true; res(true); };
      r.onerror = () => res(false);
    } catch (e) { res(false); }
  });
  const tx = (st, mode, fn) => new Promise((res, rej) => {
    if (!ok) { try { res(fn(null)); } catch (e) { rej(e); } return; }
    const t = db.transaction(st, mode), s = t.objectStore(st); let out;
    const r = fn(s); if (r && 'onsuccess' in r) r.onsuccess = () => out = r.result;
    t.oncomplete = () => res(out); t.onerror = () => rej(t.error);
  });
  return {
    open, get ok() { return ok; },
    all: () => ok ? tx('rec', 'readonly', s => s.getAll()) : Promise.resolve([...mem.rec.values()]),
    get: id => ok ? tx('rec', 'readonly', s => s.get(id)) : Promise.resolve(mem.rec.get(id)),
    put: r => ok ? tx('rec', 'readwrite', s => s.put(r)) : Promise.resolve(mem.rec.set(r.id, r)),
    del: async id => { if (!ok) { mem.rec.delete(id); [...mem.photo.values()].filter(p => p.rec === id).forEach(p => mem.photo.delete(p.id)); return; } const ps = await DB.photos(id); await tx('photo', 'readwrite', s => { ps.forEach(p => s.delete(p.id)); }); return tx('rec', 'readwrite', s => s.delete(id)); },
    photos: rec => ok ? tx('photo', 'readonly', s => s.index('rec').getAll(rec)) : Promise.resolve([...mem.photo.values()].filter(p => p.rec === rec)),
    putPhoto: p => ok ? tx('photo', 'readwrite', s => s.put(p)) : Promise.resolve(mem.photo.set(p.id, p)),
    delPhoto: id => ok ? tx('photo', 'readwrite', s => s.delete(id)) : Promise.resolve(mem.photo.delete(id))
  };
})();

/* ---------- Einstellungen ---------- */
const LS = { get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };
let SET = Object.assign({}, CALC.DEF, { berater: '' }, LS.get('esm-settings', {}));
const saveSet = () => LS.set('esm-settings', SET);

/* ---------- Zustand ---------- */
let REC = null, PHOTOS = [], SEC = 0, VIEW = 'kunden', RES = null, saveT = null;
const D = () => REC.data;
const visible = f => VIS(f, D());
const isReq = f => REQ(f, D());
const TY = () => REC ? TYP.calc(D()) : { sc: {}, prim: null, sec: null, label: '' };
const lab = f => { const t = TY(); return (f.lt && t.prim && f.lt[t.prim]) || f.l; };
// Abschnittsreihenfolge: nach Kundentyp sortiert, ohne Abschnitte, die zur Projektart nicht passen
function ORD() {
  const t = TY(), ids = (t.prim && TYP.ORDER[t.prim]) || TYP.BASE;
  return ids.map(id => SCHEMA.findIndex(s => s.id === id)).filter(i => i >= 0 && SVIS(SCHEMA[i], D()));
}
const badge = t => t && t.prim ? `<span class="tbadge" style="--c1:${TYP.C[t.prim].hex};--c2:${TYP.C[t.sec || t.prim].hex}">${esc(t.label)}</span>` : '';

function toast(msg, ms = 2600) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), ms); }
function setSaved(txt) { $('#saveState').textContent = txt; }
function netState() { const on = navigator.onLine; $('#netDot').classList.toggle('off', !on); return on; }
addEventListener('online', netState); addEventListener('offline', netState);

function newRecord() {
  const data = { termin_datum: todayISO(), berater: SET.berater || '' };
  SCHEMA.forEach(s => s.f.forEach(f => { if (f.def !== undefined) data[f.k] = f.def; if (f.t === 'rows') data[f.k] = Array.from({ length: f.min || 1 }, () => ({})); }));
  const y = new Date().getFullYear();
  data.strom_jahre = [{ jahr: y - 1 }, { jahr: y - 2 }, { jahr: y - 3 }];
  data.heiz_jahre = [{ jahr: y - 1 }, { jahr: y - 2 }, { jahr: y - 3 }];
  return { id: uid(), created: new Date().toISOString(), updated: new Date().toISOString(), data, wetter: null };
}
function scheduleSave() {
  setSaved('Speichert …');
  clearTimeout(saveT);
  saveT = setTimeout(async () => { REC.updated = new Date().toISOString(); await DB.put(REC); setSaved(DB.ok ? 'Auf dem Gerät gespeichert' : 'Nur im Arbeitsspeicher'); }, 350);
}
function recalc() { RES = CALC.run(D(), SET, REC.wetter); }

/* ---------- Pflicht / Vollständigkeit ---------- */
function isFilled(f, d) {
  const v = d[f.k];
  if (f.t === 'photo') return PHOTOS.some(p => p.field === f.k);
  if (f.t === 'rows') return (v || []).some(r => r && f.c.some((c, i) => i > 0 ? String(r[c.k] ?? '').trim() : false) || (r && f.c.length === 1 && String(r[f.c[0].k] ?? '').trim()));
  if (f.t === 'multi') return Array.isArray(v) ? v.length > 0 : !!v;
  if (f.t === 'check') return !!v;
  if (f.t === 'sig') return !!v;
  return v !== undefined && v !== null && String(v).trim() !== '';
}
function missing(secIdx) {
  const out = [];
  SCHEMA.forEach((s, i) => { if (secIdx !== undefined && i !== secIdx) return; if (!SVIS(s, D())) return; s.f.forEach(f => { if (isReq(f) && visible(f) && !isFilled(f, D())) out.push({ s, f }); }); });
  return out;
}
function secCount(i) { const s = SCHEMA[i]; const req = s.f.filter(f => isReq(f) && visible(f)); return { all: req.length, done: req.filter(f => isFilled(f, D())).length }; }

/* ---------- Rendering: Felder ---------- */
function unitOf(f) { return typeof f.u === 'function' ? f.u(D()) : f.u || ''; }
/* ---------- Einwände ---------- */
const EIG = () => SET.einw || (SET.einw = []);
const einwList = () => EINW.list(D(), EIG());
function einwHTML(f, v) {
  const rows = v && v.length ? v : [{}];
  const lst = einwList();
  const grp = (t, a) => a.length ? `<optgroup label="${t}">${a.map(x => `<option value="${x.id}">${esc(x.e)}</option>`).join('')}</optgroup>` : '';
  const opts = grp('Allgemein', lst.filter(x => !x.pv && !x.wp && !x.eigen)) + grp('Wärmepumpe', lst.filter(x => x.wp)) + grp('Photovoltaik', lst.filter(x => x.pv)) + grp('Eigene Sammlung', lst.filter(x => x.eigen));
  return `<div class="einwl">${rows.map((r, i) => {
    const sel = `<select data-einw="${f.k}" data-i="${i}" aria-label="Einwand auswählen"><option value="">Einwand wählen …</option>${opts.replace(`value="${r.id}"`, `value="${r.id}" selected`)}<option value="sonst" ${r.id === 'sonst' ? 'selected' : ''}>Sonstige (neuer Einwand)</option></select>`;
    const known = r.id === 'sonst' && r.e && EIG().some(x => x.e.trim().toLowerCase() === r.e.trim().toLowerCase());
    return `<div class="einw${r.st === 'offen' ? ' offen' : r.st === 'geklärt' ? ' ok' : ''}">
      <div class="einwtop">${sel}<select data-row="${f.k}" data-i="${i}" data-c="st" aria-label="Status"><option value="">Status</option>${['geklärt', 'offen'].map(o => `<option ${r.st === o ? 'selected' : ''}>${o}</option>`).join('')}</select><button class="btn sm" data-delrow="${f.k}" data-i="${i}" aria-label="Einwand löschen">×</button></div>
      ${r.id === 'sonst' ? `<input type="text" data-row="${f.k}" data-i="${i}" data-c="e" value="${esc(r.e)}" placeholder="Neuer Einwand als Stichwort" aria-label="Neuer Einwand">` : (!r.id && r.e ? `<input type="text" data-row="${f.k}" data-i="${i}" data-c="e" value="${esc(r.e)}" aria-label="Einwand">` : '')}
      ${r.id && TY().prim ? `<div class="etip" style="--c1:${TYP.C[TY().prim].hex}"><b>${esc(TYP.C[TY().prim].n)}:</b> ${esc(EINW.T[TY().prim])}</div>` : ''}
      <textarea data-row="${f.k}" data-i="${i}" data-c="a" rows="${Math.min(9, Math.max(3, String(r.a || '').split('\n').length + 1))}" placeholder="Antwort und Gegenfrage als Stichpunkte" aria-label="Antwort">${esc(r.a)}</textarea>
      ${r.id === 'sonst' ? `<div class="row small">${known ? '<span class="mut">Ist bereits in Ihrer Einwand-Sammlung.</span>' : `<button class="btn sm" data-einwsave="${f.k}" data-i="${i}">In Einwand-Sammlung übernehmen</button><span class="mut">Steht danach bei allen Kunden im Menü.</span>`}</div>` : ''}
    </div>`; }).join('')}</div><button class="btn sm" data-addrow="${f.k}">+ Einwand</button>`;
}
function einwPick(k, i, id) {
  const a = D()[k] = D()[k] || []; const r = a[i] = a[i] || {};
  const untouched = !String(r.a || '').trim() || r.a === r.auto;
  r.id = id;
  if (id === 'sonst') { if (r.auto && r.a === r.auto) r.a = ''; r.e = ''; r.auto = ''; }
  else if (id) { recalc(); const it = einwList().find(x => x.id === id); r.e = it ? it.e : ''; const t = it ? EINW.text(it, D(), RES, SET, TY()) : ''; if (untouched) r.a = t; r.auto = t; }
  rerenderField(k); afterChange(k);
}
function fieldHTML(f) {
  const d = D(), v = d[f.k], id = 'f_' + f.k;
  if (f.t === 'live') return `<div class="live" id="live_${f.id}"></div>`;
  if (f.t === 'sum') return `<div class="card" id="sumBox"></div>`;
  if (f.t === 'info') return `<div ${f.k ? `data-fk="${f.k}"` : ''} class="${f.warn ? 'warnbox bad' : 'note'}">${esc(f.lf ? f.lf(d) : f.l)}</div>`;
  const cls = 'fld' + (isReq(f) ? ' req' : '') + (f.help ? ' helpfld' : ''); const L = lab(f);
  const ib = f.info && INFO[f.info] ? ` <button type="button" class="ibtn" data-info="${f.info}" aria-label="Info und Skizzen">i</button>` : '';
  let inner = '';
  const u = unitOf(f);
  switch (f.t) {
    case 'text': inner = `<input id="${id}" data-k="${f.k}" type="text"${f.dl ? ` list="dl_${f.k}"` : ''} value="${esc(v)}" ${f.im === 'numeric' ? 'inputmode="numeric"' : f.im === 'tel' ? 'inputmode="tel" type="tel"' : f.im === 'email' ? 'inputmode="email"' : ''} ${f.ac ? `autocomplete="${f.ac}"` : 'autocomplete="off"'}>`; break;
    case 'num': inner = `<div class="unit"><input id="${id}" data-k="${f.k}" type="text" inputmode="decimal" value="${esc(v)}">${u ? `<span>${esc(u)}</span>` : ''}</div>`; break;
    case 'date': inner = `<input id="${id}" data-k="${f.k}" type="date" value="${esc(v)}">`; break;
    case 'dt': inner = `<input id="${id}" data-k="${f.k}" type="datetime-local" value="${esc(v)}">`; break;
    case 'ta': inner = `<textarea id="${id}" data-k="${f.k}">${esc(v)}</textarea>`; break;
    case 'sel': inner = `<select id="${id}" data-k="${f.k}"><option value="">Bitte wählen</option>${f.o.concat(v && !f.o.includes(v) ? [v] : []).map(o => `<option ${v === o ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`; break;
    case 'btn': inner = `<div class="bigbtns" role="radiogroup">${f.o.map(o => `<label class="bigbtn"><input type="radio" name="${id}" data-k="${f.k}" value="${esc(o)}" ${v === o ? 'checked' : ''}><span>${esc(o)}</span></label>`).join('')}</div>`; break;
    case 'yn': inner = `<div class="chips" role="radiogroup">${['Ja', 'Nein'].map(o => `<label class="chip"><input type="radio" name="${id}" data-k="${f.k}" value="${o}" ${v === o ? 'checked' : ''}><span>${o}</span></label>`).join('')}</div>`; break;
    case 'multi': inner = `<div class="chips">${f.o.concat((Array.isArray(v) ? v : v ? [v] : []).filter(x => !f.o.includes(x))).map(o => `<label class="chip"><input type="checkbox" data-multi="${f.k}" value="${esc(o)}" ${(v || []).includes(o) ? 'checked' : ''}><span>${esc(o)}</span></label>`).join('')}</div>`; break;
    case 'check': return `<div class="${cls}" data-fk="${f.k}"><label class="check"><input type="checkbox" data-k="${f.k}" ${v ? 'checked' : ''}> <span>${esc(L)}${isReq(f) ? ' *' : ''}</span></label></div>`;
    case 'rows': {
      if (f.einw) { inner = einwHTML(f, v); break; }
      const unit = f.unit ? f.unit(d) : '';
      const rows = v && v.length ? v : [{}];
      inner = `<div class="scroll"><table class="rows"><thead><tr>${f.c.map(c => `<th>${esc(c.l === 'Menge' && unit ? 'Menge (' + unit + ')' : c.l)}</th>`).join('')}<th></th></tr></thead><tbody>${rows.map((r, i) => `<tr>${f.c.map(c => `<td>${c.t === 'sel' ? `<select data-row="${f.k}" data-i="${i}" data-c="${c.k}" aria-label="${esc(c.l)}"><option value=""></option>${c.o.map(o => `<option ${r[c.k] === o ? 'selected' : ''}>${o}</option>`).join('')}</select>` : `<input type="text" ${c.t === 'num' ? 'inputmode="decimal"' : ''} data-row="${f.k}" data-i="${i}" data-c="${c.k}" value="${esc(r[c.k])}" placeholder="${esc(c.l)}" aria-label="${esc(c.l)}">`}</td>`).join('')}<td><button class="btn sm" data-delrow="${f.k}" data-i="${i}" aria-label="Zeile löschen">×</button></td></tr>`).join('')}</tbody></table></div><button class="btn sm" data-addrow="${f.k}">+ Zeile</button>`;
      break;
    }
    case 'photo': {
      const ps = PHOTOS.filter(p => p.field === f.k);
      inner = `<div class="photos" id="ph_${f.k}">${ps.map(p => `<div class="ph-th"><img alt="" data-pid="${p.id}"><button data-delph="${p.id}" aria-label="Foto löschen">×</button></div>`).join('')}<label class="addph">+ Foto<br>aufnehmen<input type="file" accept="image/*" multiple data-photo="${f.k}"></label></div>`;
      break;
    }
    case 'sig': inner = `<canvas class="sig" data-sig="${f.k}"></canvas><div class="row" style="margin-top:6px"><button class="btn sm" data-sigclr="${f.k}">Löschen</button>${v ? '<span class="small mut">Unterschrift gespeichert</span>' : ''}</div>`; break;
  }
  if (f.dl) inner += `<datalist id="dl_${f.k}">${f.dl.map(o => `<option value="${esc(o)}">`).join('')}</datalist>`;
  return `<div class="${cls}" data-fk="${f.k}"><label for="${id}">${esc(L)}${(f.t === 'num') ? '' : (u && f.t !== 'rows' ? ` (${esc(u)})` : '')}${ib}</label>${inner}${f.hint ? `<p class="note hint">${esc(f.hint)}</p>` : ''}</div>`;
}

const urlCache = new Map();
function photoURL(p) { if (!urlCache.has(p.id)) urlCache.set(p.id, URL.createObjectURL(p.blob)); return urlCache.get(p.id); }
const grow = t => { t.style.height = 'auto'; t.style.height = (t.scrollHeight + 2) + 'px'; };
function hydratePhotos(root) { $$('img[data-pid]', root).forEach(img => { const p = PHOTOS.find(x => x.id === img.dataset.pid); if (p) img.src = photoURL(p); }); $$('.einw textarea', root).forEach(grow); }

/* ---------- Ansicht: Erfassung ---------- */
function renderErfassung() {
  if (!REC) return renderKunden();
  const ord = ORD();
  if (!ord.includes(SEC)) SEC = ord[0];
  const pos = ord.indexOf(SEC);
  const s = SCHEMA[SEC], t = TY();
  const rail = ord.map((i, n) => { const x = SCHEMA[i], c = secCount(i); return `<button class="${i === SEC ? 'on' : ''} ${c.all && c.done === c.all ? 'done' : ''}" data-sec="${i}"><span class="no">${c.all && c.done === c.all ? '✓' : n + 1}</span><span class="t">${esc(x.t)}</span><span class="c">${c.done}/${c.all}</span></button>`; }).join('');
  const tip = t.prim && TYP.TIPS[s.id] ? `<div class="ttip" style="--c1:${TYP.C[t.prim].hex}"><b>${badge(t)} So führen Sie diesen Teil</b>${esc(TYP.TIPS[s.id][t.prim])}${t.sec && TYP.TIPS[s.id][t.sec] !== TYP.TIPS[s.id][t.prim] ? `<span class="small" style="display:block;margin-top:4px">Zweitfarbe ${esc(TYP.C[t.sec].n)}: ${esc(TYP.C[t.sec].fokus)}</span>` : ''}</div>` : '';
  const fields = s.f.filter(visible).map(fieldHTML).join('');
  $('#main').innerHTML = `<div class="wrap"><aside class="rail" aria-label="Stationen">${rail}</aside>
  <section class="card sec-in" id="secCard"><div class="ph">${esc(s.ph)}</div><h2>${pos + 1}. ${esc(s.t)}</h2>
  ${s.guide ? `<div class="guide"><b>Gesprächsleitfaden</b>${esc(s.guide)}</div>` : ''}${tip}
  <form id="frm" autocomplete="off">${fields}</form>
  <div class="navbtns"><button class="btn" data-go="-1" ${pos === 0 ? 'disabled' : ''}>Zurück</button><span class="small mut" id="secMiss"></span><button class="btn pri" data-go="1">${pos === ord.length - 1 ? 'Zur Auswertung' : 'Weiter'}</button></div></section>
  <aside class="side" id="side"></aside></div>`;
  hydratePhotos($('#main'));
  initSigs();
  refreshLive();
  const on = $('.rail button.on'); if (on && innerWidth < 761) on.scrollIntoView({ inline: 'center', block: 'nearest' });
}
function refreshLive() {
  recalc();
  const R = RES;
  const k = $('#live_kosten');
  if (k) k.innerHTML = `<div class="lbl">Ihre Energiekosten heute</div><div class="big">${eur(R.kostenHeute)} pro Jahr</div><div class="lbl">${eur(R.kostenHeute / 12)} im Monat · Strom ${eur(R.stromKosten)} · Heizung ${eur(R.heizKosten)}${R.kraftstoff ? ' · Kraftstoff ' + eur(R.kraftstoff) : ''}</div>
   <div class="grid3"><div><span class="lbl">20 Jahre, Preise konstant</span><b>${eur(R.k20.p0)}</b></div><div><span class="lbl">20 Jahre, +4 % p. a.</span><b>${eur(R.k20.p4)}</b></div><div><span class="lbl">20 Jahre, +6 % p. a.</span><b>${eur(R.k20.p6)}</b></div></div>`;
  const l = $('#live_loesung');
  if (l) {
    const best = R.sz.filter(s => s.id !== 'heute').sort((a, b) => b.ersparnis - a.ersparnis)[0];
    l.innerHTML = `<div class="lbl">Heizlast · PV · Ersparnis</div><div class="big">${R.heizlast ? fmt(R.heizlast, 1) + ' kW' : '–'} · ${R.kwp ? fmt(R.kwp, 2) + ' kWp' : '–'}</div>
    <div class="grid3"><div><span class="lbl">WP-Leistung empfohlen</span><b>${R.wpEmpf ? fmt(R.wpEmpf, 1) + ' kW' : '–'}</b></div><div><span class="lbl">Beste Variante / Jahr</span><b>${best ? eur(best.ersparnis) : '–'}</b></div><div><span class="lbl">Förderung KfW 458</span><b>${R.kfw ? eur(R.kfw.betrag) : '–'}</b></div></div>
    <p class="lbl" style="margin:10px 0 0">${best ? esc(best.name) + (best.amort ? ' · Amortisation nach ' + fmt(best.amort, 1) + ' Jahren' : '') : 'Verbrauch, Dachflächen und Preise eintragen.'}</p>`;
  }
  const sb = $('#sumBox'); if (sb) sb.innerHTML = summaryHTML();
  const lt = $('#live_typ');
  if (lt) {
    const t = TY(), mx = Math.max(1, ...Object.values(t.sc));
    lt.innerHTML = `<div class="lbl">Kundentyp</div><div class="big">${t.prim ? esc(t.label) : 'noch offen'}</div>
    <div class="tbars">${TYP.IDX.map(c => `<div><span>${TYP.C[c].n}</span><i><b style="width:${t.sc[c] / mx * 100}%;background:${TYP.C[c].hex}"></b></i><em>${fmt(t.sc[c], 1)}</em></div>`).join('')}</div>
    ${t.prim ? `<p class="lbl" style="margin:10px 0 0"><b style="color:#fff">${esc(TYP.C[t.prim].kurz)}.</b> Fokus: ${esc(TYP.C[t.prim].fokus)} Vermeiden: ${esc(TYP.C[t.prim].meiden)}</p><p class="lbl" style="margin:6px 0 0">${esc(TYP.WARUM[t.prim])} Formulierungen und Tipps sind jetzt angepasst.${t.sicher ? '' : ' Einschätzung noch unsicher, im Gespräch weiter beobachten.'}</p>` : '<p class="lbl" style="margin:10px 0 0">Antworten ankreuzen, dann passt sich der Bogen an.</p>'}`;
  }
  const side = $('#side');
  if (side) {
    const m = missing().length, tot = ORD().reduce((a, i) => a + secCount(i).all, 0);
    side.innerHTML = `<div class="kpi"><div class="l">Pflichtangaben erledigt</div><div class="v">${tot - m} / ${tot}</div><div class="prog"><i style="width:${tot ? (tot - m) / tot * 100 : 0}%"></i></div></div>
    <div class="kpi"><div class="l">Energiekosten heute</div><div class="v">${eur(R.kostenHeute)}</div><div class="l">pro Jahr</div></div>
    <div class="kpi"><div class="l">Heizlast (Verbrauch / Gradtage)</div><div class="v">${R.heizlast ? fmt(R.heizlast, 1) + ' kW' : '–'}</div><div class="l">${R.hlWm2 ? fmt(R.hlWm2) + ' W/m²' : ''}</div></div>
    <div class="kpi"><div class="l">PV geplant</div><div class="v">${R.kwp ? fmt(R.kwp, 2) + ' kWp' : '–'}</div><div class="l">${R.pvErtrag ? fmt(R.pvErtrag) + ' kWh/Jahr' : ''}${R.dachMax ? ' · Dach max. ' + R.dachMax + ' Module' : ''}</div></div>
    <div class="kpi"><div class="l">Strombedarf mit WP</div><div class="v">${R.bedarfMitWP ? fmt(R.bedarfMitWP) + ' kWh' : '–'}</div></div>`;
  }
  const c = secCount(SEC), sm = $('#secMiss'); if (sm) sm.textContent = c.all ? `${c.done} von ${c.all} Pflichtangaben` : '';
  $$('.rail button').forEach((b, n) => { const x = secCount(+b.dataset.sec); b.querySelector('.c').textContent = `${x.done}/${x.all}`; const dn = x.all && x.done === x.all; b.classList.toggle('done', !!dn); b.querySelector('.no').textContent = dn ? '✓' : n + 1; });
  updateHeader();
}
function summaryHTML() {
  const d = D(), R = RES, li = [];
  const nm = [d.anrede, d.vorname, d.nachname].filter(Boolean).join(' ');
  if (d.projekt) li.push(`Es geht um: <b>${esc(d.projekt)}</b>.`);
  if (d.bed2) li.push(`Ihr entscheidender Grund: „${esc(d.bed2)}“`);
  if (d.motive && d.motive.length) li.push(`Ihr Anlass: <b>${esc(d.motive.join(', '))}</b>.`);
  if (d.heute_stoert) li.push(`Was Sie heute stört: „${esc(d.heute_stoert)}“`);
  if (d.konzept_muss) li.push(`Das neue Konzept muss: „${esc(d.konzept_muss)}“`);
  if (R.kostenHeute) li.push(`Sie zahlen heute rund <b>${eur(R.kostenHeute)}</b> im Jahr für Energie, auf 20 Jahre bei 4 % Steigerung etwa <b>${eur(R.k20.p4)}</b>.`);
  if (d.heiz_baujahr) li.push(`Ihre Heizung (${esc(d.heiz_traeger || '')}) ist von ${esc(d.heiz_baujahr)}, also ${new Date().getFullYear() - N(d.heiz_baujahr)} Jahre alt.`);
  if (d.zielbild) li.push(`Ihr Ziel in einem Jahr: „${esc(d.zielbild)}“`);
  if (d.prio && d.prio.length) li.push(`Am wichtigsten ist Ihnen: <b>${esc(d.prio.join(', '))}</b>.`);
  if (d.zeitrahmen) li.push(`Zeitrahmen: ${esc(d.zeitrahmen)}.`);
  return `<h3>${nm ? esc(nm) + ', so habe ich Sie verstanden' : 'So habe ich Sie verstanden'}</h3><ul>${li.map(x => `<li>${x}</li>`).join('') || '<li class="mut">Wird aus den bisherigen Antworten erstellt.</li>'}</ul><p><b>Habe ich Ihre Situation damit richtig erfasst, oder fehlt noch etwas Wichtiges?</b></p>`;
}
function updateHeader() {
  if (!REC) { $('#hdrName').textContent = 'Datenerfassung'; $('#hdrSub').textContent = 'Vor-Ort-Aufnahme Heizung, PV und Speicher'; return; }
  const d = D(); const nm = [d.vorname, d.nachname].filter(Boolean).join(' ') || 'Neuer Kunde';
  $('#hdrName').innerHTML = esc(nm) + ' ' + badge(TY()); $('#hdrSub').textContent = [d.projekt, d.ort, d.termin_datum && new Date(d.termin_datum + 'T12:00').toLocaleDateString('de-DE')].filter(Boolean).join(' · ');
}

/* Signatur */
function initSigs() {
  $$('canvas[data-sig]').forEach(cv => {
    const k = cv.dataset.sig, r = cv.getBoundingClientRect(), dpr = devicePixelRatio || 1;
    cv.width = r.width * dpr; cv.height = r.height * dpr;
    const ctx = cv.getContext('2d'); ctx.scale(dpr, dpr); ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.strokeStyle = '#0b2236';
    if (D()[k]) { const im = new Image(); im.onload = () => ctx.drawImage(im, 0, 0, r.width, r.height); im.src = D()[k]; }
    let dn = false, last = null;
    const pt = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    cv.onpointerdown = e => { dn = true; last = pt(e); cv.setPointerCapture(e.pointerId); };
    cv.onpointermove = e => { if (!dn) return; const p = pt(e); ctx.beginPath(); ctx.moveTo(...last); ctx.lineTo(...p); ctx.stroke(); last = p; };
    cv.onpointerup = () => { if (!dn) return; dn = false; D()[k] = cv.toDataURL('image/png'); scheduleSave(); refreshLive(); };
  });
}

/* Foto verkleinern */
function shrink(file, max = 1600, q = 0.72) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => { const s = Math.min(1, max / Math.max(im.width, im.height)); const c = document.createElement('canvas'); c.width = Math.round(im.width * s); c.height = Math.round(im.height * s); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url); c.toBlob(b => b ? res({ blob: b, w: c.width, h: c.height }) : rej(new Error('Bild')), 'image/jpeg', q); };
    im.onerror = () => { URL.revokeObjectURL(url); rej(new Error('Format nicht lesbar')); };
    im.src = url;
  });
}

/* ---------- Ereignisse ---------- */
document.addEventListener('input', e => {
  const t = e.target;
  if (t.tagName === 'TEXTAREA' && t.closest('.einw')) grow(t);
  if (t.dataset.einwedit) { const x = EIG()[+t.dataset.einwedit]; if (x) { x[t.dataset.c] = t.value; saveSet(); } return; }
  if (!REC) return;
  if (t.dataset.k && t.type !== 'radio' && t.type !== 'checkbox') { D()[t.dataset.k] = t.value; afterChange(t.dataset.k); }
  else if (t.dataset.row) { const a = D()[t.dataset.row] = D()[t.dataset.row] || []; a[+t.dataset.i] = a[+t.dataset.i] || {}; a[+t.dataset.i][t.dataset.c] = t.value; afterChange(t.dataset.row); }
  else if (t.dataset.set) { SET[t.dataset.set] = t.type === 'number' || t.inputMode === 'decimal' ? N(t.value) : t.value; saveSet(); }
});
document.addEventListener('change', async e => {
  const t = e.target;
  if (t.dataset.set) { SET[t.dataset.set] = t.inputMode === 'decimal' ? N(t.value) : t.value; saveSet(); return; }
  if (!REC) return;
  if (t.type === 'radio' && t.dataset.k) { D()[t.dataset.k] = t.value; afterChange(t.dataset.k, true); }
  else if (t.type === 'checkbox' && t.dataset.k) { D()[t.dataset.k] = t.checked; afterChange(t.dataset.k, true); }
  else if (t.dataset.multi) { const k = t.dataset.multi; D()[k] = $$(`input[data-multi="${k}"]:checked`).map(x => x.value); afterChange(k, true); }
  else if (t.dataset.einw) einwPick(t.dataset.einw, +t.dataset.i, t.value);
  else if (t.tagName === 'SELECT' && t.dataset.row && FIELDS[t.dataset.row].einw) { const a = D()[t.dataset.row] = D()[t.dataset.row] || []; (a[+t.dataset.i] = a[+t.dataset.i] || {})[t.dataset.c] = t.value; afterChange(t.dataset.row); const el = t.closest('.einw'); if (el) { el.classList.toggle('offen', t.value === 'offen'); el.classList.toggle('ok', t.value === 'geklärt'); } }
  else if (t.tagName === 'SELECT' && (t.dataset.k || t.dataset.row)) afterChange(t.dataset.k || t.dataset.row, true);
  else if (t.dataset.photo) {
    const k = t.dataset.photo, files = [...t.files]; t.value = '';
    setSaved('Fotos werden gespeichert …');
    for (const f of files) {
      try { const s = await shrink(f); const p = { id: uid(), rec: REC.id, field: k, blob: s.blob, w: s.w, h: s.h, ts: new Date().toISOString(), name: f.name }; await DB.putPhoto(p); PHOTOS.push(p); }
      catch (err) { toast('Foto konnte nicht gelesen werden: ' + err.message); }
    }
    scheduleSave(); rerenderField(k); refreshLive();
  }
});
const SEC_KEYS = () => SCHEMA[SEC].f.map(x => x.k);
function afterChange(k, structural) {
  scheduleSave();
  const f = FIELDS[k];
  refreshLive();
  // Sichtbarkeit neu bewerten: gerenderte Felder mit den jetzt sichtbaren vergleichen
  const before = $$('#main [data-fk]').map(e => e.dataset.fk).filter(x => FIELDS[x] && SEC_KEYS().includes(x)).join();
  const after = SCHEMA[SEC].f.filter(x => visible(x) && x.k && !['live', 'sum'].includes(x.t)).map(x => x.k).join();
  const typK = /^typ_|^projekt$/.test(k);
  if (/^zs_(bauart|frei_oben|apz|sls)$/.test(k)) { const v = zsVorschlag(D()); if (v && D().zs_tab !== v) { D().zs_tab = v; rerenderField('zs_tab'); } }
  SCHEMA[SEC].f.filter(x => x.lf && x.k !== k && visible(x)).forEach(x => rerenderField(x.k));
  if (before !== after || typK || (structural && f && f.t === 'sel' && k === 'heiz_traeger')) { const y = scrollY; renderErfassung(); scrollTo(0, y); }
  const el = document.querySelector(`[data-fk="${k}"]`); if (el && f && isReq(f)) el.classList.toggle('miss', !isFilled(f, D()));
}
function rerenderField(k) { const el = document.querySelector(`[data-fk="${k}"]`); if (!el) return; const w = document.createElement('div'); w.innerHTML = fieldHTML(FIELDS[k]); const n = w.firstElementChild; el.replaceWith(n); hydratePhotos(n); }

document.addEventListener('click', async e => {
  const b = e.target.closest('button,[data-open],[data-act]'); if (!b) return;
  const ds = b.dataset;
  if (ds.sec !== undefined) { SEC = +ds.sec; renderErfassung(); scrollTo(0, 0); return; }
  if (ds.go) { e.preventDefault(); const ord = ORD(), np = ord.indexOf(SEC) + +ds.go; if (np >= ord.length) { location.hash = 'auswertung'; return; } if (np >= 0) { SEC = ord[np]; renderErfassung(); scrollTo(0, 0); } return; }
  if (ds.addrow) { e.preventDefault(); (D()[ds.addrow] = D()[ds.addrow] || []).push({}); rerenderField(ds.addrow); scheduleSave(); return; }
  if (ds.delrow) { e.preventDefault(); const a = D()[ds.delrow] || []; a.splice(+ds.i, 1); if (!a.length) a.push({}); rerenderField(ds.delrow); afterChange(ds.delrow); return; }
  if (ds.info) { e.preventDefault(); e.stopPropagation(); showInfo(ds.info); return; }
  if (ds.einwsave) { e.preventDefault(); const r = (D()[ds.einwsave] || [])[+ds.i]; if (!r || !String(r.e || '').trim()) { toast('Bitte zuerst den Einwand als Stichwort eintragen.'); return; } EIG().push({ e: r.e.trim(), a: String(r.a || '').split('\n').filter(l => !/^→/.test(l)).join('\n').trim() }); saveSet(); rerenderField(ds.einwsave); toast('In die Einwand-Sammlung übernommen'); return; }
  if (ds.einwdel !== undefined) { e.preventDefault(); if (!await ask('Einwand aus der Sammlung löschen?', EIG()[+ds.einwdel].e, 'Löschen')) return; EIG().splice(+ds.einwdel, 1); saveSet(); renderSettings(); return; }
  if (ds.einwadd !== undefined) { e.preventDefault(); const r = SONST[+ds.einwadd]; if (r) { EIG().push({ e: r.e, a: r.a }); saveSet(); renderSettings(); toast('Übernommen'); } return; }
  if (ds.delph) { e.preventDefault(); const p = PHOTOS.find(x => x.id === ds.delph); if (!p) return; if (!await ask('Foto löschen?', 'Das Foto wird von diesem Gerät entfernt.', 'Löschen')) return; await DB.delPhoto(p.id); PHOTOS = PHOTOS.filter(x => x !== p); rerenderField(p.field); refreshLive(); scheduleSave(); return; }
  if (ds.sigclr) { e.preventDefault(); delete D()[ds.sigclr]; rerenderField(ds.sigclr); initSigs(); scheduleSave(); refreshLive(); return; }
  if (ds.open) { await openRec(ds.open); location.hash = 'erfassung'; return; }
  if (ds.act) return act(ds.act, b);
});

async function act(a, b) {
  if (a === 'neu') { REC = newRecord(); PHOTOS = []; SEC = 0; await DB.put(REC); LS.set('esm-last', REC.id); location.hash = 'erfassung'; route(); }
  if (a === 'del') { if (!await ask('Kunde löschen?', 'Alle Daten und Fotos dieses Kunden werden vom Gerät gelöscht. Vorher als JSON sichern, falls nötig.', 'Endgültig löschen')) return; await DB.del(REC.id); REC = null; PHOTOS = []; location.hash = 'kunden'; route(); }
  if (a === 'dup') { const c = JSON.parse(JSON.stringify(REC)); c.id = uid(); c.created = c.updated = new Date().toISOString(); c.data.vorname = (c.data.vorname || '') + ' (Kopie)'; await DB.put(c); await openRec(c.id); toast('Kopie ohne Fotos angelegt'); route(); }
  if (a === 'pdf') return exportPDF(false);
  if (a === 'blanko') return exportPDF(true);
  if (a === 'csv') return exportCSV(false);
  if (a === 'csvall') return exportCSV(true);
  if (a === 'json') return exportJSON(b.dataset.ph === '1');
  if (a === 'import') return $('#impFile').click();
  if (a === 'einwexp') return saveFile(`ESM_Einwand-Sammlung_${todayISO()}.json`, JSON.stringify({ format: 'holst-esm-einwaende', einwaende: EIG() }, null, 1), 'application/json');
  if (a === 'einwimp') return $('#einwFile').click();
  if (a === 'wetter') return wetter();
  if (a === 'copyjson') { try { await navigator.clipboard.writeText(JSON.stringify(jsonOf(false), null, 1)); toast('JSON in die Zwischenablage kopiert'); } catch (e) { toast('Kopieren nicht erlaubt'); } }
  if (a === 'resetset') { SET = Object.assign({}, CALC.DEF, { berater: SET.berater, omKey: SET.omKey, einw: SET.einw }); saveSet(); renderSettings(); toast('Standardwerte wiederhergestellt'); }
}

function showInfo(id) {
  const x = INFO[id]; if (!x) return; const d = $('#dlg');
  d.classList.add('wide'); d.innerHTML = `<div class="row" style="justify-content:space-between;align-items:center"><h3 style="margin:0">${esc(x.t)}</h3><button class="btn sm" value="x" aria-label="Schließen">Schließen</button></div><div class="infobody">${x.h}</div>`;
  d.querySelector('button').onclick = () => d.close(); d.onclose = () => d.classList.remove('wide');
  try { d.showModal(); } catch (e) { }
}
/* Hilfen (Leitfaden, Tipps, Kundentyp) diskret über das Logo ein- und ausblenden */
const setHelp = on => { document.body.classList.toggle('nohelp', !on); const l = $('#logoBtn'); if (l) l.setAttribute('aria-pressed', on ? 'true' : 'false'); LS.set('esm-help', on); };
function ask(title, text, okLabel) {
  return new Promise(res => {
    const d = $('#dlg');
    d.innerHTML = `<h3>${esc(title)}</h3><p>${esc(text)}</p><div class="row" style="justify-content:flex-end"><button class="btn" value="no">Abbrechen</button><button class="btn pri" value="ok">${esc(okLabel)}</button></div>`;
    d.querySelectorAll('button').forEach(x => x.onclick = () => { d.close(); res(x.value === 'ok'); });
    try { d.showModal(); } catch (e) { res(true); }
  });
}

async function openRec(id) {
  REC = await DB.get(id); if (!REC) return;
  PHOTOS = await DB.photos(id); SEC = 0; LS.set('esm-last', id);
}

/* ---------- Ansicht: Kunden ---------- */
async function renderKunden() {
  const all = (await DB.all()).sort((a, b) => b.updated.localeCompare(a.updated));
  $('#main').innerHTML = `<div class="row" style="justify-content:space-between;margin-bottom:14px"><h1>Kunden</h1><div class="row"><button class="btn" data-act="blanko">Blanko-Bogen (PDF)</button><button class="btn" data-act="import">JSON importieren</button><button class="btn pri" data-act="neu">+ Neuer Kunde</button></div></div>
  ${!DB.ok ? '<div class="warnbox">Dieser Browser erlaubt hier keinen dauerhaften Speicher. Daten bleiben nur bis zum Schließen erhalten. Für den Einsatz beim Kunden die installierte App nutzen.</div>' : ''}
  ${IN_CLAUDE ? '<div class="warnbox">Vorschau in Claude: Offline-Betrieb und Wetterabgleich funktionieren nur in der installierten App (Adresse im Browser öffnen, dann „Zum Home-Bildschirm“).</div>' : ''}
  <input type="search" id="q" placeholder="Suchen nach Name, Ort, PLZ" style="margin-bottom:12px">
  <div class="list" id="lst">${all.length ? '' : '<div class="card"><h3>Noch keine Kunden erfasst</h3><p class="mut">Tippen Sie auf „Neuer Kunde“. Alles wird auf diesem Gerät gespeichert, auch ohne Netz.</p></div>'}</div>
  <input type="file" id="impFile" accept="application/json,.json" hidden>`;
  const draw = q => { $('#lst').innerHTML = all.filter(r => !q || JSON.stringify([r.data.vorname, r.data.nachname, r.data.ort, r.data.plz]).toLowerCase().includes(q)).map(r => { const d = r.data; const tt = TYP.calc(d); return `<div class="item" data-open="${esc(r.id)}" role="button" tabindex="0"><div><b>${esc([d.vorname, d.nachname].filter(Boolean).join(' ') || 'Ohne Namen')}</b> ${badge(tt)} <span class="small mut">${esc(d.projekt || '')}</span><div class="small mut">${esc([d.plz, d.ort].filter(Boolean).join(' '))} · Termin ${esc(d.termin_datum ? new Date(d.termin_datum + 'T12:00').toLocaleDateString('de-DE') : '–')} · geändert ${new Date(r.updated).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' })}</div></div><span class="btn sm">Öffnen</span></div>`; }).join('') || (all.length ? '<p class="mut">Kein Treffer.</p>' : $('#lst').innerHTML); };
  if (all.length) draw('');
  $('#q').oninput = e => draw(e.target.value.toLowerCase());
  $('#impFile').onchange = importJSON;
}

/* ---------- Ansicht: Auswertung ---------- */
function renderAuswertung() {
  if (!REC) return renderKunden();
  recalc(); const R = RES, d = D();
  const sz = R.sz;
  const szRows = sz.map(s => `<tr><td>${esc(s.name)}</td><td class="n">${eur(s.strom)}</td><td class="n">${eur(s.heiz)}</td><td class="n">${eur(s.kraft + s.wart)}</td><td class="n">${s.einsp ? '−' + eur(s.einsp) : '–'}</td><td class="n"><b>${eur(s.summe)}</b></td><td class="n">${s.id === 'heute' ? '–' : eur(s.ersparnis)}</td><td class="n">${s.inv ? eur(s.inv) : '–'}</td><td class="n">${s.amort ? fmt(s.amort, 1) + ' J.' : s.id === 'heute' ? '–' : '> 20 J.'}</td><td class="n">${s.id === 'heute' ? '–' : eur(s.ersparnis20)}</td></tr>`).join('');
  const sims = sz.filter(s => s.sim).map(s => `<tr><td>${esc(s.name)}</td><td class="n">${fmt(s.sim.pv)}</td><td class="n">${fmt(s.load)}</td><td class="n">${fmt(s.sim.eigen)}</td><td class="n">${fmt(s.exp)}</td><td class="n">${fmt(s.imp)}</td><td class="n">${fmt(s.sim.autarkie * 100)} %</td><td class="n">${fmt(s.sim.eigenquote * 100)} %</td><td class="n">${fmt(s.sim.zyklen)}</td></tr>`).join('');
  const kf = R.kfw;
  const w = REC.wetter;
  $('#main').innerHTML = `<h1>Auswertung ${esc([d.vorname, d.nachname].filter(Boolean).join(' '))}</h1>
  <p class="mut">Alle Beträge brutto, Jahr 1. Grundlagen und Annahmen stehen unter „Einstellungen“.</p>
  ${(() => { const t = TY(); if (!t.prim) return ''; const c = TYP.C[t.prim]; return `<div class="ttip" style="--c1:${c.hex}"><b>${badge(t)} So präsentieren Sie die Lösung</b>${esc(c.strategie)} ${t.prim === 'rot' ? 'Zuerst: Ersparnis pro Jahr, Amortisation und Autarkie der besten zwei Varianten.' : t.prim === 'blau' ? 'Alle Tabellen und Annahmen zeigen, Wetterabgleich als Beleg nutzen.' : t.prim === 'gruen' ? 'Zuerst: planbare Monatskosten, Förderung und Sicherheit, dann die Zahlen.' : 'Zuerst: Autarkie, E-Auto vom Dach und das Zukunftsbild, Zahlen kurz.'}<span class="small" style="display:block;margin-top:6px">Abschlussfragen: ${esc(c.abschluss.join('  '))}</span></div>`; })()}
  <div class="kpis" style="margin:14px 0">
   <div class="kpi"><div class="l">Energiekosten heute</div><div class="v">${eur(R.kostenHeute)}</div><div class="l">20 J. bei +4 %: ${eur(R.k20.p4)}</div></div>
   <div class="kpi"><div class="l">Heizlast</div><div class="v">${R.heizlast ? fmt(R.heizlast, 1) + ' kW' : '–'}</div><div class="l">WP empfohlen ${R.wpEmpf ? fmt(R.wpEmpf, 1) + ' kW' : '–'}</div></div>
   <div class="kpi"><div class="l">PV geplant</div><div class="v">${R.kwp ? fmt(R.kwp, 2) + ' kWp' : '–'}</div><div class="l">${fmt(R.pvErtrag)} kWh/Jahr · ${fmt(R.spezErtrag)} kWh/kWp</div></div>
   <div class="kpi"><div class="l">KfW-458-Zuschuss</div><div class="v">${kf ? eur(kf.betrag) : '–'}</div><div class="l">${kf ? `Satz ${kf.satzSelf} % (30 + ${kf.klima} + ${kf.eink})` : 'Preis WP eintragen'}</div></div>
  </div>
  <section class="card"><h2>Wirtschaftlichkeit im Vergleich</h2>${R.opp.on ? `<p class="small">Mit Opportunitätskosten: Im Ist-Szenario fällt in Jahr ${R.opp.jahr} die Erneuerung der Heizung für ${eur(R.opp.preis)} an.</p>` : '<p class="small mut">Opportunitätskosten (neue Gasheizung) sind ausgeschaltet. Einschalten unter „Lösung & Planung“.</p>'}
   <div class="scroll"><table class="t"><thead><tr><th>Variante</th><th class="n">Strom</th><th class="n">Heizung</th><th class="n">Kraftstoff + Wartung</th><th class="n">Einspeisung</th><th class="n">Summe / Jahr</th><th class="n">Ersparnis / Jahr</th><th class="n">Invest netto</th><th class="n">Amortisation</th><th class="n">Vorteil 20 J.</th></tr></thead><tbody>${szRows}</tbody></table></div>
   <div class="fig" id="figCum" style="margin-top:14px"><svg id="svgCum"></svg></div><div class="legend" id="legCum"></div>
   <p class="note">Kurven: kumulierte Kosten inklusive Investition. Steigerung Strom ${SET.stg_strom} %, fossil ${SET.stg_fossil} %, Kraftstoff ${SET.stg_kraftstoff} % pro Jahr, PV-Degradation ${SET.degr} % pro Jahr.</p>
   ${R.rate ? `<div class="okbox">Finanzierung: Monatsrate ${eur(R.rate)} über ${fmt(R.rateJahre)} Jahre. Ersparnis der besten Variante im Monat: ${eur(Math.max(...sz.filter(s => s.id !== 'heute').map(s => s.ersparnis)) / 12)}.</div>` : ''}
  </section>
  <div class="grid2" style="margin-top:16px">
   <section class="card"><h2>Heizlast</h2><table class="t"><tbody>
    <tr><td>Heizenergie Ø${R.bereinigt ? ' (witterungsbereinigt)' : ''}</td><td class="n">${fmt(R.heizMenge)} ${esc(CALC.heizEinheit(d.heiz_traeger))}</td></tr>
    <tr><td>Nutzwärme (× Nutzungsgrad ${fmt(R.eta * 100)} %)</td><td class="n">${fmt(R.qNutz)} kWh</td></tr>
    <tr><td>davon Warmwasser</td><td class="n">${fmt(R.qWW)} kWh</td></tr>
    <tr><td>Verbrauch / Heizgradtage (HGT ${fmt(R.hgt)} Kd, θe ${fmt(R.thetaE)} °C)</td><td class="n"><b>${fmt(R.hlGT, 1)} kW</b></td></tr>
    <tr><td>Vollbenutzungsstunden (${fmt(SET.vbh)} h)</td><td class="n">${fmt(R.hlVBH, 1)} kW</td></tr>
    <tr><td>Gebäudetyp-Tabelle (${fmt(R.spezFl)} W/m², eher hoch)</td><td class="n">${fmt(R.hlFl, 1)} kW</td></tr>
    <tr><td>WP-Leistung inkl. Sperrzeit und Warmwasser</td><td class="n"><b>${fmt(R.wpEmpf, 1)} kW</b></td></tr>
    <tr><td>Jahresarbeitszahl angesetzt</td><td class="n">${fmt(R.jaz, 1)}</td></tr>
    <tr><td>WP-Strombedarf</td><td class="n">${fmt(R.wpStrom)} kWh</td></tr></tbody></table>
    ${R.hlPlaus ? `<p class="small">${esc(R.hlPlaus)}</p>` : ''}</section>
   <section class="card"><h2>PV-Dimensionierung</h2><table class="t"><tbody>
    <tr><td>Strombedarf ohne / mit WP</td><td class="n">${fmt(R.bedarfOhneWP)} / ${fmt(R.bedarfMitWP)} kWh</td></tr>
    <tr><td>Bilanziell nötige Leistung ohne / mit WP</td><td class="n">${fmt(R.kwpBedarfOhne, 1)} / ${fmt(R.kwpBedarfMit, 1)} kWp</td></tr>
    <tr><td>Module ohne / mit WP (${fmt(N(d.pv_modul_wp) || 450)} Wp)</td><td class="n">${R.modBedarfOhne} / ${R.modBedarfMit}</td></tr>
    <tr><td>Maximal auf den erfassten Dachflächen</td><td class="n">${R.dachMax || '–'} Module</td></tr>
    <tr><td>Geplant</td><td class="n"><b>${fmt(R.kwp, 2)} kWp · ${fmt(R.pvErtrag)} kWh</b></td></tr>
    <tr><td>Spez. Ertrag (${esc(R.ertragQuelle)})</td><td class="n">${fmt(R.spezErtrag)} kWh/kWp</td></tr>
    <tr><td>Speicher Faustformel ohne / mit WP</td><td class="n">${fmt(R.akkuFaustOhne, 1)} / ${fmt(R.akkuFaustMit, 1)} kWh</td></tr>
    <tr><td>Einspeisevergütung</td><td class="n">${fmt(R.einspSatz, 2)} ct/kWh</td></tr></tbody></table></section>
  </div>
  ${sims ? `<section class="card" style="margin-top:16px"><h2>Energiebilanz (Stundensimulation, kWh/Jahr)</h2><div class="scroll"><table class="t"><thead><tr><th>Variante</th><th class="n">PV</th><th class="n">Verbrauch</th><th class="n">Eigenverbrauch</th><th class="n">Einspeisung</th><th class="n">Netzbezug</th><th class="n">Autarkie</th><th class="n">Eigenquote</th><th class="n">Vollzyklen</th></tr></thead><tbody>${sims}</tbody></table></div>
   <div class="fig" style="min-height:240px;margin-top:10px"><svg id="svgMon"></svg></div><div class="legend"><span><i style="background:#f2c230"></i>PV-Erzeugung</span><span><i style="background:#0b63a9"></i>Verbrauch</span><span><i style="background:#b3261e"></i>Netzbezug</span></div></section>` : ''}
  ${kf ? `<section class="card" style="margin-top:16px"><h2>Förderung KfW 458</h2><table class="t"><tbody>
   <tr><td>Förderfähige Kosten max. (${fmt(N(d.we) || 1)} WE)</td><td class="n">${eur(kf.kmax)}</td></tr><tr><td>Angesetzt</td><td class="n">${eur(kf.ff)}</td></tr>
   <tr><td>Grundförderung</td><td class="n">30 %</td></tr><tr><td>Klimageschwindigkeitsbonus ${kf.qual ? '' : '(Bedingung nicht erfüllt)'}</td><td class="n">${kf.klima} %</td></tr>
   <tr><td>Einkommensbonus</td><td class="n">${kf.eink} %</td></tr><tr><td>Satz selbstgenutzte WE (Deckel ${kf.cap} %)</td><td class="n">${kf.satzSelf} %</td></tr>
   <tr><td><b>Zuschuss</b></td><td class="n"><b>${eur(kf.betrag)}</b></td></tr></tbody></table>
   <p class="note">Stand KfW 458 seit 21.07.2026: Klimabonus 16 %, ab 01.02.2027 12 %, ab 01.08.2027 8 %. Ohne Gewähr, maßgeblich ist das KfW-Merkblatt.</p></section>` : ''}
  <section class="card" style="margin-top:16px"><h2>Plausibilität mit Wetterdaten</h2>
   <p class="small mut">Online werden für den Standort die Tagesmitteltemperaturen (Gradtagzahl 20/15) und die Einstrahlung auf die erfassten Dachflächen geladen. Quelle: Open-Meteo, historische Wetterdaten (u. a. DWD-Daten, ERA5).</p>
   <div class="row"><button class="btn pri" data-act="wetter">${w ? 'Wetterdaten neu laden' : 'Wetterdaten laden'}</button><span class="small mut" id="wStat">${w ? 'Geladen für ' + esc(w.name) + ' am ' + new Date(w.fetched).toLocaleDateString('de-DE') : ''}</span></div>
   <div id="wOut">${wetterHTML()}</div></section>`;
  drawCum(); drawMon();
}
function wetterHTML() {
  const w = REC.wetter, R = RES; if (!w) return '';
  const pl = (R.plaus || []).map(p => `<tr><td>${p.jahr}</td><td class="n">${fmt(p.v)}</td><td class="n">${p.gtz ? fmt(p.gtz) : '–'}</td><td class="n">${p.proGtz ? fmt(p.proGtz, 2) : '–'}</td><td class="n">${p.ber ? fmt(p.ber) : '–'}</td><td class="n">${p.abw !== undefined ? (p.abw > 0 ? '+' : '') + fmt(p.abw * 100) + ' %' : '–'}</td></tr>`).join('');
  const gti = Object.entries(w.gti || {}).map(([k, v]) => { const [o, ng] = k.split('|'); return `<tr><td>${esc(o)}, ${esc(ng)}°</td><td class="n">${fmt(v)} kWh/m²</td><td class="n">${fmt(v * SET.pr)} kWh/kWp</td><td class="small">${esc((w.gtiJahre || []).join(', '))}</td></tr>`; }).join('');
  const st = (R.stromJahre || []).map(x => `<tr><td>${x.jahr}</td><td class="n">${fmt(x.v)} kWh</td><td class="n">${x.abw !== undefined ? (x.abw > 0 ? '+' : '') + fmt(x.abw * 100) + ' %' : ''}</td></tr>`).join('');
  return `<p>Langjährig am Standort (${w.gtzVon}–${w.gtzBis}): Gradtagzahl 20/15 <b>${fmt(w.gtzMean)} Kd</b>, Heizgradtage 15/15 <b>${fmt(w.hgtMean)} Kd</b>. Kältestes 2-Tages-Mittel: ${fmt(w.tmin2, 1)} °C.</p>
  ${pl ? `<div class="scroll"><table class="t"><thead><tr><th>Jahr</th><th class="n">Verbrauch</th><th class="n">GTZ</th><th class="n">kWh je Kd</th><th class="n">bereinigt</th><th class="n">Abw. vom Mittel</th></tr></thead><tbody>${pl}</tbody></table></div>` : ''}
  ${R.erwartetFl ? `<p class="small">Erwarteter Verbrauch nach Gebäudetyp und Standortklima: ${fmt(R.erwartetFl)} ${esc(CALC.heizEinheit(D().heiz_traeger))} pro Jahr, angegeben Ø ${fmt(R.heizMenge)}.</p>` : ''}
  ${gti ? `<h3 style="margin-top:12px">Einstrahlung Dachflächen</h3><div class="scroll"><table class="t"><thead><tr><th>Fläche</th><th class="n">Einstrahlung</th><th class="n">Ertrag (PR ${SET.pr})</th><th>Jahre</th></tr></thead><tbody>${gti}</tbody></table></div>` : ''}
  ${st ? `<h3 style="margin-top:12px">Stromverbrauch im Jahresvergleich</h3><table class="t"><tbody>${st}</tbody></table>` : ''}`;
}
function drawCum() {
  const s = $('#svgCum'); if (!s) return;
  const cols = { heute: '#b3261e', pv: '#f2c230', wp: '#7a8a99', pvwp: '#0b63a9', pvwpdyn: '#1f7a4d' };
  const draw = () => {
    if (!s.isConnected || s.clientWidth < 60) return;
    const W = s.clientWidth, H = s.clientHeight, P = { l: 62, r: 12, t: 12, b: 28 };
    const sz = RES.sz; const max = Math.max(1, ...sz.flatMap(x => x.verlauf.map(v => v.kosten)));
    const X = y => P.l + (W - P.l - P.r) * y / 20, Y = v => H - P.b - (H - P.t - P.b) * v / max;
    let g = '';
    for (let i = 0; i <= 4; i++) { const v = max * i / 4; g += `<line x1="${P.l}" x2="${W - P.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="currentColor" opacity=".12"/><text x="${P.l - 6}" y="${Y(v) + 4}" text-anchor="end" font-size="11" fill="currentColor" opacity=".7">${fmt(v / 1000)} T€</text>`; }
    for (let y = 0; y <= 20; y += W < 520 ? 10 : 5) g += `<text x="${X(y)}" y="${H - 8}" text-anchor="middle" font-size="11" fill="currentColor" opacity=".7">${y} J.</text>`;
    sz.forEach(x => { const pts = [[0, x.inv], ...x.verlauf.map(v => [v.y, v.kosten])].map(([a, b]) => `${X(a)},${Y(b)}`).join(' '); g += `<polyline points="${pts}" fill="none" stroke="${cols[x.id]}" stroke-width="${x.id === 'heute' ? 3 : 2.5}"/>`; });
    s.innerHTML = g;
    const lg = $('#legCum'); if (lg) lg.innerHTML = sz.map(x => `<span><i style="background:${cols[x.id]}"></i>${esc(x.name)}</span>`).join('');
  };
  draw(); new ResizeObserver(draw).observe(s);
}
function drawMon() {
  const s = $('#svgMon'); if (!s) return;
  const sc = RES.sz.filter(x => x.sim).slice(-1)[0]; if (!sc) return;
  const draw = () => {
    if (!s.isConnected || s.clientWidth < 60) return;
    const W = s.clientWidth, H = s.clientHeight, P = { l: 48, r: 8, t: 10, b: 22 }, m = sc.sim.mon;
    const max = Math.max(1, ...m.map(x => Math.max(x.pv, x.load)));
    const bw = (W - P.l - P.r) / 12, Y = v => H - P.b - (H - P.t - P.b) * v / max;
    let g = '';
    for (let i = 0; i <= 3; i++) { const v = max * i / 3; g += `<text x="${P.l - 6}" y="${Y(v) + 4}" text-anchor="end" font-size="11" fill="currentColor" opacity=".7">${fmt(v)}</text><line x1="${P.l}" x2="${W - P.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="currentColor" opacity=".1"/>`; }
    m.forEach((x, i) => { const x0 = P.l + i * bw; g += `<rect x="${x0 + bw * .1}" width="${bw * .27}" y="${Y(x.pv)}" height="${H - P.b - Y(x.pv)}" fill="#f2c230"/><rect x="${x0 + bw * .38}" width="${bw * .27}" y="${Y(x.load)}" height="${H - P.b - Y(x.load)}" fill="#0b63a9"/><rect x="${x0 + bw * .66}" width="${bw * .24}" y="${Y(x.imp)}" height="${H - P.b - Y(x.imp)}" fill="#b3261e"/><text x="${x0 + bw / 2}" y="${H - 6}" text-anchor="middle" font-size="11" fill="currentColor" opacity=".7">${'JFMAMJJASOND'[i]}</text>`; });
    s.innerHTML = g;
  };
  draw(); new ResizeObserver(draw).observe(s);
}

/* ---------- Wetter (Open-Meteo) ---------- */
async function getJSON(u) { const r = await fetch(u); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }
async function wetter() {
  const d = D(), st = $('#wStat');
  if (!navigator.onLine) { st.textContent = 'Kein Internet. Später erneut versuchen, die Daten werden dann gespeichert.'; return; }
  const plz = d.objekt_abweichend === 'Ja' ? d.obj_plz : d.plz, ort = d.objekt_abweichend === 'Ja' ? d.obj_ort : d.ort;
  if (!ort) { st.textContent = 'Bitte zuerst Ort (und PLZ) erfassen.'; return; }
  const key = SET.omKey ? '&apikey=' + encodeURIComponent(SET.omKey) : '';
  const host = s => SET.omKey ? `https://customer-${s}.open-meteo.com` : `https://${s}.open-meteo.com`;
  try {
    st.textContent = 'Standort wird gesucht …';
    const g = await getJSON(`${host('geocoding-api')}/v1/search?name=${encodeURIComponent(ort)}&count=10&language=de&countryCode=DE${key}`);
    const res = (g.results || []); if (!res.length) throw new Error('Ort nicht gefunden');
    const loc = res.find(x => (x.postcodes || []).includes(String(plz))) || res[0];
    const lastY = new Date().getFullYear() - 1, von = lastY - 19;
    const yrs = (d.heiz_jahre || []).map(r => N(r.jahr)).filter(y => y >= 1990 && y <= lastY);
    const start = Math.min(von, ...yrs);
    st.textContent = 'Temperaturen ' + start + '–' + lastY + ' werden geladen …';
    const t = await getJSON(`${host('archive-api')}/v1/archive?latitude=${loc.latitude}&longitude=${loc.longitude}&start_date=${start}-01-01&end_date=${lastY}-12-31&daily=temperature_2m_mean&timezone=Europe%2FBerlin${key}`);
    const gtz = {}, hgt = {}, T = t.daily.temperature_2m_mean, dt = t.daily.time;
    let tmin2 = 99;
    dt.forEach((s, i) => { const y = +s.slice(0, 4), v = T[i]; if (v == null) return; if (v < 15) { gtz[y] = (gtz[y] || 0) + (20 - v); hgt[y] = (hgt[y] || 0) + (15 - v); } if (i && T[i - 1] != null) tmin2 = Math.min(tmin2, (v + T[i - 1]) / 2); });
    const mean = [], meanH = []; for (let y = von; y <= lastY; y++) if (gtz[y]) { mean.push(gtz[y]); meanH.push(hgt[y]); }
    const W = { name: `${loc.name}${loc.admin1 ? ', ' + loc.admin1 : ''}`, lat: loc.latitude, lon: loc.longitude, gtz, hgt, hgtMean: meanH.reduce((a, b) => a + b, 0) / meanH.length, gtzMean: mean.reduce((a, b) => a + b, 0) / mean.length, gtzVon: von, gtzBis: lastY, tmin2, fetched: new Date().toISOString(), gti: {}, gtiJahre: [] };
    const fl = (d.dachflaechen || []).filter(r => r && r.ori);
    const combos = [...new Set(fl.map(r => r.ori + '|' + (N(r.neig) || 35)))];
    if (combos.length) {
      const gy = [lastY - 2, lastY - 1, lastY]; W.gtiJahre = gy;
      for (const c of combos) {
        const [o, ng] = c.split('|');
        st.textContent = `Einstrahlung ${o} ${ng}° wird geladen …`;
        const r = await getJSON(`${host('archive-api')}/v1/archive?latitude=${loc.latitude}&longitude=${loc.longitude}&start_date=${gy[0]}-01-01&end_date=${lastY}-12-31&hourly=global_tilted_irradiance&tilt=${ng}&azimuth=${CALC.ORI_AZ[o]}&timezone=Europe%2FBerlin${key}`);
        const sum = r.hourly.global_tilted_irradiance.reduce((a, b) => a + (b || 0), 0) / 1000;
        W.gti[c] = sum / gy.length;
      }
    }
    REC.wetter = W; scheduleSave(); renderAuswertung(); toast('Wetterdaten geladen und gespeichert');
  } catch (e) {
    st.textContent = 'Wetterdaten nicht erreichbar (' + e.message + ').' + (IN_CLAUDE ? ' In der Claude-Vorschau sind externe Abrufe gesperrt, bitte die installierte App nutzen.' : '');
  }
}

/* ---------- Export ---------- */
async function saveFile(name, data, mime) {
  if (IN_CLAUDE) {
    try { const dl = await window.claude.use('downloads'); if (dl) { await dl.save({ filename: name, data }); toast('Datei übergeben: ' + name); return; } } catch (e) { if (e && e.code === 'declined') return; toast('Download nicht möglich: ' + (e.message || e.code)); return; }
  }
  const blob = data instanceof Blob ? data : new Blob([data], { type: mime });
  const f = new File([blob], name, { type: mime });
  if (navigator.canShare && navigator.canShare({ files: [f] }) && /iPad|iPhone|Macintosh/.test(navigator.userAgent) && 'ontouchend' in document) {
    try { await navigator.share({ files: [f], title: name }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
}
const fname = (ext) => { const d = D(); return `ESM_${[d.nachname, d.vorname].filter(Boolean).join('_') || 'Kunde'}_${d.termin_datum || todayISO()}.${ext}`.replace(/[^\wäöüÄÖÜß.\-]/g, '_'); };
function flat(d) {
  const o = {};
  SCHEMA.forEach(s => s.f.forEach(f => {
    if (['live', 'sum', 'info', 'photo', 'sig'].includes(f.t)) return;
    const v = d[f.k];
    if (f.t === 'rows') o[f.k] = (v || []).filter(r => r && Object.values(r).some(x => String(x).trim())).map(r => f.c.map(c => r[c.k] ?? '').join(' / ')).join(' | ');
    else if (f.t === 'multi') o[f.k] = [].concat(v || []).join(', ');
    else if (f.t === 'check') o[f.k] = v ? 'Ja' : 'Nein';
    else o[f.k] = v ?? '';
  }));
  return o;
}
function results(R, d) {
  const o = { erg_kundentyp: TYP.calc(d || {}).label, erg_projekt: (d && d.projekt) || '', erg_kosten_heute: Math.round(R.kostenHeute), erg_kosten_20j_4pct: Math.round(R.k20.p4), erg_heizlast_kw: +R.heizlast.toFixed(1), erg_wp_empf_kw: +R.wpEmpf.toFixed(1), erg_wp_strom_kwh: Math.round(R.wpStrom), erg_pv_kwp: +R.kwp.toFixed(2), erg_pv_ertrag_kwh: Math.round(R.pvErtrag), erg_kfw_zuschuss: R.kfw ? Math.round(R.kfw.betrag) : '' };
  R.sz.forEach(s => { o['erg_' + s.id + '_kosten_jahr'] = Math.round(s.summe); if (s.id !== 'heute') { o['erg_' + s.id + '_ersparnis_jahr'] = Math.round(s.ersparnis); o['erg_' + s.id + '_amortisation_j'] = s.amort ? +s.amort.toFixed(1) : ''; } });
  return o;
}
async function exportCSV(all) {
  const recs = all ? await DB.all() : [REC];
  const rows = recs.map(r => { const R = CALC.run(r.data, SET, r.wetter); return Object.assign({ id: r.id, erstellt: r.created, geaendert: r.updated, firstname: r.data.vorname || '', lastname: r.data.nachname || '', email: r.data.email || '', phone: r.data.telefon || '' }, flat(r.data), results(R, r.data)); });
  const cols = [...new Set(rows.flatMap(r => Object.keys(r)))];
  const q = v => { const s = String(v ?? ''); return /[;"\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const labels = cols.map(c => (FIELDS[c] && FIELDS[c].l) || c);
  const csv = '﻿' + [cols.join(';'), labels.map(q).join(';'), ...rows.map(r => cols.map(c => q(typeof r[c] === 'number' ? String(r[c]).replace('.', ',') : r[c])).join(';'))].join('\r\n');
  await saveFile(all ? `ESM_Kunden_${todayISO()}.csv` : fname('csv'), csv, 'text/csv');
}
const blobToB64 = b => new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); });
function jsonOf() { recalc(); return { format: 'holst-esm-datenerfassung', version: 1, exportiert: new Date().toISOString(), kunde: { id: REC.id, erstellt: REC.created, geaendert: REC.updated, daten: REC.data, wetter: REC.wetter }, crm: Object.assign({ firstname: D().vorname, lastname: D().nachname, email: D().email, phone: D().telefon, street: D().strasse, zip: D().plz, city: D().ort }, results(RES, D())) }; }
async function exportJSON(withPhotos) {
  const o = jsonOf();
  if (withPhotos) { o.fotos = []; for (const p of PHOTOS) o.fotos.push({ feld: p.field, label: FIELDS[p.field] ? FIELDS[p.field].l : p.field, aufgenommen: p.ts, data: await blobToB64(p.blob) }); }
  await saveFile(fname(withPhotos ? 'mit-Fotos.json' : 'json').replace('.mit-Fotos.json', '_mit-Fotos.json'), JSON.stringify(o, null, 1), 'application/json');
}
async function importJSON(e) {
  const f = e.target.files[0]; if (!f) return;
  try {
    const o = JSON.parse(await f.text()); if (o.format !== 'holst-esm-datenerfassung') throw new Error('Unbekanntes Format');
    const k = o.kunde; const exists = await DB.get(k.id);
    const rec = { id: exists ? uid() : k.id, created: k.erstellt, updated: new Date().toISOString(), data: k.daten, wetter: k.wetter || null };
    await DB.put(rec);
    for (const p of (o.fotos || [])) { const b = await (await fetch(p.data)).blob(); await DB.putPhoto({ id: uid(), rec: rec.id, field: p.feld, blob: b, ts: p.aufgenommen }); }
    toast('Import erfolgreich' + (exists ? ' (als Kopie)' : '')); renderKunden();
  } catch (err) { toast('Import fehlgeschlagen: ' + err.message); }
}
async function exportPDF(blank) {
  toast(blank ? 'Blanko-Bogen wird erstellt …' : 'PDF wird erstellt …', 1500);
  try {
    if (!blank) recalc();
    const doc = await PDF.build({ blank, rec: blank ? null : REC, photos: blank ? [] : PHOTOS, res: blank ? null : RES, set: SET });
    const out = doc.output('blob');
    await saveFile(blank ? `ESM_Datenerfassung_Blanko.pdf` : fname('pdf'), out, 'application/pdf');
  } catch (e) { console.error(e); toast('PDF-Fehler: ' + e.message, 5000); }
}

function renderExport() {
  if (!REC) return renderKunden();
  const m = missing();
  const bySec = {}; m.forEach(x => (bySec[x.s.t] = bySec[x.s.t] || []).push(x.f));
  const nPh = PHOTOS.length;
  $('#main').innerHTML = `<h1>Export und Vollständigkeit</h1>
  <div class="grid2" style="margin-top:14px">
   <section class="card"><h2>Ersttermin-Check</h2>${m.length ? `<div class="warnbox">${m.length} Pflichtangaben fehlen noch, davon ${m.filter(x => x.f.t === 'photo').length} Fotos.</div><ul class="missing">${Object.entries(bySec).map(([s, fs]) => `<li><b>${esc(s)}:</b> ${fs.map(f => esc(f.l)).join(' · ')}</li>`).join('')}</ul>` : '<div class="okbox">Alle Pflichtangaben und Pflichtfotos sind erfasst.</div>'}<p class="small mut">${nPh} Fotos gespeichert.</p></section>
   <section class="card"><h2>Dateien</h2>
    <div class="list">
     <button class="btn pri" data-act="pdf">PDF Kundenkartei (mit Auswertung und Fotos)</button>
     <button class="btn" data-act="csv">CSV für CRM (dieser Kunde)</button>
     <button class="btn" data-act="csvall">CSV für CRM (alle Kunden)</button>
     <button class="btn" data-act="json" data-ph="0">JSON (Daten, ohne Fotos)</button>
     <button class="btn" data-act="json" data-ph="1">JSON mit Fotos (Sicherung / Gerätewechsel)</button>
     <button class="btn" data-act="copyjson">JSON in Zwischenablage kopieren</button>
     <button class="btn" data-act="blanko">Blanko-Bogen mit Rechenblatt (PDF)</button>
    </div>
    <p class="note">CSV: Semikolon-getrennt, UTF-8, Zeile 1 = Feldschlüssel, Zeile 2 = Klartext. Standardspalten firstname, lastname, email, phone erleichtern den Import in HubSpot, Pipedrive, Salesforce oder Zoho. Fotos gehen über die PDF-Kartei oder die JSON-Sicherung ins CRM.</p></section>
  </div>
  <section class="card" style="margin-top:16px"><h2>Kunde verwalten</h2><div class="row"><button class="btn" data-act="dup">Duplizieren (für Variante)</button><button class="btn warn" data-act="del">Kunde löschen</button></div></section>`;
}

/* ---------- Einstellungen ---------- */
function renderSettings() {
  const F = (k, l, u, hint) => `<div class="fld"><label for="s_${k}">${esc(l)}</label><div class="unit"><input id="s_${k}" data-set="${k}" type="text" inputmode="decimal" value="${esc(SET[k])}"><span>${esc(u || '')}</span></div>${hint ? `<p class="note">${esc(hint)}</p>` : ''}</div>`;
  $('#main').innerHTML = `<h1>Einstellungen und Annahmen</h1><p class="mut">Gelten für alle Kunden auf diesem Gerät. Brutto-Preise, keine MwSt.-Aufschläge in den Formeln.</p>
  <div class="grid2" style="margin-top:14px">
  <section class="card"><h2>Allgemein</h2><div class="fld"><label for="s_berater">Berater (Vorbelegung)</label><input id="s_berater" data-set="berater" type="text" value="${esc(SET.berater)}"></div>
   ${F('dynPreis', 'Ø Preis dynamischer Tarif inkl. Netzentgelte und Steuern', 'ct/kWh', 'Nicht nur den Börsenpreis eintragen, sondern den Endkundenpreis.')}
   ${F('einsp10', 'Einspeisevergütung bis 10 kWp', 'ct/kWh', 'Teileinspeisung, Inbetriebnahme 01.08.–31.12.2026. Für 2027 plant die Koalition 7,0 ct bis 20 kW, noch nicht beschlossen.')}
   ${F('einsp40', 'Einspeisevergütung 10–40 kWp', 'ct/kWh')}
   ${F('stg_strom', 'Preissteigerung Strom', '% p. a.')}${F('stg_fossil', 'Preissteigerung Gas / Öl (inkl. CO₂-Preis)', '% p. a.')}${F('stg_kraftstoff', 'Preissteigerung Kraftstoff', '% p. a.')}
   ${F('wartung_wp', 'Wartung Wärmepumpe', '€/Jahr')}${F('wartung_pv', 'Wartung / Versicherung PV', '€/Jahr')}</section>
  <section class="card"><h2>Technik</h2>
   ${F('pvErtragSued', 'Spez. PV-Ertrag Süd, 35° (ohne Wetterdaten)', 'kWh/kWp', 'Ost/West 85 %, Südost/Südwest 95 %, Nord 60 % davon.')}
   ${F('pr', 'Performance Ratio (Ertrag aus Einstrahlung)', '')}${F('degr', 'Moduldegradation', '% p. a.')}
   ${F('gtz', 'Gradtagzahl 20/15 ohne Wetterdaten', 'Kd', 'Für die Witterungsbereinigung.')}${F('hgt', 'Heizgradtage 15/15 ohne Wetterdaten', 'Kd', 'Für die Heizlast aus dem Verbrauch.')}${F('thetaE', 'Normaußentemperatur Standard', '°C', 'Genau nach DIN/TS 12831-1 je Postleitzahl, z. B. Erfurt etwa −14 °C.')}
   ${F('vbh', 'Vollbenutzungsstunden Heizung', 'h')}${F('wwProPerson', 'Warmwasser-Nutzwärme je Person', 'kWh/a')}${F('jazWW', 'Arbeitszahl Warmwasser', '')}${F('evKwh100', 'E-Auto-Verbrauch', 'kWh/100 km')}
   ${F('modulB', 'Modulbreite', 'm')}${F('modulH', 'Modullänge', 'm')}${F('randM', 'Randabstand je Dachfläche', 'm')}
   <div class="fld"><label for="s_omKey">Open-Meteo API-Key (optional)</label><input id="s_omKey" data-set="omKey" type="text" value="${esc(SET.omKey)}"><p class="note">Die freie Open-Meteo-Schnittstelle ist für nicht-kommerzielle Nutzung gedacht. Mit eigenem Key (kommerzielles Abo) wird automatisch der Kunden-Server verwendet.</p></div>
   <button class="btn" data-act="resetset">Standardwerte wiederherstellen</button></section></div>
  <section class="card" style="margin-top:14px"><h2>Einwand-Sammlung</h2><p class="note">Eigene Einwände mit Antwort erscheinen bei jedem Kunden im Einwand-Menü unter „Eigene Sammlung“. Gespeichert auf diesem Gerät, per Export auf iPhone und iPad übertragbar.</p>
   <div id="eigList">${EIG().map((x, i) => `<div class="einw"><div class="einwtop"><input type="text" data-einwedit="${i}" data-c="e" value="${esc(x.e)}" aria-label="Einwand"><button class="btn sm" data-einwdel="${i}" aria-label="Löschen">×</button></div><textarea data-einwedit="${i}" data-c="a" rows="3" aria-label="Antwort">${esc(x.a)}</textarea></div>`).join('') || '<p class="mut">Noch keine eigenen Einwände.</p>'}</div>
   <div id="sonstList"></div>
   <div class="row" style="margin-top:10px"><button class="btn sm" data-act="einwexp">Sammlung exportieren</button><button class="btn sm" data-act="einwimp">Sammlung importieren</button><input type="file" id="einwFile" accept="application/json,.json" hidden></div></section>`;
  $$('.einw textarea').forEach(grow);
  $('#einwFile').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { const o = JSON.parse(await f.text()); const a = (o.einwaende || o).filter(x => x && x.e); let n = 0; a.forEach(x => { if (!EIG().some(y => y.e.trim().toLowerCase() === String(x.e).trim().toLowerCase())) { EIG().push({ e: String(x.e), a: String(x.a || '') }); n++; } }); saveSet(); renderSettings(); toast(n + ' Einwände übernommen'); } catch (err) { toast('Datei nicht lesbar: ' + err.message); } };
  // Sonstige-Einwände aus allen Kundenterminen, die noch nicht in der Sammlung sind
  DB.all().then(all => {
    const seen = new Set(EIG().map(x => x.e.trim().toLowerCase())); SONST = [];
    all.forEach(r => (r.data.einwaende || []).forEach(x => { const k = String(x && x.e || '').trim().toLowerCase(); if (x && x.id === 'sonst' && k && !seen.has(k)) { seen.add(k); SONST.push({ e: x.e.trim(), a: String(x.a || '').split('\n').filter(l => !/^→/.test(l)).join('\n').trim(), wer: [r.data.vorname, r.data.nachname].filter(Boolean).join(' ') }); } }));
    const el = $('#sonstList'); if (el && SONST.length) el.innerHTML = `<h3 style="margin-top:12px">Neue Einwände aus Kundenterminen</h3>${SONST.map((x, i) => `<div class="item"><div><b>${esc(x.e)}</b> <span class="small mut">${esc(x.wer)}</span><div class="small" style="white-space:pre-line">${esc(x.a) || '<i>ohne Antwort</i>'}</div></div><button class="btn sm" data-einwadd="${i}">Übernehmen</button></div>`).join('')}`;
  });
}
let SONST = [];

/* ---------- Routing ---------- */
async function route() {
  const v = (location.hash || '#kunden').slice(1);
  VIEW = ['kunden', 'erfassung', 'auswertung', 'export', 'einstellungen'].includes(v) ? v : 'kunden';
  $$('#tabs a').forEach(a => a.classList.toggle('on', a.dataset.v === VIEW));
  if (VIEW !== 'kunden' && VIEW !== 'einstellungen' && !REC) { const last = LS.get('esm-last'); if (last) await openRec(last); }
  if (REC) recalc();
  updateHeader();
  ({ kunden: renderKunden, erfassung: renderErfassung, auswertung: renderAuswertung, export: renderExport, einstellungen: renderSettings })[VIEW]();
  scrollTo(0, 0);
}
addEventListener('hashchange', route);
window.ESM = { rec: () => REC, photos: () => PHOTOS, res: () => (recalc(), RES), route, save: () => DB.put(REC), go: i => { SEC = i; renderErfassung(); } };

(async () => {
  setHelp(LS.get('esm-help', true));
  $('#logoBtn').addEventListener('click', e => { e.preventDefault(); setHelp(document.body.classList.contains('nohelp')); });
  netState();
  await DB.open();
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { }
  if ('serviceWorker' in navigator && !IN_CLAUDE && location.protocol === 'https:') { try { await navigator.serviceWorker.register('sw.js'); } catch (e) { } }
  setSaved(DB.ok ? 'Offline-Speicher bereit' : 'Kein Gerätespeicher');
  route();
})();
}
