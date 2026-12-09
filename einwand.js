/* Holst ESM – Einwand-Bibliothek mit Antwort-Stichpunkten, Gegenfrage und Farbtyp-Hinweis.
   Quellen: Helges Unterlagen „Wärmepumpe verkaufen: 7 häufige Einwände“ (Anfragenfluss, 06/2026),
   „klassische Einwände Wärmepumpe“, „Einwände vorweg bearbeiten PV und Wärmepumpe“; eigene Ergänzungen PV.
   Platzhalter in den Stichpunkten werden aus der Auswertung des Kunden gefüllt (nur wenn Werte vorhanden). */
(function () {
  const L = [
    { id: 'teuer', e: 'Zu teuer', a: ['Preis nicht allein stehen lassen: Gesamtkosten über 20 Jahre statt Anschaffungspreis.', '{kfw}', '{ersp}', 'Steigender CO₂-Preis macht Gas und Öl planbar teurer, eigener Strom macht unabhängig.'], q: 'Womit vergleichen Sie den Preis gerade: mit einer neuen Gasheizung oder mit Ihrer heutigen Energiekostenrechnung?' },
    { id: 'abwarten', e: 'Ich warte noch ab / Technik wird besser', a: ['Jede weitere Heizperiode mit der alten Anlage kostet Geld, das nicht zurückkommt.', '{heute}', '{foerder}', 'Fällt die alte Heizung im Winter aus, wird unter Druck und teurer entschieden.'], q: 'Was müsste passieren, damit Sie sagen: Jetzt ist der richtige Zeitpunkt?' },
    { id: 'partner', e: 'Muss ich erst mit Partner/Familie besprechen', a: ['Ernst nehmen: Ist es eine echte zweite Entscheidungsperson oder ein noch offener Punkt?', 'Ist die Person real: beim nächsten Termin dabei haben, sonst erreicht die Argumentation den Entscheider nie.', 'Nie „Ich melde mich“: konkreten nächsten Schritt mit Datum vereinbaren.'], q: 'Klar, das ist eine große Entscheidung. Gibt es etwas, das für Sie persönlich noch offen ist?' },
    { id: 'angebote', e: 'Ich hole noch andere Angebote ein', a: ['Gern, Vergleich ist sinnvoll. Vergleichskriterien mitgeben: Heizlastberechnung, Schallnachweis, Komponenten, Garantie, Service vor Ort, Förderabwicklung.', 'Billigangebote sparen oft an Planung, Aufstellort und Hydraulik, das zahlt der Kunde über 20 Jahre.'], q: 'Woran werden Sie die Angebote vergleichen, damit es fair ist: nur am Preis oder auch an Planung und Betreuung?' },
    { id: 'nachbar', e: 'Nachbar / Internet sagt aber …', a: ['Nicht gegen Schwarmwissen argumentieren, sondern zeigen: Referenzprojekte aus der Region, Fotos, echte Verbrauchsdaten.', 'Referenzgespräch oder Besichtigung bei einem zufriedenen Kunden anbieten.'], q: 'Was genau hat Ihr Nachbar erlebt? Lassen Sie uns prüfen, ob das auf Ihr Haus überhaupt zutrifft.' },
    { id: 'alter', e: 'Lohnt sich in meinem Alter nicht mehr', a: ['{amort}', 'Anlage steigert den Immobilienwert und macht das Haus für Erben oder Käufer attraktiver.', 'Ab sofort niedrigere monatliche Kosten, nicht erst in 20 Jahren.'], q: 'Wem soll das Haus später einmal gehören, und was wäre denen wichtig?' },
    { wp: 1, id: 'altbau', e: 'WP: Im Altbau / ohne Fußbodenheizung geht das nicht', a: ['Entscheidend ist nicht das Baujahr, sondern die nötige Vorlauftemperatur (möglichst unter 55 °C).', 'Feldtests (Fraunhofer ISE) zeigen im Bestand im Schnitt eine Jahresarbeitszahl um 3,4.', 'Nachweis statt Meinung: Heizlastberechnung, Heizkörper-Check, ggf. einzelne Heizkörper tauschen, hydraulischer Abgleich.', '{heizlast}'], q: 'Darf ich Ihnen anhand Ihrer eigenen Verbrauchsdaten zeigen, welche Leistung Ihr Haus wirklich braucht?' },
    { wp: 1, id: 'laut', e: 'WP: Zu laut / Ärger mit den Nachbarn', a: ['Moderne Geräte: etwa 45–55 dB(A) im Betrieb, nachts oft unter 40 dB(A) (leises Gespräch, Kühlschrank).', 'Nachtmodus, Aufstellort weg von Schlafzimmern und Nachbarn, Schallentkopplung.', 'Schallnachweis nach TA Lärm gehört zur Planung, der Aufstellort wurde heute geprüft.'], q: 'Wo wäre Ihnen der Standort der Außeneinheit am liebsten, wenn wir die Grenzwerte sicher einhalten?' },
    { wp: 1, id: 'strompreis', e: 'WP: Strom wird immer teurer', a: ['Aus 1 kWh Strom werden 3–4 kWh Wärme, die Wärme-kWh ist meist günstiger als bei Gas.', 'WP-Tarife und reduzierte Netzentgelte (§ 14a EnWG), dynamische Tarife verlagern in günstige Stunden.', '{pvwp}'], q: 'Wenn ein Teil des Stroms vom eigenen Dach kommt: Wer bestimmt dann Ihren Preis?' },
    { wp: 1, id: 'frost', e: 'WP: Im Winter friert man', a: ['Luft-Wasser-Wärmepumpen sind für −20 bis −25 °C Außentemperatur ausgelegt.', 'Der Heizstab springt bei korrekter Auslegung nur an wenigen Tagen im Jahr an.', 'Auslegung auf die Normaußentemperatur Ihres Standorts.'], q: 'Was wäre für Sie ein guter Beweis, dass es auch an den kältesten Tagen warm bleibt?' },
    { wp: 1, id: 'ohnepv', e: 'WP: Ohne PV lohnt sich das nicht', a: ['PV ist keine Voraussetzung: Die WP rechnet sich über die Effizienz auch allein.', 'PV deckt meist nur 20–30 % des WP-Stroms, weil im Winter am meisten geheizt wird.', '{wpsolo}'], q: 'Wollen wir beide Varianten nebeneinanderlegen, damit Sie die Zahlen selbst vergleichen können?' },
    { wp: 1, id: 'abschalten', e: 'WP: Netzbetreiber schaltet mir die Heizung ab', a: ['Nach § 14a EnWG darf der Netzbetreiber nur dimmen, auf mindestens 4,2 kW, nicht abschalten.', '4,2 kW reichen in der Regel für den Normalbetrieb.', 'Im Gegenzug sinken die Netzentgelte.'], q: 'Wenn die Heizung dabei gar nicht ausgeht, ist das Thema für Sie dann erledigt?' },
    { wp: 1, id: 'laeuftnoch', e: 'WP: Meine Heizung läuft doch noch', a: ['Geplanter Wechsel statt Notfall: Termin, Gerät und Förderung in Ruhe wählen.', '{opp}', '{heute}'], q: 'Wie alt ist die Heizung, und was würden Sie tun, wenn sie im Januar ausfällt?' },
    { wp: 1, id: 'foerderung', e: 'WP: Förderung abwarten / Förderung unsicher', a: ['{foerder}', 'Heute bekannte Konditionen sind planbar, künftige nicht.', 'Förderantrag vor Vertragsschluss mit aufschiebender Bedingung: kein Risiko, falls die Zusage ausbleibt.'], q: 'Wenn wir die Förderung vorher sicher beantragen, spricht dann noch etwas dagegen?' },
    { pv: 1, id: 'winter', e: 'PV: Im Winter bringt PV nichts', a: ['Ehrlich einordnen: Im Kernwinter ist der Ertrag gering.', 'Entscheidend ist die Jahresbilanz: Sommer und Übergangszeit tragen die Wirtschaftlichkeit.', '{pv}'], q: 'Wollen wir uns die Monatswerte für Ihr Dach gemeinsam ansehen?' },
    { pv: 1, id: 'einsp', e: 'PV: Einspeisevergütung lohnt sich nicht mehr', a: ['Geld verdient die PV heute durch Eigenverbrauch, nicht durch Einspeisung.', '{einsp}', 'Speicher, E-Auto und Wärmepumpe erhöhen den Eigenverbrauch.'], q: 'Wie viel zahlen Sie heute für eine Kilowattstunde aus dem Netz?' },
    { pv: 1, id: 'speicher', e: 'PV: Speicher lohnt sich nicht', a: ['Ohne Speicher fließt der Abendverbrauch aus dem Netz.', '{autarkie}', 'Speicher kann auch später nachgerüstet werden: Wechselrichter jetzt passend wählen.'], q: 'Wann verbrauchen Sie den meisten Strom: tagsüber oder abends?' },
    { pv: 1, id: 'dach', e: 'PV: Dach muss erst saniert werden / Statik', a: ['Dachzustand wurde heute aufgenommen; Sanierung und PV in einem Gerüst bündeln spart Kosten.', 'Module schützen die Dachhaut, Statik wird vorab geprüft.'], q: 'Wann ist die Dachsanierung geplant, und sollen wir die Termine aufeinander abstimmen?' },
    { pv: 1, id: 'buerokratie', e: 'PV: Zu viel Bürokratie / Steuern', a: ['Anlagen bis 30 kWp auf Wohngebäuden: 0 % Umsatzsteuer beim Kauf, Erträge einkommensteuerfrei.', 'Netzanmeldung und Marktstammdatenregister übernehmen wir.', 'PV und Wärmepumpe werden steuerlich getrennt betrachtet.'], q: 'Wenn wir den Papierkram komplett übernehmen, wäre das Thema dann für Sie gelöst?' },
    { id: 'vertrauen', e: 'Kein Vertrauen / schlechte Erfahrung mit Handwerkern', a: ['Feste Ansprechperson, regionale Nähe, Referenzen, klarer Bauablauf mit Terminen.', 'Saubere Baustelle, Abnahme gemeinsam, Wartung und Service danach.'], q: 'Was ist damals schiefgelaufen, und woran würden Sie merken, dass es diesmal anders ist?' }
  ];
  // Umgang je Farbtyp (aus Helges Unterlagen „Persönlichkeitsfarben im Vertrieb“)
  const T = {
    rot: 'Kurz bestätigen, eine Zahl nennen, dann direkt die Entscheidungsfrage. Nicht ausschweifen.',
    gelb: 'Mit einer Geschichte oder Referenz aus der Region antworten, Begeisterung zeigen, Zahlen kurz halten.',
    gruen: 'Sorge zuerst ernst nehmen, Sicherheit und Begleitung betonen, kein Druck, Partner einbeziehen.',
    blau: 'Sachlich mit Daten belegen, Unterlagen schriftlich zusagen, Zeit zum Prüfen lassen.'
  };
  const eur = v => Math.round(v).toLocaleString('de-DE') + ' €';
  // Platzhalter aus Auswertung R und Daten d
  function fill(tok, R, d, S) {
    R = R || {}; d = d || {};
    const sz = id => (R.sz || []).find(s => s.id === id);
    const best = (R.sz || []).filter(s => s.id !== 'heute' && s.ersparnis > 0).sort((a, b) => b.ersparnis - a.ersparnis)[0];
    const kh = R.kostenHeute || 0;
    switch (tok) {
      case 'kfw': return R.kfw && R.kfw.betrag ? `Ihre KfW-Förderung: ca. ${eur(R.kfw.betrag)} (${R.kfw.satzSelf} %), es zählt der Eigenanteil, nicht der Bruttopreis.` : 'Förderung (KfW 458, bis 70 %) abziehen: den Eigenanteil zeigen, nicht den Bruttopreis.';
      case 'ersp': return best ? `Ihre Zahlen: „${best.name}“ spart ca. ${eur(best.ersparnis)} pro Jahr${best.amort ? `, Amortisation nach ca. ${best.amort.toFixed(1).replace('.', ',')} Jahren` : ''}.` : '';
      case 'amort': return best && best.amort ? `Ihre Zahlen: Amortisation nach ca. ${best.amort.toFixed(1).replace('.', ',')} Jahren, ab Jahr 1 ca. ${eur(best.ersparnis)} weniger Kosten.` : '';
      case 'heute': return kh ? `Ihre Energiekosten heute: ca. ${eur(kh)} pro Jahr${R.k20 ? `, in 20 Jahren bei +4 %: ca. ${eur(R.k20.p4)}` : ''}.` : '';
      case 'foerder': {
        if (!R.kfw) return 'KfW-Klimageschwindigkeitsbonus sinkt planmäßig: 16 % bis 31.1.2027, dann 12 %, ab 1.8.2027 8 %.';
        return `Klimageschwindigkeitsbonus heute ${R.kfw.klima} %, er sinkt planmäßig halbjährlich (16 → 12 → 8 → 4 %), förderfähige Kosten sinken ab 2.2027 ebenfalls.`;
      }
      case 'heizlast': return R.heizlast ? `Heizlast Ihres Hauses aus dem Verbrauch: ca. ${R.heizlast.toFixed(1).replace('.', ',')} kW.` : '';
      case 'pvwp': { const s = sz('pvwp'), w = sz('wp'); return s && w ? `Mit eigener PV: ca. ${eur(w.summe - s.summe)} pro Jahr weniger als WP allein.` : ''; }
      case 'wpsolo': { const w = sz('wp'); return w && w.ersparnis > 0 ? `Ihre Zahlen: WP allein spart ca. ${eur(w.ersparnis)} pro Jahr.` : ''; }
      case 'opp': return R.opp && R.opp.on ? `Neue Gasheizung wäre auch fällig: ca. ${eur(R.opp.preis)} im Jahr ${R.opp.jahr}, die sind in der Rechnung berücksichtigt.` : 'Ersatz der alten Heizung kommt sowieso: Opportunitätskosten in der Auswertung einschalten.';
      case 'pv': return R.kwp && R.pvErtrag ? `Ihr Dach: ${R.kwp.toFixed(1).replace('.', ',')} kWp, ca. ${Math.round(R.pvErtrag).toLocaleString('de-DE')} kWh im Jahr.` : '';
      case 'einsp': { const ap = parseFloat(String(d.strom_ap || '').replace(',', '.')); return ap ? `Jede selbst genutzte kWh spart ${ap.toLocaleString('de-DE')} ct, eingespeist bringt sie ${String(R.einspSatz != null ? R.einspSatz.toFixed(2) : S.einsp10).replace('.', ',')} ct.` : ''; }
      case 'autarkie': { const s = sz('pv') || sz('pvwp'); return s && s.sim ? `Ihre Zahlen: Autarkie ca. ${Math.round(s.sim.autarkie * 100)} %, Eigenverbrauch ca. ${Math.round(s.sim.eigenquote * 100)} %.` : ''; }
    }
    return '';
  }
  function text(item, d, R, S, typ) {
    if (item.eigen) return [item.raw, typ && typ.prim ? `→ ${TYP.C[typ.prim].n}: ${T[typ.prim]}` : ''].filter(Boolean).join('\n');
    const pts = (item.a || []).map(x => /^\{(\w+)\}$/.test(x) ? fill(x.slice(1, -1), R, d, S || {}) : x).filter(Boolean).map(x => '• ' + x);
    if (item.q) pts.push('? ' + item.q);
    if (typ && typ.prim) pts.push(`→ ${TYP.C[typ.prim].n}: ${T[typ.prim]}`);
    return pts.join('\n');
  }
  // Liste für das Dropdown, gefiltert nach Projektart, plus eigene Einwände aus den Einstellungen
  function list(d, eigene) {
    const pv = window.needPV ? needPV(d) : true, wp = window.needWP ? needWP(d) : true;
    const base = L.filter(x => !(x.pv && !pv) && !(x.wp && !wp));
    return base.concat((eigene || []).map((x, i) => ({ id: 'eig' + i, e: x.e, raw: String(x.a || '').split('\n').filter(l => l.trim() && !/^→/.test(l)).join('\n'), eigen: true })));
  }
  window.EINW = { L, T, fill, text, list };
})();
