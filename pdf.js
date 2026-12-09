/* Holst ESM – PDF: Kundenkartei und Blanko-Bogen mit Rechenblatt (jsPDF) */
(function () {
  const NAVY = [11, 34, 54], BLUE = [11, 99, 169], GREY = [90, 107, 125], LINE = [200, 210, 220], RED = [179, 38, 30], YEL = [242, 194, 48];
  const CP = '€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ';
  const T = s => String(s ?? '').replace(/[−‑]/g, '-').replace(/→/g, '->').replace(/≥/g, '>=').replace(/≤/g, '<=').replace(/θ/g, 'Te').replace(/₂/g, '2').replace(/✓/g, 'x')
    .replace(/[Ā-￿]/g, c => CP.includes(c) ? c : '');
  const fmt = (v, d = 0) => isFinite(v) ? Number(v).toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d }) : '-';
  const eur = v => isFinite(v) ? fmt(Math.round(v)) + ' €' : '-';
  const b64 = b => new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); });

  async function build({ blank, rec, photos, res, set }) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
    const W = 210, H = 297, M = 14, CW = W - 2 * M;
    let y = 0, logo = null;
    try { const r = await fetch('logo.jpg'); logo = await b64(await r.blob()); } catch (e) { }
    const d = blank ? {} : rec.data;
    const name = blank ? '' : [d.anrede, d.vorname, d.nachname].filter(Boolean).join(' ');
    const datum = blank ? '' : (d.termin_datum ? new Date(d.termin_datum + 'T12:00').toLocaleDateString('de-DE') : '');

    const font = (sz, st = 'normal', col = NAVY) => { doc.setFont('helvetica', st); doc.setFontSize(sz); doc.setTextColor(...col); };
    const header = () => {
      if (logo) doc.addImage(logo, 'JPEG', M, 8, 30, 13);
      font(13, 'bold'); doc.text(T(blank ? 'Datenerfassung Vor-Ort-Termin' : 'Kundenkartei · Datenerfassung'), W - M, 13, { align: 'right' });
      font(9, 'normal', GREY);
      doc.text(T(blank ? 'Kunde: ______________________________   Datum: ____________' : `${name}${d.ort ? ' · ' + d.ort : ''}${datum ? ' · Termin ' + datum : ''}`), W - M, 19, { align: 'right' });
      doc.setDrawColor(...NAVY); doc.setLineWidth(0.5); doc.line(M, 24, W - M, 24);
      y = 30;
    };
    const page = () => { doc.addPage(); header(); };
    const need = h => { if (y + h > H - 16) page(); };
    const wrap = (txt, w, sz) => { doc.setFontSize(sz); return doc.splitTextToSize(T(txt), w); };
    const box = (x, yy, s = 3.4) => { doc.setDrawColor(...NAVY); doc.setLineWidth(0.25); doc.rect(x, yy - s + 0.6, s, s); };
    const secHead = (no, s) => {
      need(22);
      doc.setFillColor(...NAVY); doc.rect(M, y, CW, 8.5, 'F');
      font(11.5, 'bold', [255, 255, 255]); doc.text(T(`${no ? no + '. ' : ''}${s.t}`), M + 3, y + 5.9);
      font(8, 'normal', [200, 220, 240]); doc.text(T(s.ph || ''), W - M - 3, y + 5.9, { align: 'right' });
      y += 12;
      if (blank && s.guide) { const l = wrap('Leitfaden: ' + s.guide, CW, 8); need(l.length * 3.6 + 2); font(8, 'italic', GREY); doc.text(l, M, y); y += l.length * 3.6 + 2; }
    };
    const LW = 72;
    const kv = (label, value, opt = {}) => {
      const lab = wrap(label, LW - 3, 9), val = wrap(value === '' || value == null ? '–' : value, CW - LW, 9.5);
      const h = Math.max(lab.length * 4, val.length * 4.2) + 2.2;
      need(h);
      font(9, 'normal', GREY); doc.text(lab, M, y + 3.3);
      font(9.5, opt.bold ? 'bold' : 'normal', opt.col || NAVY); doc.text(val, M + LW, y + 3.3);
      y += h; doc.setDrawColor(...LINE); doc.setLineWidth(0.15); doc.line(M, y - 1, W - M, y - 1);
    };
    const table = (cols, rows, widths, opt = {}) => {
      const tw = widths.reduce((a, b) => a + b, 0), sc = CW / tw, ws = widths.map(w => w * sc);
      const rh = opt.rh || 6;
      const head = () => { need(rh + 2); doc.setFillColor(231, 241, 250); doc.rect(M, y, CW, rh, 'F'); font(8, 'bold'); let x = M; cols.forEach((c, i) => { doc.text(T(c), opt.right && opt.right[i] ? x + ws[i] - 1.5 : x + 1.5, y + rh - 1.8, { align: opt.right && opt.right[i] ? 'right' : 'left' }); x += ws[i]; }); y += rh; };
      head();
      rows.forEach(r => {
        const cells = r.map((c, i) => wrap(c, ws[i] - 3, 8.5)); const h = Math.max(rh, ...cells.map(c => c.length * 3.8 + 2.2));
        if (y + h > H - 16) { page(); head(); }
        let x = M; font(8.5, opt.boldFirst ? 'normal' : 'normal');
        cells.forEach((c, i) => { doc.text(c, opt.right && opt.right[i] ? x + ws[i] - 1.5 : x + 1.5, y + 4, { align: opt.right && opt.right[i] ? 'right' : 'left' }); x += ws[i]; });
        doc.setDrawColor(...LINE); doc.setLineWidth(0.15); doc.rect(M, y, CW, h);
        x = M; ws.slice(0, -1).forEach(w => { x += w; doc.line(x, y, x, y + h); });
        y += h;
      });
      y += 3;
    };
    const lines = (n, label) => { if (label) { need(6 + n * 7); font(9, 'bold'); doc.text(wrap(label, CW, 9), M, y + 3.3); y += wrap(label, CW, 9).length * 4 + 1; } else need(n * 7); for (let i = 0; i < n; i++) { y += 7; doc.setDrawColor(...LINE); doc.setLineWidth(0.2); doc.line(M, y, W - M, y); } y += 3; };
    const opts = (label, o, multi) => {
      const lab = wrap(label, CW, 9); need(lab.length * 4 + 8);
      font(9, 'bold'); doc.text(lab, M, y + 3.3); y += lab.length * 4 + 1.5;
      let x = M; font(8.8);
      o.forEach(t => { const w = doc.getTextWidth(T(t)) + 9; if (x + w > W - M) { x = M; y += 6; need(6); } box(x, y + 3.4); doc.text(T(t), x + 5, y + 3.4); x += w; });
      y += 8;
    };
    const fieldBlank = f => {
      const unit = typeof f.u === 'function' ? '' : (f.u || '');
      const cond = f.show ? ' (falls zutreffend)' : (f.pv ? ' (nur PV)' : f.wp ? ' (nur WP)' : '');
      const lab = f.l + cond + (f.req ? ' *' : '');
      switch (f.t) {
        case 'text': case 'num': case 'date': case 'dt': {
          const l = wrap(lab, 88, 9); need(l.length * 4 + 4);
          font(9, f.req ? 'bold' : 'normal'); doc.text(l, M, y + 3.3);
          doc.setDrawColor(...GREY); doc.setLineWidth(0.2); const yy = y + 3.3 + (l.length - 1) * 4 + 0.8; doc.line(M + 92, yy, W - M - (unit ? 18 : 0), yy);
          if (unit) { font(8.5, 'normal', GREY); doc.text(T(unit), W - M, yy - 0.8, { align: 'right' }); }
          y += l.length * 4 + 4; break;
        }
        case 'ta': lines(2, lab); break;
        case 'sel': case 'btn': opts(lab, f.o); break;
        case 'multi': opts(lab + ' (Mehrfachnennung)', f.o); break;
        case 'yn': {
          const l = wrap(lab, 140, 9); need(l.length * 4 + 4); font(9, f.req ? 'bold' : 'normal'); doc.text(l, M, y + 3.3);
          font(9); box(W - M - 34, y + 3.6); doc.text('Ja', W - M - 29, y + 3.3); box(W - M - 16, y + 3.6); doc.text('Nein', W - M - 11, y + 3.3);
          y += l.length * 4 + 4; break;
        }
        case 'check': { const l = wrap(lab, CW - 8, 9); need(l.length * 4 + 4); box(M, y + 3.6); font(9, 'bold'); doc.text(l, M + 6, y + 3.3); y += l.length * 4 + 4; break; }
        case 'rows': {
          const nrow = { heizkoerper: 14, dachflaechen: 4, zaehler: 3, grossverbr: 3, einwaende: 4, strom_jahre: 4, heiz_jahre: 4 }[f.k] || 3;
          need(10); font(9, 'bold'); doc.text(wrap(lab, CW, 9), M, y + 3.3); y += 6;
          const cols = f.c.map(c => c.l === 'Menge' ? 'Menge (Einheit)' : c.l + (c.o && c.o.length <= 4 ? ' (' + c.o.join('/') + ')' : ''));
          table(cols, Array.from({ length: nrow }, () => f.c.map(() => '')), f.c.map(c => c.k === 'mass' || c.k === 'e' || c.k === 'a' || c.k === 'nr' ? 3 : c.o ? 2.2 : 1.5), { rh: 7.5 });
          break;
        }
        case 'sig': { need(20); y += 12; doc.setDrawColor(...GREY); doc.line(M, y, M + 85, y); font(8, 'normal', GREY); doc.text(T(f.l + ', Ort, Datum'), M, y + 4); y += 8; break; }
        case 'sum': lines(4, 'Zusammenfassung in den Worten des Kunden. „Habe ich Ihre Situation richtig erfasst, oder fehlt noch etwas?“'); break;
        case 'live':
          if (f.id === 'kosten') {
            need(26); doc.setFillColor(255, 246, 217); doc.rect(M, y, CW, 22, 'F'); font(9, 'bold'); doc.text(T('Ihre Energiekosten heute und auf 20 Jahre'), M + 3, y + 5);
            font(9); doc.text(T('Strom ________ € + Heizung ________ € + Kraftstoff ________ € + Wartung ________ € = ____________ € / Jahr'), M + 3, y + 11);
            doc.text(T('× 20 (konstant) = ____________ €     × 29,8 (+4 % p. a.) = ____________ €     × 36,8 (+6 % p. a.) = ____________ €'), M + 3, y + 18);
            y += 26;
          } else { need(10); font(9, 'italic', GREY); doc.text(T('Berechnung: siehe Rechenblatt am Ende.'), M, y + 4); y += 8; }
          break;
      }
    };
    const valueOf = f => {
      const v = d[f.k];
      if (f.t === 'multi') return [].concat(v || []).join(', ');
      if (f.t === 'check') return v ? 'Ja' : 'Nein';
      if (f.t === 'date' && v) return new Date(v + 'T12:00').toLocaleDateString('de-DE');
      if (f.t === 'dt' && v) return new Date(v).toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' });
      const u = typeof f.u === 'function' ? f.u(d) : f.u;
      return v === undefined || v === '' ? '' : String(v) + (u && f.t === 'num' ? ' ' + u : '');
    };

    header();
    if (!blank) {
      // Deckblatt-Kopf
      font(18, 'bold'); doc.text(T(name || 'Kunde'), M, y + 6); y += 10;
      font(10, 'normal', GREY);
      doc.text(T([d.strasse, [d.plz, d.ort].filter(Boolean).join(' ')].filter(Boolean).join(', ') + (d.telefon ? ' · ' + d.telefon : '') + (d.email ? ' · ' + d.email : '')), M, y + 3); y += 6;
      doc.text(T(`Berater: ${d.berater || '-'} · Erfasst am ${datum || '-'} · Stand ${new Date(rec.updated).toLocaleString('de-DE')}`), M, y + 3); y += 6;
      const ty = TYP.calc(d);
      if (d.projekt || ty.label) { font(10, 'bold'); doc.text(T(`Projekt: ${d.projekt || '-'} · Kundentyp: ${ty.label || 'offen'}${ty.prim ? ' (' + TYP.C[ty.prim].kurz + ')' : ''}`), M, y + 3); y += 6; if (ty.prim) { const tl = wrap('Strategie: ' + TYP.C[ty.prim].strategie + ' Vermeiden: ' + TYP.C[ty.prim].meiden, CW, 8.5); font(8.5, 'normal', GREY); doc.text(tl, M, y + 3); y += tl.length * 3.8 + 1; } }
      y += 3;
      // Ergebnisse
      const R = res;
      secHead('', { t: 'Auswertung auf einen Blick', ph: 'Alle Beträge brutto, Jahr 1' });
      kv('Energiekosten heute', `${eur(R.kostenHeute)} pro Jahr · 20 Jahre: ${eur(R.k20.p0)} (konstant), ${eur(R.k20.p4)} (+4 %), ${eur(R.k20.p6)} (+6 %)`, { bold: true });
      kv('Heizlast', R.heizlast ? `${fmt(R.heizlast, 1)} kW (Verbrauch/Heizgradtage), ${fmt(R.hlVBH, 1)} kW (Vollbenutzungsstunden), ${fmt(R.hlFl, 1)} kW (Gebäudetyp-Tabelle) · ${fmt(R.hlWm2)} W/m²` : '');
      kv('Wärmepumpe', R.wpPlan ? `empfohlen ${fmt(R.wpEmpf, 1)} kW · JAZ ${fmt(R.jaz, 1)} · Strombedarf ${fmt(R.wpStrom)} kWh/Jahr` : 'nicht eingeplant');
      kv('Photovoltaik', R.kwp ? `${fmt(R.kwp, 2)} kWp · ${fmt(R.pvErtrag)} kWh/Jahr · ${fmt(R.spezErtrag)} kWh/kWp (${R.ertragQuelle}) · Dach max. ${R.dachMax || '-'} Module` : '');
      kv('Strombedarf künftig', `ohne WP ${fmt(R.bedarfOhneWP)} kWh, mit WP ${fmt(R.bedarfMitWP)} kWh · bilanziell ${fmt(R.kwpBedarfOhne, 1)} / ${fmt(R.kwpBedarfMit, 1)} kWp`);
      if (R.kfw) kv('Förderung KfW 458', `${eur(R.kfw.betrag)} (Satz ${R.kfw.satzSelf} %: 30 % + Klima ${R.kfw.klima} % + Einkommen ${R.kfw.eink} %, förderfähig ${eur(R.kfw.ff)})`);
      y += 2;
      table(['Variante', 'Kosten / Jahr', 'Ersparnis / Jahr', 'Invest netto', 'Amortisation', 'Vorteil 20 J.', 'Autarkie'],
        R.sz.map(s => [s.name, eur(s.summe), s.id === 'heute' ? '-' : eur(s.ersparnis), s.inv ? eur(s.inv) : '-', s.amort ? fmt(s.amort, 1) + ' J.' : s.id === 'heute' ? '-' : '> 20 J.', s.id === 'heute' ? '-' : eur(s.ersparnis20), s.sim ? fmt(s.sim.autarkie * 100) + ' %' : '-']),
        [3.4, 1.4, 1.4, 1.4, 1.3, 1.4, 1.1], { right: [0, 1, 1, 1, 1, 1, 1] });
      font(7.5, 'normal', GREY);
      const ann = `Annahmen: Steigerung Strom ${set.stg_strom} %, fossil ${set.stg_fossil} %, Kraftstoff ${set.stg_kraftstoff} % p. a.; Einspeisung ${fmt(R.einspSatz, 2)} ct/kWh; dyn. Tarif Ø ${set.dynPreis} ct/kWh; Degradation ${set.degr} %/Jahr.${R.opp.on ? ` Opportunitätskosten: Heizungserneuerung ${eur(R.opp.preis)} in Jahr ${R.opp.jahr}.` : ''} Prognose, keine Garantie.`;
      const al = wrap(ann, CW, 7.5); need(al.length * 3.3); doc.text(al, M, y + 2); y += al.length * 3.3 + 3;
      if (rec.wetter && R.plaus && R.plaus.length) {
        need(20); font(10, 'bold'); doc.text(T(`Plausibilität Wetterdaten (${rec.wetter.name}, GTZ Ø ${fmt(rec.wetter.gtzMean)} Kd)`), M, y + 4); y += 7;
        table(['Jahr', 'Verbrauch', 'GTZ', 'witterungsbereinigt', 'Abweichung'], R.plaus.map(p => [String(p.jahr), fmt(p.v), p.gtz ? fmt(p.gtz) : '-', p.ber ? fmt(p.ber) : '-', p.abw !== undefined ? (p.abw > 0 ? '+' : '') + fmt(p.abw * 100) + ' %' : '-']), [1, 1.4, 1, 1.6, 1.2], { right: [0, 1, 1, 1, 1] });
      }
    } else {
      font(8.5, 'normal', GREY);
      const l = wrap('* = Pflicht beim Ersttermin. Reihenfolge entspricht dem Gesprächsablauf. Rechenblatt für die gemeinsame Berechnung mit dem Kunden auf den letzten Seiten.', CW, 8.5);
      doc.text(l, M, y + 2); y += l.length * 3.8 + 3;
    }

    // Abschnitte
    let secNo = 0;
    SCHEMA.forEach((s, i) => {
      if (!blank && !SVIS(s, d)) return;
      secHead(++secNo, blank && (s.pv || s.wp) ? Object.assign({}, s, { t: s.t + (s.pv ? ' (nur bei PV)' : ' (nur bei Wärmepumpe)') }) : s);
      const pf = [];
      s.f.forEach(f => {
        if (blank) { if (f.t === 'photo') pf.push(f); else fieldBlank(f); return; }
        if (!VIS(f, d)) return;
        f = Object.assign({}, f, { req: REQ(f, d) });
        if (f.t === 'live' || f.t === 'info') return;
        if (f.t === 'sum') return;
        if (f.t === 'photo') { const n = photos.filter(p => p.field === f.k).length; kv(f.l, n ? `${n} Foto${n > 1 ? 's' : ''} (Anhang)` : (f.req ? 'FEHLT' : '–'), { col: n ? NAVY : f.req ? RED : GREY }); return; }
        if (f.t === 'rows') {
          const rows = (d[f.k] || []).filter(r => r && f.c.some((c, ci) => (ci > 0 || f.c.length === 1 || f.k === 'zaehler' || f.k === 'dachflaechen' || f.k === 'einwaende' || f.k === 'grossverbr' || f.k === 'heizkoerper') && String(r[c.k] ?? '').trim()));
          if (!rows.length) { kv(f.l, ''); return; }
          need(10); font(9, 'normal', GREY); doc.text(wrap(f.l, CW, 9), M, y + 3.3); y += 5.5;
          table(f.c.map(c => c.l), rows.map(r => f.c.map(c => String(r[c.k] ?? '').split('\n').filter(l => !(f.einw && /^→/.test(l))).join('\n'))), f.einw ? [1.3, 3.6, 0.6] : f.c.map(() => 1));
          return;
        }
        if (f.t === 'sig') { const v = d[f.k]; need(30); font(9, 'normal', GREY); doc.text(T(f.l), M, y + 3.3); if (v) doc.addImage(v, 'PNG', M + LW, y, 70, 22); else { font(9.5, 'normal', f.req ? RED : GREY); doc.text(f.req ? 'fehlt' : '-', M + LW, y + 3.3); } y += 26; return; }
        kv(f.l + (f.req ? ' *' : ''), valueOf(f));
      });
      if (blank && pf.length) {
        need(12); font(9, 'bold', BLUE); doc.text(T('Fotos / Unterlagen'), M, y + 4); y += 7;
        pf.forEach(f => { const l = wrap(f.l + (f.show ? ' (falls zutreffend)' : '') + (f.req ? ' *' : ''), CW - 8, 8.8); need(l.length * 4 + 1.5); box(M, y + 3.4); font(8.8, f.req ? 'bold' : 'normal'); doc.text(l, M + 6, y + 3.2); y += l.length * 4 + 1.5; });
        y += 4;
      }
      if (!blank && s.id === 'zusammenfassung') { /* Zusammenfassung oben als Felder */ }
    });

    // Farbtyp-Anhang (Blanko)
    if (blank) {
      page();
      font(15, 'bold'); doc.text(T('Kundentyp: Auswertung und Gesprächsführung'), M, y + 5); y += 9;
      font(8.8, 'normal', GREY);
      const il = wrap('Auswertung der drei Einstiegsfragen: Die angekreuzten Antworten zählen je einen Punkt, in der Reihenfolge der Antworten Rot, Gelb, Grün, Blau. Beobachtung zählt halb: schnell/direkt = Rot + Gelb, ruhig/überlegt = Grün + Blau, Ergebnisse = Rot + Blau, Menschen = Gelb + Grün. Höchste Punktzahl = Hauptfarbe; Zweitfarbe ab 60 % der Hauptfarbe = Mischtyp.', CW, 8.8);
      doc.text(il, M, y + 3); y += il.length * 3.9 + 3;
      font(9.5); doc.text(T('Punkte:   Rot ______   Gelb ______   Grün ______   Blau ______        Typ: ______________________'), M, y + 3); y += 9;
      const bedK = ['bed1', 'bed2', 'bed3', 'budget', 'bed5'];
      TYP.IDX.forEach(c => {
        const C = TYP.C[c];
        need(60); doc.setFillColor(...C.hex.match(/\w\w/g).map(h => parseInt(h, 16))); doc.rect(M, y, CW, 7, 'F'); font(10.5, 'bold', [255, 255, 255]); doc.text(T(`${C.n}: ${C.kurz}`), M + 3, y + 5); y += 10;
        kv('Fokus / vermeiden', C.fokus + ' Vermeiden: ' + C.meiden);
        kv('Lösung präsentieren', C.strategie);
        kv('Reihenfolge Bogen', TYP.WARUM[c]);
        kv('Bedarfsfragen', bedK.map((k, i) => (i + 1) + '. ' + FIELDS[k].lt[c]).join('  '));
        kv('Abschlussfragen', C.abschluss.join('  '));
        y += 3;
      });
    }
    // Einwand-Spickzettel (Blanko)
    if (blank && window.EINW) {
      page();
      font(15, 'bold'); doc.text(T('Einwände: Antworten und Gegenfragen'), M, y + 5); y += 9;
      font(8.8, 'normal', GREY); const il = wrap('Erst emotional anerkennen („Ich verstehe gut, dass Ihnen das wichtig ist …“), dann sachlich. Rot: kurz, eine Zahl, Entscheidungsfrage. Gelb: Geschichte, Referenz. Grün: Sorge ernst nehmen, Sicherheit, kein Druck. Blau: Daten belegen, Unterlagen schriftlich zusagen.', CW, 8.8); doc.text(il, M, y + 3); y += il.length * 3.9 + 4;
      EINW.L.forEach(it => {
        const pts = EINW.text(it, {}, null, set, null).split('\n');
        const ls = pts.map(p => wrap(p, CW - 6, 8.6));
        const h = 5 + ls.reduce((a, l) => a + l.length * 3.7, 0) + 2.5; need(h);
        font(9.5, 'bold', BLUE); doc.text(T(it.e), M, y + 3.5); y += 5;
        ls.forEach((l, i) => { const q = pts[i].startsWith('?'); font(8.6, q ? 'bold' : 'normal'); doc.text(l, M + 3, y + 3); y += l.length * 3.7; });
        y += 2.5;
      });
      need(30); font(9.5, 'bold', BLUE); doc.text(T('Sonstige / neue Einwände'), M, y + 3.5); y += 6; lines(5, '');
    }
    // Rechenblatt (Blanko)
    if (blank) {
      page();
      font(15, 'bold'); doc.text(T('Rechenblatt: gemeinsam mit dem Kunden'), M, y + 5); y += 10;
      const step = (no, txt, hint) => { const l = wrap(txt, CW - 10, 9.5); const hl = hint ? wrap(hint, CW - 10, 7.8) : []; need(l.length * 6.2 + hl.length * 3.4 + 4); font(10, 'bold', BLUE); doc.text(String(no), M, y + 4); font(9.5, 'normal'); doc.text(l, M + 8, y + 4, { lineHeightFactor: 1.9 }); y += l.length * 6.2; if (hl.length) { font(7.8, 'italic', GREY); doc.text(hl, M + 8, y + 1.5); y += hl.length * 3.4; } y += 3; };
      const sub = t => { need(12); doc.setFillColor(...NAVY); doc.rect(M, y, CW, 7, 'F'); font(10, 'bold', [255, 255, 255]); doc.text(T(t), M + 3, y + 5); y += 10; };
      sub('A  Heizlast und Wärmepumpe');
      step(1, 'Heizenergie Ø ________ (Einheit ______) × Faktor ______ = Endenergie ____________ kWh', 'Faktoren: Gas-kWh 1 · Öl 10 kWh/l · Flüssiggas 6,6 kWh/l · Pellets 4,8 kWh/kg · Scheitholz 1.700 kWh/rm · Gas in m³: × 10');
      step(2, 'Endenergie ____________ kWh × Nutzungsgrad ______ = Nutzwärme ____________ kWh', 'Brennwert 0,92 · Niedertemperatur 0,85 · Konstanttemperatur 0,75 · Pellets 0,85 · Holz 0,70');
      step(3, 'Nutzwärme ____________ − Warmwasser (Personen ____ × 700 kWh) ________ = Heizwärme ____________ kWh', 'Nur abziehen, wenn Warmwasser über die Heizung läuft.');
      step(4, 'Heizlast = Heizwärme ____________ ÷ (Heizgradtage 15/15 ________ × 24) × (20 − Normaußentemp. ______ °C) = ________ kW', 'Heizgradtage 15/15 Deutschland ca. 2.200–2.700 Kd (online genauer). Kontrolle: Heizwärme ÷ 2.000 h = ________ kW · Wohnfläche ______ m² × ______ W/m² = ________ kW');
      step(5, 'WP-Leistung = Heizlast ________ × 24 ÷ (24 − Sperrzeit ____ h) + 0,25 kW × Personen ____ = ________ kW');
      step(6, 'WP-Strom = Heizwärme ____________ ÷ JAZ ______ + Warmwasser ________ ÷ 2,8 = ____________ kWh', 'JAZ nach Vorlauf am kältesten Tag: 35 °C 4,0 · 45 °C 3,5 · 55 °C 3,0 · über 55 °C 2,6');
      sub('B  Photovoltaik und Speicher');
      step(7, 'Strombedarf = Haushalt ____________ + E-Auto (____________ km × 0,18) ________ + WP-Strom ________ = ____________ kWh');
      step(8, 'PV bilanziell = Bedarf ____________ ÷ spez. Ertrag ________ = ________ kWp  ->  Module = kWp × 1.000 ÷ ______ Wp = ______', 'Spez. Ertrag: Süd 950 · Südost/Südwest 900 · Ost/West 810 · Nord 570 kWh/kWp');
      step(9, 'Dachfläche: (Breite ______ − 0,5) ÷ 1,13 = ____ Spalten × (Traufe–First ______ − 0,5) ÷ 1,76 = ____ Reihen = ______ Module', 'Modul ca. 1,13 × 1,76 m hochkant; quer Maße tauschen.');
      step(10, 'Speicher Faustformel = Bedarf ohne WP ____________ ÷ 365 × 0,6 = ________ kWh');
      step(11, 'PV-Ertrag = ________ kWp × ________ kWh/kWp = ____________ kWh · Autarkie geschätzt ______ %', 'Richtwerte: PV + Speicher ohne WP 60–75 % · mit WP 45–60 % · ohne Speicher 25–35 %');
      sub('C  Wirtschaftlichkeit');
      step(12, 'Kosten heute = Strom ________ + Heizung ________ + Kraftstoff ________ + Wartung ________ = ____________ €/Jahr');
      step(13, 'Netzbezug neu = Bedarf ____________ × (1 − Autarkie ______) = ____________ kWh');
      step(14, 'Kosten neu = Netzbezug ________ kWh × ______ €/kWh + Grundpreis ________ + Wartung ________ − Einspeisung ________ kWh × ______ €/kWh = ____________ €', 'Einspeisung ≈ PV-Ertrag − (Bedarf − Netzbezug). Vergütung bis 10 kWp 0,077 €/kWh (Inbetriebnahme bis 31.12.2026).');
      step(15, 'Ersparnis = Kosten heute ____________ − Kosten neu ____________ = ____________ €/Jahr  (÷ 12 = ________ €/Monat)');
      step(16, 'Förderung KfW 458 = förderfähige Kosten ____________ × (30 % + Klima ____ % + Einkommen ____ %, max. 70 % bzw. 80 %) = ____________ €', '1. WE max. 28.000 € (ab 1.2.2027: 27.250 €), WE 2–6 je 15.000 €, ab 7. WE je 8.000 €. Klimabonus 16 %, ab 1.2.2027 12 %. Einkommen ≤30k 40 %, ≤40k 30 %, ≤50k 10 % (+10k mit Kind).');
      step(17, 'Investition = PV ____________ + WP ____________ − Förderung ____________ + Sonstiges ________ = ____________ €');
      step(18, '[ ] Opportunitätskosten: neue Gas-/Ölheizung ____________ € in Jahr ____  ->  Mehrinvestition = Investition − ____________ = ____________ €');
      step(19, 'Amortisation = (Mehr-)Investition ____________ ÷ Ersparnis ____________ = ________ Jahre (ohne Preissteigerung)');
      step(20, 'Vorteil 20 Jahre = Ersparnis × 20 ____________ (konstant) · × 29,8 ____________ (+4 %) · × 36,8 ____________ (+6 %) − Investition');
      step(21, 'Kredit: Rate = Betrag ____________ × i ÷ (1 − (1 + i)^−n) = ________ €/Monat  (i = Zins ÷ 12, n = Monate)  vs. Ersparnis ________ €/Monat');
    }

    if (!blank) {
      y += 4;
      const m = []; SCHEMA.forEach(s => s.f.forEach(f => { if (REQ(f, d) && VIS(f, d)) { const ok = f.t === 'photo' ? photos.some(p => p.field === f.k) : f.t === 'rows' ? (d[f.k] || []).some(r => r && Object.entries(r).some(([k, v]) => k !== 'jahr' && String(v).trim())) : f.t === 'multi' ? (d[f.k] || []).length : f.t === 'check' || f.t === 'sig' ? !!d[f.k] : String(d[f.k] ?? '').trim() !== ''; if (!ok) m.push(f.l); } }));
      if (m.length) { need(14); font(11, 'bold'); doc.text(T('Offene Pflichtpunkte für den Ersttermin'), M, y + 5); y += 8; const l = wrap(`Noch offen (${m.length}): ` + m.join(' · '), CW - 6, 8.5); need(l.length * 3.8 + 6); doc.setFillColor(255, 246, 217); doc.rect(M, y, CW, l.length * 3.8 + 4, 'F'); font(8.5, 'normal', RED); doc.text(l, M + 3, y + 4); y += l.length * 3.8 + 7; }
      else { font(9, 'bold', [31, 122, 77]); doc.text(T('Alle Pflichtangaben und Pflichtfotos des Ersttermins sind erfasst.'), M, y + 3); y += 8; }
    }
    // Foto-Anhang
    if (!blank && photos.length) {
      page(); font(15, 'bold'); doc.text(T('Fotodokumentation'), M, y + 5); y += 10;
      const order = []; SCHEMA.forEach(s => s.f.forEach(f => { if (f.t === 'photo') order.push(f); }));
      for (const f of order) {
        const ps = photos.filter(p => p.field === f.k); if (!ps.length) continue;
        need(12); font(10, 'bold', BLUE); doc.text(T(f.l), M, y + 4); y += 7;
        let col = 0; const cw = (CW - 6) / 2;
        for (const p of ps) {
          const ar = (p.h && p.w) ? p.h / p.w : 0.75; const w = cw, h = Math.min(w * ar, 85), ww = h / ar;
          if (col === 0) need(h + 8);
          const x = M + col * (cw + 6);
          try { doc.addImage(await b64(p.blob), 'JPEG', x, y, Math.min(ww, w), h); } catch (e) { }
          font(7, 'normal', GREY); doc.text(T(new Date(p.ts).toLocaleString('de-DE')), x, y + h + 3.5);
          if (col === 1) { y += h + 7; col = 0; } else { col = 1; doc._lastH = h; }
        }
        if (col === 1) y += (doc._lastH || 60) + 7;
      }
    }

    // Fußzeile
    const np = doc.internal.getNumberOfPages();
    for (let i = 1; i <= np; i++) {
      doc.setPage(i); doc.setDrawColor(...LINE); doc.setLineWidth(0.2); doc.line(M, H - 11, W - M, H - 11);
      font(7.5, 'normal', GREY); doc.text(T('Holst ESM · Energiesystem Makler' + (blank ? '' : ' · Vertraulich, enthält personenbezogene Daten')), M, H - 7);
      doc.text(`Seite ${i} / ${np}`, W - M, H - 7, { align: 'right' });
    }
    return doc;
  }
  window.PDF = { build };
})();
