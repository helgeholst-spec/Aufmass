/* Holst ESM – Rechenkern (korrigierte Fassung des PV-Rechners).
   Alle Preise brutto. Kein ×1,19 mehr. */
(function () {
  const DEF = {
    pvErtragSued: 950,      // kWh/kWp, Süd ca. 35°, Mitteldeutschland
    pr: 0.85,               // Performance Ratio für Ertrag aus Einstrahlung
    modulB: 1.134, modulH: 1.762, randM: 0.5,
    gtz: 3700,              // Gradtagzahl 20/15 langjährig (Kd), für Witterungsbereinigung
    hgt: 2400,              // Heizgradtage 15/15 langjährig (Kd), für Heizlast
    thetaE: -12,            // Normaußentemperatur °C
    vbh: 2000,              // Vollbenutzungsstunden Heizung
    wwProPerson: 700,       // kWh Nutzwärme Warmwasser je Person und Jahr
    jazWW: 2.8,
    evKwh100: 18,
    einsp10: 7.70, einsp40: 6.66, // ct/kWh Teileinspeisung, IBN 1.8.–31.12.2026
    dynPreis: 28,           // ct/kWh Ø dyn. Tarif brutto inkl. Netzentgelt & Steuern
    stg_strom: 3, stg_fossil: 5, stg_kraftstoff: 3, // %/Jahr
    wartung_wp: 150, wartung_pv: 100,
    degr: 0.5, jahre: 20,
    akkuEta: 0.92,
    omKey: ''
  };
  const H = {
    'Gas': { u: 'kWh', p: 'ct/kWh', f: 1, eta: 0.9 },
    'Öl': { u: 'Liter', p: '€/Liter', f: 10, eta: 0.85 },
    'Flüssiggas': { u: 'Liter', p: '€/Liter', f: 6.6, eta: 0.9 },
    'Pellets': { u: 'kg', p: '€/kg', f: 4.8, eta: 0.85 },
    'Scheitholz': { u: 'Raummeter', p: '€/rm', f: 1700, eta: 0.7 },
    'Nachtspeicher / Strom direkt': { u: 'kWh', p: 'ct/kWh', f: 1, eta: 1 },
    'Wärmepumpe': { u: 'kWh Strom', p: 'ct/kWh', f: 1, eta: 1, jaz: 3 },
    'Fernwärme': { u: 'kWh', p: 'ct/kWh', f: 1, eta: 0.98 }
  };
  const ETA_ART = { 'Brennwert': 0.92, 'Niedertemperatur': 0.85, 'Konstanttemperatur': 0.75, 'Kombitherme': 0.85 };
  const centPreis = t => ['Gas', 'Nachtspeicher / Strom direkt', 'Wärmepumpe', 'Fernwärme'].includes(t);
  const ORI_F = { S: 1, SO: 0.95, SW: 0.95, O: 0.85, W: 0.85, NO: 0.68, NW: 0.68, N: 0.6 };
  const ORI_AZ = { S: 0, SO: -45, SW: 45, O: -90, W: 90, NO: -135, NW: 135, N: 180 };
  // Monatsanteile (aus Helges Rechner übernommen, Summe 1)
  const PV_M = [.02, .031, .08, .138, .142, .146, .146, .124, .093, .04, .026, .014];
  const HZ_M = [.17, .15, .13, .08, .04, .013, .013, .013, .031, .08, .12, .16];
  const DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const DAYLEN = [8.2, 9.8, 11.8, 13.7, 15.4, 16.3, 15.9, 14.4, 12.5, 10.5, 8.7, 7.8];
  const H0 = [.6, .5, .45, .45, .45, .5, .7, .95, 1, .95, .95, 1, 1.1, 1, .9, .9, 1, 1.2, 1.45, 1.5, 1.4, 1.25, 1, .8];
  const H0_M = [1.12, 1.08, 1.03, .97, .93, .9, .9, .92, .95, 1.02, 1.08, 1.12];
  const WP_H = [1.1, 1.1, 1.1, 1.1, 1.15, 1.2, 1.25, 1.2, 1, .95, .9, .85, .85, .85, .85, .9, .95, 1, 1.05, 1.05, 1.05, 1.05, 1.1, 1.1];

  const n = v => { const x = parseFloat(String(v ?? '').replace(',', '.')); return isFinite(x) ? x : 0; };
  const avg = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0;

  function heizEinheit(t) { return (H[t] || {}).u || ''; }
  function heizPreisEinheit(t) { return (H[t] || {}).p || ''; }

  function jahresWerte(rows, key) {
    return (rows || []).filter(r => r && n(r[key]) > 0).map(r => ({ jahr: n(r.jahr), v: n(r[key]), eur: n(r.eur) }));
  }

  // KfW 458 seit 21.07.2026 (Angaben ohne Gewähr)
  function kfw(d, inv, S) {
    const we = Math.max(1, n(d.we) || 1), self = Math.min(we, Math.max(0, n(d.we_selbst) || (d.eigentuemer === 'Ja' ? 1 : 0)));
    const dt = d.antrag_datum ? new Date(d.antrag_datum + 'T12:00') : new Date();
    const y = dt.getFullYear(), m = dt.getMonth() + 1;
    // erste WE: 28.000 bis 31.1.2027, danach halbjährlich −750 bis 22.000
    let erste = 28000;
    if (dt >= new Date('2027-02-01')) { const steps = (y - 2027) * 2 + (m >= 8 ? 2 : 1); erste = Math.max(22000, 28000 - 750 * steps); }
    const kmax = erste + 15000 * Math.min(we - 1, 5) + 8000 * Math.max(we - 6, 0);
    const ff = Math.min(inv, kmax);
    let klima = 0;
    const alter = n(d.heiz_baujahr) ? new Date().getFullYear() - n(d.heiz_baujahr) : 0;
    const t = d.heiz_traeger;
    const qual = ['Öl', 'Nachtspeicher / Strom direkt'].includes(t) || (['Gas', 'Flüssiggas', 'Pellets', 'Scheitholz'].includes(t) && alter >= 20);
    if (qual && self > 0) {
      const tbl = [['2027-02-01', 16], ['2027-08-01', 12], ['2028-02-01', 8], ['2028-08-01', 4]];
      klima = 0; for (const [b, p] of tbl) if (dt < new Date(b)) { klima = p; break; }
    }
    const kind = d.kind_u18 === 'Ja' ? 10000 : 0;
    const ek = { 'bis 30.000 €': 30000, 'bis 40.000 €': 40000, 'bis 50.000 €': 50000, 'bis 60.000 €': 60000, 'über 60.000 €': 1e9 }[d.einkommen] ?? 1e9;
    let eink = 0;
    if (self > 0) { if (ek <= 30000 + kind) eink = 40; else if (ek <= 40000 + kind) eink = 30; else if (ek <= 50000 + kind) eink = 10; }
    const cap = (ek <= 30000) ? 80 : 70;
    const selfShare = ff * self / we, rest = ff - selfShare;
    const satzSelf = Math.min(30 + klima + eink, cap);
    const betrag = selfShare * satzSelf / 100 + rest * 0.30;
    return { kmax, ff, grund: 30, klima, eink, cap, satzSelf, betrag, qual, alter, erste };
  }

  // Stündliche Jahressimulation (8760 h) mit Speicher
  function simulate(o) {
    const { pvKwh, hh, ev, wpHeiz, wpWW, akku, evTag } = o;
    let rnd = 7; const R = () => (rnd = (rnd * 16807) % 2147483647) / 2147483647;
    let imp = 0, exp = 0, soc = 0, thru = 0, pvSum = 0, loadSum = 0;
    const cap = akku * 0.95, pmax = Math.max(2.5, akku * 0.5), eta = Math.sqrt(DEF.akkuEta);
    const hh0 = H0.reduce((a, b) => a + b, 0), wph0 = WP_H.reduce((a, b) => a + b, 0);
    const hm0 = H0_M.reduce((s, f, i) => s + f * DAYS[i], 0);
    const mon = Array.from({ length: 12 }, () => ({ pv: 0, load: 0, imp: 0, exp: 0 }));
    for (let m = 0; m < 12; m++) {
      const dl = DAYLEN[m], rise = 13 - dl / 2;
      const w = []; for (let d = 0; d < DAYS[m]; d++) w.push(0.15 + 1.7 * Math.pow(R(), 1.3));
      const ws = w.reduce((a, b) => a + b, 0);
      const shape = []; let ss = 0;
      for (let h = 0; h < 24; h++) { const x = (h + 0.5 - rise) / dl; const v = x > 0 && x < 1 ? Math.sin(Math.PI * x) ** 1.4 : 0; shape.push(v); ss += v; }
      for (let d = 0; d < DAYS[m]; d++) {
        const pvDay = pvKwh * PV_M[m] * w[d] / ws;
        const hhDay = hh * H0_M[m] / hm0;
        const wpDay = wpHeiz * HZ_M[m] / DAYS[m] + wpWW / 365;
        const evDay = ev / 365;
        for (let h = 0; h < 24; h++) {
          const pv = ss ? pvDay * shape[h] / ss : 0;
          let load = hhDay * H0[h] / hh0 + wpDay * WP_H[h] / wph0;
          if (evTag) { if (h >= 10 && h < 16) load += evDay / 6; } else if (h >= 18 && h < 22) load += evDay / 4;
          let net = pv - load;
          if (net > 0) { const c = Math.min(net, pmax, (cap - soc) / eta); soc += c * eta; thru += c; net -= c; exp += net; mon[m].exp += net; }
          else { const need = -net; const dch = Math.min(need, pmax, soc * eta); soc -= dch / eta; const g = need - dch; imp += g; mon[m].imp += g; }
          pvSum += pv; loadSum += load; mon[m].pv += pv; mon[m].load += load;
        }
      }
    }
    const ev_ = pvSum - exp;
    return { pv: pvSum, load: loadSum, imp, exp, eigen: ev_, autarkie: loadSum ? 1 - imp / loadSum : 0, eigenquote: pvSum ? ev_ / pvSum : 0, zyklen: akku ? thru / akku : 0, mon };
  }

  function run(d, S, wetter) {
    S = Object.assign({}, DEF, S || {});
    const R = { hinweise: [] };
    const t = d.heiz_traeger || '';
    const ht = H[t] || { f: 1, eta: 0.9, u: '' };
    // Strom
    const sj = jahresWerte(d.strom_jahre, 'kwh');
    R.stromJahre = sj;
    R.strom = avg(sj.map(x => x.v));
    const ap = n(d.strom_ap) / 100, gp = n(d.strom_gp) * 12;
    // Heizung
    const hj = jahresWerte(d.heiz_jahre, 'menge');
    R.heizJahre = hj;
    let menge = avg(hj.map(x => x.v));
    R.heizMengeRoh = menge;
    if (wetter && wetter.gtzMean && hj.length) {
      const b = hj.filter(x => wetter.gtz[x.jahr]).map(x => x.v * wetter.gtzMean / wetter.gtz[x.jahr]);
      if (b.length) { menge = avg(b); R.bereinigt = true; }
    }
    R.heizMenge = menge;
    const endkwh = menge * ht.f;
    let eta = n(d.heiz_eta) / 100 || ETA_ART[d.heiz_art] || ht.eta;
    if (!n(d.heiz_eta) && !ETA_ART[d.heiz_art] && ['Gas', 'Öl'].includes(t) && n(d.heiz_baujahr)) eta = n(d.heiz_baujahr) >= 2000 ? 0.9 : n(d.heiz_baujahr) >= 1985 ? 0.84 : 0.78;
    if (t === 'Wärmepumpe') eta = ht.jaz;
    R.eta = eta;
    const holz = n(d.zusatzheiz) * 1700 * 0.7;
    const qNutz = endkwh * eta + holz;
    const pers = Math.max(1, n(d.personen) || 2);
    const qWW = d.heiz_ww === 'Ja' ? Math.min(pers * S.wwProPerson, qNutz * 0.3) : 0;
    const qHeiz = Math.max(0, qNutz - qWW);
    Object.assign(R, { endkwh, qNutz, qWW, qHeiz });
    const hp = centPreis(t) ? n(d.heiz_preis) / 100 : n(d.heiz_preis);
    const heizKosten = menge * hp + n(d.heiz_gp);
    R.heizKostenCalc = heizKosten;
    const heizEur = avg(hj.filter(x => x.eur > 0).map(x => x.eur));
    R.heizKosten = hp ? heizKosten : heizEur;
    const stromEur = avg(sj.filter(x => x.eur > 0).map(x => x.eur));
    R.stromKosten = ap ? R.strom * ap + gp : stromEur;
    const fuelL = n(d.auto_km) * n(d.auto_verbrauch) / 100;
    R.kraftstoff = fuelL * n(d.kraftstoffpreis);
    const evNeu = d.eauto_geplant === 'Ja' ? (n(d.eauto_km) || n(d.auto_km)) * S.evKwh100 / 100 : 0;
    R.evNeu = evNeu;
    const wartFossil = ['Gas', 'Öl', 'Flüssiggas', 'Pellets', 'Scheitholz'].includes(t) ? (d.wartung_heute === undefined || d.wartung_heute === '' ? 250 : n(d.wartung_heute)) : 0;
    R.kostenHeute = R.stromKosten + R.heizKosten + R.kraftstoff + wartFossil;
    const f20 = p => { let s = 0; for (let i = 0; i < 20; i++) s += Math.pow(1 + p / 100, i); return s; };
    R.k20 = { p0: R.kostenHeute * 20, p4: R.kostenHeute * f20(4), p6: R.kostenHeute * f20(6) };

    // Heizlast
    const gtz = (wetter && wetter.gtzMean) || S.gtz;
    const hgt = (wetter && wetter.hgtMean) || S.hgt;
    const thE = (d.theta_e !== undefined && String(d.theta_e).trim() !== '') ? n(d.theta_e) : S.thetaE;
    R.gtz = gtz; R.hgt = hgt; R.thetaE = thE;
    // Wärmeverlust-Koeffizient aus Verbrauch über Heizgradtage 15/15 (Heizgrenze berücksichtigt Fremdwärme),
    // Normheizlast ohne Fremdwärme bei 20 °C innen
    R.hlGT = qHeiz ? qHeiz / (hgt * 24) * (20 - thE) : 0;
    R.hlVBH = qHeiz ? qHeiz / S.vbh : 0;
    const bj = n(d.baujahr), wf = n(d.wohnflaeche);
    let spez = !bj ? 90 : bj < 1949 ? 120 : bj < 1978 ? 100 : bj < 1995 ? 75 : bj < 2002 ? 60 : bj < 2016 ? 45 : 30;
    const gut = s => s && !['Nein', 'bis 3 cm', 'unbekannt'].includes(s);
    let red = 0; if (gut(d.daemm_fassade)) red += .2; if (gut(d.daemm_dach)) red += .12; if (gut(d.daemm_keller)) red += .06;
    if (d.fenster === 'Dreifach-Wärmeschutz') red += .12; else if (d.fenster === 'Zweifach-Wärmeschutz') red += .06;
    if (bj && bj < 1995) spez = Math.max(40, spez * (1 - red));
    R.spezFl = spez; R.hlFl = wf ? wf * spez / 1000 : 0;
    R.heizlast = R.hlGT || R.hlFl;
    R.hlWm2 = wf && R.heizlast ? R.heizlast * 1000 / wf : 0;
    if (R.hlGT && R.hlFl) {
      const r = R.hlGT / R.hlFl;
      R.hlPlaus = r < 0.45 ? 'Der Verbrauch ist deutlich niedriger, als der Gebäudetyp erwarten lässt (Teilbeheizung, Zusatzheizung, sparsames Heizen?). Die verbrauchsbasierte Heizlast ist meist realistischer als Tabellenwerte.' : r > 1.3 ? 'Verbrauch deutlich höher als Gebäudetyp erwarten lässt (Angaben, Wirkungsgrad, Warmwasser prüfen).' : 'Verbrauch und Gebäudetyp passen zusammen. Tabellenwerte liegen erfahrungsgemäß eher zu hoch.';
    }
    const sperr = n(d.wp_sperrzeit);
    R.wpEmpf = R.heizlast ? R.heizlast * 24 / (24 - Math.min(sperr, 8)) + (d.heiz_ww === 'Ja' ? 0.25 * pers : 0) : 0;
    // WP-Strom
    const vl = n(d.vorlauf);
    let jaz = n(d.jaz);
    if (!jaz) jaz = vl ? (vl <= 35 ? 4.0 : vl <= 45 ? 3.5 : vl <= 55 ? 3.0 : 2.6) : d.verteilung === 'Fußbodenheizung' ? 4.0 : (d.verteilung || '').includes('Fußboden') ? 3.6 : 3.2;
    R.jaz = jaz;
    const wpPlan = !!(d.projekt !== 'PV-Anlage' && (d.projekt || d.wp_geplant !== 'Nein') && t !== 'Wärmepumpe' && qNutz > 0);
    R.wpPlan = wpPlan;
    const wpHeizEl = wpPlan ? qHeiz / jaz : 0, wpWWEl = wpPlan ? qWW / S.jazWW : 0;
    R.wpStrom = wpHeizEl + wpWWEl;
    if (t === 'Wärmepumpe' || t === 'Nachtspeicher / Strom direkt') R.hinweise.push('Heizstrom läuft bereits über einen Stromzähler. Er ist in „Heizung“ erfasst, nicht im Haushaltsstrom.');

    // PV
    const wp_ = n(d.pv_modul_wp) || 450;
    const flaechen = (d.dachflaechen || []).filter(r => r && (r.ori || n(r.br)));
    R.dachMax = flaechen.reduce((s, r) => {
      const br = n(r.br) - S.randM, tf = n(r.tf) - S.randM;
      if (br <= 0 || tf <= 0) return s;
      const a = Math.floor(br / S.modulB) * Math.floor(tf / S.modulH), b = Math.floor(br / S.modulH) * Math.floor(tf / S.modulB);
      return s + Math.max(a, b);
    }, 0);
    const spezErtrag = r => {
      const o = r.ori || 'S';
      if (wetter && wetter.gti) { const g = wetter.gti[o + '|' + (n(r.neig) || 35)]; if (g) return g * S.pr; }
      const neig = n(r.neig) || 35;
      const tilt = o === 'S' ? 1 - Math.abs(neig - 35) * 0.003 : 1 - Math.abs(neig - 20) * 0.003;
      return S.pvErtragSued * (ORI_F[o] || 0.85) * tilt;
    };
    let modSum = flaechen.reduce((s, r) => s + n(r.mod), 0);
    const nMod = d.projekt === 'Wärmepumpe' ? 0 : (n(d.pv_module) || modSum);
    let ertrag = 0;
    if (!nMod) ertrag = 0;
    else if (modSum && nMod === modSum) flaechen.forEach(r => ertrag += n(r.mod) * wp_ / 1000 * spezErtrag(r));
    else ertrag = nMod * wp_ / 1000 * spezErtrag(flaechen[0] || { ori: 'S', neig: 35 });
    R.kwp = nMod * wp_ / 1000; R.pvErtrag = ertrag; R.spezErtrag = R.kwp ? ertrag / R.kwp : spezErtrag(flaechen[0] || { ori: 'S' });
    R.ertragQuelle = wetter && wetter.gti ? 'Wetterdaten (Einstrahlung × PR)' : 'Ausrichtungstabelle';
    // Bedarf & Dimensionierung
    const hh = R.strom - (t === 'Wärmepumpe' || t === 'Nachtspeicher / Strom direkt' ? 0 : 0);
    R.bedarfOhneWP = hh + evNeu; R.bedarfMitWP = hh + evNeu + R.wpStrom;
    const se = R.spezErtrag || 900;
    R.kwpBedarfOhne = R.bedarfOhneWP / se; R.kwpBedarfMit = R.bedarfMitWP / se;
    R.modBedarfOhne = Math.ceil(R.kwpBedarfOhne * 1000 / wp_); R.modBedarfMit = Math.ceil(R.kwpBedarfMit * 1000 / wp_);
    R.akkuFaustOhne = R.bedarfOhneWP / 365 * 0.6;
    R.akkuFaustMit = (R.bedarfOhneWP / 365 + wpHeizEl / 180 * 0.5) * 0.6 + wpWWEl / 365 * 0.6;
    const akku = n(d.speicher_kwh);
    // Szenarien
    const einsp = R.kwp <= 10 ? S.einsp10 : (10 * S.einsp10 + (R.kwp - 10) * S.einsp40) / R.kwp;
    R.einspSatz = einsp;
    const evTag = d.pv_laden === 'Ja';
    const sz = [];
    const heute = { id: 'heute', name: 'Heute (Ist)', strom: R.stromKosten, heiz: R.heizKosten, kraft: R.kraftstoff, wart: wartFossil, einsp: 0, imp: R.strom, inv: 0 };
    heute.summe = heute.strom + heute.heiz + heute.kraft + heute.wart;
    sz.push(heute);
    const mk = (id, name, withPV, withWP, dyn) => {
      const load = hh + evNeu + (withWP ? R.wpStrom : 0);
      let sim = null, imp = load, exp = 0;
      if (withPV && ertrag > 0) { sim = simulate({ pvKwh: ertrag, hh, ev: evNeu, wpHeiz: withWP ? wpHeizEl : 0, wpWW: withWP ? wpWWEl : 0, akku, evTag }); imp = sim.imp; exp = sim.exp; }
      const pImp = dyn ? S.dynPreis / 100 : ap;
      const o = { id, name, sim, imp, exp, load };
      o.strom = imp * pImp + gp;
      o.heiz = withWP ? 0 : R.heizKosten;
      o.kraft = evNeu > 0 ? 0 : R.kraftstoff;
      o.wart = (withWP ? S.wartung_wp : wartFossil) + (withPV ? S.wartung_pv : 0);
      o.einsp = exp * einsp / 100;
      o.summe = o.strom + o.heiz + o.kraft + o.wart - o.einsp;
      return o;
    };
    if (R.kwp > 0) sz.push(mk('pv', 'PV + Speicher, Heizung bleibt', true, false, false));
    if (wpPlan) sz.push(mk('wp', 'Nur Wärmepumpe', false, true, false));
    if (wpPlan && R.kwp > 0) sz.push(mk('pvwp', 'PV + Speicher + Wärmepumpe', true, true, false));
    if (wpPlan && R.kwp > 0) sz.push(mk('pvwpdyn', 'PV + Speicher + WP + dyn. Tarif', true, true, true));
    // Investitionen & Förderung
    const pPV = n(d.preis_pv), pWP = n(d.preis_wp), pS = n(d.preis_sonst);
    R.kfw = wpPlan && pWP ? kfw(d, pWP, S) : null;
    const wpNetto = pWP - (R.kfw ? R.kfw.betrag : 0);
    const oppOn = !!d.opp_aktiv && wpPlan, oppP = n(d.opp_preis) || 14000;
    let oppJ = n(d.opp_jahr);
    if (!oppJ) oppJ = Math.max(1, 26 - (R.kfw ? R.kfw.alter : 0) || 1);
    R.opp = { on: oppOn, preis: oppP, jahr: Math.min(oppJ, 20) };
    sz.forEach(s => {
      s.inv = (['pv', 'pvwp', 'pvwpdyn'].includes(s.id) ? pPV : 0) + (['wp', 'pvwp', 'pvwpdyn'].includes(s.id) ? wpNetto : 0) + (s.id !== 'heute' ? pS : 0);
      s.ersparnis = heute.summe - s.summe;
      // 20-Jahres-Verlauf
      let kum = 0, kumH = 0, amort = null; s.verlauf = [];
      for (let y = 1; y <= S.jahre; y++) {
        const fS = Math.pow(1 + S.stg_strom / 100, y - 1), fF = Math.pow(1 + S.stg_fossil / 100, y - 1), fK = Math.pow(1 + S.stg_kraftstoff / 100, y - 1);
        const deg = Math.pow(1 - S.degr / 100, y - 1);
        const hY = heute.strom * fS + heute.heiz * fF + heute.kraft * fK + heute.wart + (oppOn && y === R.opp.jahr ? oppP : 0);
        let cY;
        if (s.id === 'heute') cY = hY;
        else {
          const lossImp = s.sim ? (s.sim.eigen * (1 - deg)) : 0;
          const pImp = (s.id === 'pvwpdyn' ? S.dynPreis / 100 : ap) * fS;
          cY = (s.imp + lossImp) * pImp + gp * fS + s.heiz * fF + s.kraft * fK + s.wart - s.exp * deg * einsp / 100;
          if (oppOn && s.heiz > 0 && y === R.opp.jahr) cY += oppP;
        }
        const savPrev = kumH - kum;
        kumH += hY; kum += cY;
        const sav = kumH - kum;
        s.verlauf.push({ y, kosten: kum + s.inv, heute: kumH });
        if (amort === null && s.id !== 'heute' && s.inv > 0 && sav >= s.inv) amort = (y - 1) + (s.inv - savPrev) / Math.max(1e-6, sav - savPrev);
      }
      s.amort = amort;
      s.ersparnis20 = kumH - kum - s.inv;
    });
    R.sz = sz;
    // Finanzierung
    const fk = n(d.fk_betrag);
    if (fk > 0) {
      const q = n(d.fk_zins) / 100 / 12, nn = (n(d.fk_jahre) || 15) * 12;
      R.rate = q ? fk * q / (1 - Math.pow(1 + q, -nn)) : fk / nn;
      R.rateJahre = nn / 12;
    }
    // Plausibilität Wetter
    if (wetter && wetter.gtzMean) {
      R.plaus = hj.map(x => {
        const g = wetter.gtz[x.jahr];
        if (!g) return { jahr: x.jahr, v: x.v };
        const ber = x.v * wetter.gtzMean / g;
        return { jahr: x.jahr, v: x.v, gtz: g, proGtz: x.v * ht.f / g, ber };
      });
      const bs = R.plaus.filter(p => p.ber).map(p => p.ber);
      if (bs.length) { const m = avg(bs); R.plaus.forEach(p => { if (p.ber) p.abw = p.ber / m - 1; }); }
      if (R.hlFl) R.erwartetFl = (R.hlFl / (20 - thE) * hgt * 24 + qWW) / eta / ht.f;
    }
    if (R.stromJahre.length > 1) { const m = R.strom; R.stromJahre.forEach(x => x.abw = x.v / m - 1); }
    return R;
  }

  window.CALC = { DEF, H, ORI_AZ, run, simulate, kfw, heizEinheit, heizPreisEinheit, n };
})();
