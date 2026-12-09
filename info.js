/* Holst ESM – Info-Fenster mit Vergleichsskizzen (offline, eigene SVG-Zeichnungen).
   Grundlage: Partnerunterlage „Benötigt der Kunde einen neuen Zählerschrank oder reicht eine Unterverteilung“,
   VDE FNN Hinweis „Zählerplätze in Bestandsanlagen“ (09/2023), Partnerunterlage „Nicht geeignete Dächer für Photovoltaik“. */
(function () {
  const G = '#2e7d32', R = '#c62828', Y = '#e0a800', INK = '#16263a', MUT = '#6b7a8c', LN = '#9aa5b1';
  const tag = (ok, txt) => `<div class="sk-tag" style="background:${ok === 1 ? G : ok === 0 ? R : Y}">${ok === 1 ? '✓' : ok === 0 ? '✗' : '?'} ${txt}</div>`;
  const svg = (w, h, body) => `<svg viewBox="0 0 ${w} ${h}" role="img" xmlns="http://www.w3.org/2000/svg" font-family="-apple-system,Segoe UI,sans-serif">${body}</svg>`;
  const t = (x, y, s, o = {}) => `<text x="${x}" y="${y}" font-size="${o.fs || 9}" fill="${o.c || INK}" text-anchor="${o.a || 'middle'}" font-weight="${o.b ? 700 : 400}">${s}</text>`;
  const r = (x, y, w, h, o = {}) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${o.rx || 2}" fill="${o.f || 'none'}" stroke="${o.s || LN}" stroke-width="${o.sw || 1}" ${o.d ? 'stroke-dasharray="4 3"' : ''}/>`;
  // Zähler: modern (eHZ, Display) oder Ferraris (Drehscheibe)
  const meter = (cx, cy, ferraris) => ferraris
    ? r(cx - 26, cy - 34, 52, 68, { f: '#eef1f4', s: INK }) + r(cx - 18, cy - 24, 36, 12, { f: '#fff', s: MUT }) + t(cx, cy - 15, '0 4 7 1 2', { fs: 7 }) + `<ellipse cx="${cx}" cy="${cy + 6}" rx="16" ry="4" fill="#c9ced6" stroke="${MUT}"/>` + `<rect x="${cx - 3}" y="${cy + 3}" width="6" height="6" fill="${R}"/>` + t(cx, cy + 26, 'Drehscheibe', { fs: 6.5, c: MUT })
    : r(cx - 22, cy - 30, 44, 60, { f: '#f4f6f8', s: INK }) + r(cx - 16, cy - 20, 32, 12, { f: '#dff0e0', s: MUT }) + t(cx, cy - 11, '1.8.0', { fs: 7 }) + `<circle cx="${cx}" cy="${cy + 8}" r="3" fill="${MUT}"/>` + t(cx, cy + 22, 'digital', { fs: 6.5, c: MUT });
  const breakers = (x, y, n) => Array.from({ length: n }, (_, i) => r(x + i * 9, y, 7, 18, { f: '#fff', s: MUT, rx: 1 }) + `<rect x="${x + i * 9 + 2}" y="${y + 4}" width="3" height="6" fill="${INK}"/>`).join('');
  const dim = (x, y1, y2, s) => `<line x1="${x}" y1="${y1}" x2="${x}" y2="${y2}" stroke="${MUT}" stroke-width=".8"/><line x1="${x - 3}" y1="${y1}" x2="${x + 3}" y2="${y1}" stroke="${MUT}"/><line x1="${x - 3}" y1="${y2}" x2="${x + 3}" y2="${y2}" stroke="${MUT}"/>` + `<text x="${x - 4}" y="${(y1 + y2) / 2 + 3}" font-size="7" fill="${MUT}" text-anchor="end">${s}</text>`;

  // A: Zählerschrank nach aktueller TAB / VDE-AR-N 4100
  const skA = svg(260, 330,
    r(30, 10, 210, 310, { s: INK, sw: 2, f: '#fbfcfd' }) +
    // linke Spalte Zählerplatz
    r(38, 18, 95, 66, { d: 1, s: G, sw: 1.5, f: '#eef8ef' }) + t(85, 44, 'Freies Feld', { b: 1, c: G }) + t(85, 56, '30 cm oberhalb', { fs: 8, c: G }) + t(85, 67, 'des Zählers', { fs: 8, c: G }) +
    r(38, 88, 95, 100, { f: '#fff' }) + meter(85, 138, false) + t(85, 184, 'Zählerfeld 45 cm', { fs: 7.5, c: MUT }) +
    r(38, 192, 95, 40, { f: '#fff' }) + r(44, 200, 44, 24, { f: '#fff3c4', s: INK }) + t(66, 215, 'SLS', { b: 1 }) + `<rect x="54" y="204" width="24" height="4" fill="${INK}"/>` +
    r(92, 200, 36, 24, { f: '#e3f2e5', s: INK }) + t(110, 210, 'ÜSS', { b: 1, fs: 8 }) + `<rect x="98" y="214" width="6" height="5" fill="${G}"/><rect x="107" y="214" width="6" height="5" fill="${G}"/><rect x="116" y="214" width="6" height="5" fill="${G}"/>` +
    r(38, 236, 95, 76, { d: 1, s: G, sw: 1.5, f: '#eef8ef' }) + t(85, 266, 'APZ-Feld oder', { b: 1, c: G }) + t(85, 279, '30 cm freies Feld', { fs: 8, c: G }) + t(85, 296, '(Kommunikation)', { fs: 7, c: MUT }) +
    // rechte Spalte Verteiler
    r(140, 18, 92, 294, { f: '#fff' }) + t(186, 32, 'Verteilerfeld', { fs: 8, c: MUT }) +
    [44, 80, 116, 152, 188].map(y => `<line x1="146" y1="${y + 9}" x2="226" y2="${y + 9}" stroke="${LN}" stroke-width="3"/>` + breakers(148, y, 8)).join('') +
    dim(26, 18, 84, '30') + dim(26, 88, 188, '45') + dim(26, 236, 312, '30'));

  // B: älterer Zählerschrank DIN 43870 (1977–ca. 2016), unten nur 15 cm
  const skB = svg(200, 340,
    r(40, 10, 120, 310, { s: INK, sw: 2, f: '#fbfcfd' }) +
    r(48, 18, 104, 40, { f: '#e8ebef' }) + t(100, 36, 'Abdeckung oben', { fs: 8, c: MUT }) + t(100, 48, 'plombiert', { fs: 7, c: MUT }) +
    r(48, 62, 104, 110, { f: '#fff' }) + meter(100, 116, true) +
    r(48, 176, 104, 34, { f: '#fde9e9', s: R, sw: 1.5 }) + t(100, 190, 'Abdeckung unten', { fs: 8, c: R, b: 1 }) + t(100, 202, 'nur 15 cm', { fs: 8, c: R }) +
    r(48, 214, 104, 98, { f: '#fff' }) + t(100, 228, 'Schraubsicherungen', { fs: 7.5, c: MUT }) +
    [0, 1, 2].map(i => `<circle cx="${72 + i * 28}" cy="${252}" r="9" fill="#e8ebef" stroke="${INK}"/><circle cx="${72 + i * 28}" cy="252" r="3" fill="${R}"/>`).join('') +
    breakers(64, 278, 8) +
    t(100, 334, 'kein SLS, kein freies Feld', { fs: 8, c: R, b: 1 }));

  // C: offene Zählertafel / Holzschrank (DIN 43853, ab 1961)
  const skC = svg(200, 330,
    `<rect x="30" y="20" width="140" height="290" rx="4" fill="#c79a63" stroke="#7a5530" stroke-width="2"/>` +
    [60, 110, 160, 210, 260].map(y => `<path d="M34 ${y} q 40 -6 66 0 t 66 0" stroke="#a9783f" fill="none"/>`).join('') +
    meter(100, 90, true) +
    [0, 1, 2].map(i => `<circle cx="${66 + i * 34}" cy="${178}" r="11" fill="#f1f1f1" stroke="${INK}"/><circle cx="${66 + i * 34}" cy="178" r="4" fill="${Y}"/>`).join('') +
    `<path d="M66 191 v40 M100 191 v50 M134 191 v40" stroke="${INK}" stroke-width="1.5" fill="none"/>` +
    `<path d="M100 36 v20" stroke="${INK}" stroke-width="2"/>` + t(100, 290, 'Holz, offen, kein Schrank', { fs: 8, c: '#fff', b: 1 }));

  // D: einzeln hängende Zähler
  const skD = svg(200, 330,
    `<rect x="10" y="10" width="180" height="310" fill="#f3efe8"/>` + [60, 120, 180, 240, 300].map(y => `<line x1="10" y1="${y}" x2="190" y2="${y}" stroke="#e0d8ca"/>`).join('') +
    meter(70, 110, true) + meter(140, 150, false) +
    `<path d="M70 30 V76 M140 30 V120 M70 144 V200 M140 180 V230" stroke="${INK}" stroke-width="1.6" fill="none"/>` +
    r(52, 200, 36, 30, { f: '#fff', s: INK }) + t(70, 219, 'Sich.', { fs: 7.5 }) + r(122, 230, 36, 30, { f: '#fff', s: INK }) + t(140, 249, 'Sich.', { fs: 7.5 }) +
    t(100, 300, 'Zähler einzeln an der Wand', { fs: 8, c: R, b: 1 }));

  const cards = [
    [skA, tag(1, 'Unterverteilung reicht'), 'Zählerschrank nach aktueller TAB', 'Geschlossener Schrank mit Tür. Über dem Zähler ein freies Feld (30 cm), unter dem Zähler der breite SLS-Schalter und der Überspannungsschutz, darunter ein APZ-Feld oder ein freies Feld (30 cm). Daneben das Verteilerfeld mit den Sicherungen.'],
    [skB, tag(0, 'meist neuer Zählerschrank'), 'Älterer Zählerschrank (ca. 1977–2016)', 'Schrank mit Abdeckungen über und unter dem Zähler. Ist der Raum unter dem Zähler nur etwa 15 cm hoch, gibt es keinen SLS und kein freies Feld: neuer Zählerschrank. Mit 30 cm Raum oben und unten kann der Elektriker ihn eventuell ertüchtigen.'],
    [skC, tag(0, 'neuer Zählerschrank'), 'Offene Zählertafel oder Holzschrank', 'Zähler und runde Schraubsicherungen auf einer Holz- oder Isolierplatte, oft ohne Tür. Darf bei PV, Wärmepumpe oder Wallbox nicht weiter genutzt werden.'],
    [skD, tag(0, 'neuer Zählerschrank'), 'Einzeln hängende Zähler', 'Zähler hängen einzeln an der Wand, Sicherungen getrennt. Kein Zählerschrank vorhanden.']
  ];
  const zs = `<p class="sk-intro">Vergleichen Sie den Zählerschrank des Kunden mit diesen Skizzen. Zählerschrank nur ansehen, keine plombierten Abdeckungen öffnen. Die endgültige Bewertung macht der Elektriker.</p>
    <div class="sk-grid">${cards.map(c => `<figure class="sk">${c[0]}${c[1]}<figcaption><b>${c[2]}</b>${c[3]}</figcaption></figure>`).join('')}</div>
    <h4>So prüfen Sie in vier Schritten</h4>
    <ol class="sk-steps"><li><b>Bauart:</b> Geschlossener Schrank mit Tür? Holztafel oder einzelne Zähler bedeuten immer einen neuen Zählerschrank.</li>
    <li><b>Freies Feld oben:</b> Über dem Zähler ist ein 30 cm hohes Feld komplett leer (ohne Sicherungen, ohne Geräte).</li>
    <li><b>APZ-Feld unten:</b> Ein Feld mit der Aufschrift „APZ“ oder ein 30 cm hohes, komplett freies Feld.</li>
    <li><b>SLS:</b> Breiter 3-poliger Schalter (Aufdruck „SLS“, meist 35–63 A), direkt unter dem Zähler. Ein normaler Hauptschalter oder Schraubsicherungen zählen nicht.</li></ol>
    <p class="sk-intro">Alle drei Fragen mit Ja: Zählerschrank in Ordnung, es wird nur eine Unterverteilung für die neuen Absicherungen geliefert. Eine Frage mit Nein: neuer Zählerschrank. In beiden Fällen ein Foto machen, wo die Unterverteilung bzw. der neue Schrank hin kann (vor dem Schrank 1,2 m Platz frei halten).</p>
    <h4>Begriffe</h4><dl class="sk-dl"><dt>SLS</dt><dd>Selektiver Hauptleitungsschutzschalter, schützt die Hauptleitung, 3-polig, sitzt unter dem Zähler.</dd><dt>ÜSS</dt><dd>Überspannungsschutz, steckbare Module mit Sichtfenster (grün = in Ordnung).</dd><dt>APZ</dt><dd>Abschlusspunkt Zählerplatz, Feld für Kommunikationstechnik (Smart-Meter-Gateway, Internet).</dd><dt>RfZ</dt><dd>Raum für Zusatzanwendungen, das freie Feld über dem Zähler (z. B. Steuerbox für § 14a).</dd></dl>`;

  // Zählerarten
  const mm = (body, cap) => `<figure class="sk sm">${svg(120, 120, body)}<figcaption>${cap}</figcaption></figure>`;
  const zaehler = `<p class="sk-intro">Den Zähler anhand von Anzeige und Aufdruck einordnen. Zählernummer (beginnt meist mit „1“ + Herstellerkürzel, z. B. 1EMH…, 1ESY…, 1ITF…) und Stand fotografieren.</p><div class="sk-grid">
    ${mm(r(30, 10, 60, 100, { f: '#eef1f4', s: INK }) + r(38, 22, 44, 14, { f: '#fff' }) + t(60, 33, '0 4 7 1 2', { fs: 8 }) + `<ellipse cx="60" cy="62" rx="20" ry="5" fill="#c9ced6" stroke="${MUT}"/><rect x="57" y="58" width="6" height="7" fill="${R}"/>`, '<b>Ferraris</b>Mechanisches Zählwerk mit sich drehender Scheibe. Alt, wird schrittweise gegen digitale Zähler getauscht.')}
    ${mm(r(30, 10, 60, 100, { f: '#f4f6f8', s: INK }) + r(36, 22, 48, 16, { f: '#dff0e0' }) + t(60, 34, '1.8.0  4712', { fs: 7.5 }) + `<circle cx="60" cy="58" r="4" fill="${MUT}"/>` + t(60, 85, 'mME', { fs: 8, c: MUT }), '<b>Digitaler Zähler (mME)</b>Display, keine Scheibe, keine Verbindung nach außen. Infrarot-Schnittstelle, Optische Taste.')}
    ${mm(r(14, 30, 50, 80, { f: '#f4f6f8', s: INK }) + r(19, 42, 40, 14, { f: '#dff0e0' }) + t(39, 52, '1.8.0', { fs: 7 }) + r(70, 10, 38, 50, { f: '#e7eefb', s: INK }) + t(89, 32, 'Gate-', { fs: 7 }) + t(89, 41, 'way', { fs: 7 }) + `<path d="M64 70 H89 V60" stroke="${INK}" fill="none"/>`, '<b>Smart Meter (iMSys)</b>Digitaler Zähler plus Smart-Meter-Gateway (eigenes Kästchen, oft im Feld über dem Zähler).')}
    ${mm(r(30, 10, 60, 100, { f: '#f4f6f8', s: INK }) + r(36, 20, 48, 30, { f: '#dff0e0' }) + t(60, 32, '1.8.0  4712', { fs: 7 }) + t(60, 44, '2.8.0  1890', { fs: 7 }) + t(60, 80, '⇄', { fs: 18, c: G }), '<b>Zweirichtungszähler</b>Zeigt Bezug (1.8.0) und Einspeisung (2.8.0). Bei bestehender PV-Anlage üblich.')}
    ${mm(r(30, 10, 60, 100, { f: '#eef1f4', s: INK }) + r(38, 20, 44, 12, { f: '#fff' }) + t(60, 30, 'HT 0471', { fs: 7.5 }) + r(38, 36, 44, 12, { f: '#fff' }) + t(60, 46, 'NT 0212', { fs: 7.5 }), '<b>Zweitarif HT/NT</b>Zwei Zählwerke (Hoch- und Niedertarif), z. B. für Wärmepumpe oder Nachtspeicher, oft mit Rundsteuerempfänger.')}
    </div>`;

  // Nicht geeignete Dächer
  const dach = `<p class="sk-intro">Laut Partnervorgabe nicht für PV geeignet. Bei Verdacht Fotos machen und den Kunden ehrlich informieren.</p>
    <table class="t sk-t"><tbody>
    <tr><td><b>Asbestdächer</b></td><td>Grau (auch grau-grün, grau-blau, grau-braun), faserige Struktur, Baujahre etwa 1960–1993. Seit 1993 verboten.</td></tr>
    <tr><td><b>Bitumenwellplatten</b></td><td>Weder belastbar noch begehbar, nur auf die Dachlatten genagelt.</td></tr>
    <tr><td><b>Rautenziegel</b></td><td>Kein Platz für Dachhaken, jeder Ziegel verdeckt geschraubt, nicht zerstörungsfrei zu entnehmen.</td></tr>
    <tr><td><b>Prefa auf Dachlatten</b></td><td>Solarhalter braucht Vollschalung.</td></tr>
    <tr><td><b>Blechziegel</b> (z. B. Decra, Icopal, Braas)</td><td>Nicht belastbar und begehbar, sehr hohes Schadensrisiko.</td></tr>
    <tr><td><b>Thermodächer</b></td><td>Aufsparrendämmung ohne Konterlatte (z. B. Maco, Isover): keine zugelassene Befestigung.</td></tr>
    <tr><td><b>Massivdächer</b></td><td>Beton, Porenbeton, Ziegel im Steildach: es braucht eine Holzkonstruktion.</td></tr>
    <tr><td><b>PVC-Dachplatten</b></td><td>Nicht begehbar, keine normgerechte Montage.</td></tr>
    <tr><td><b>Ohne Dacheindeckung</b></td><td>Z. B. Carport mit Modulen als Dach: nicht zugelassen, keine Überkopfmontage.</td></tr>
    <tr><td><b>Sonderdächer</b></td><td>Hohlpfannen, Pappdocken, Schiefer: gesonderter Prozess beim Partner.</td></tr>
    </tbody></table>`;

  window.INFO = {
    zs: { t: 'Zählerschrank: Vergleichsskizzen', h: zs },
    zaehler: { t: 'Welcher Zähler ist das?', h: zaehler },
    dach: { t: 'Nicht geeignete Dächer', h: dach }
  };
})();
