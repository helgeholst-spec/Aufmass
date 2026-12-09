/* Holst ESM – Persönlichkeitsfarben (DISG / Insights) für den Vertrieb von PV und Wärmepumpen.
   Quelle: Helges Unterlagen „Persönlichkeitsfarben im Vertrieb“, „Bedarfsanalyse Kundentyp“, „Abschlussfragen Kundentyp“, „Kundentyp erkennen“. */
(function () {
  const C = {
    rot: { n: 'Rot', hex: '#c62828', kurz: 'dominant, entscheidungsstark',
      fokus: 'Kurz fassen, Nutzen und Rendite betonen, zwei klare Optionen zur Wahl stellen.',
      meiden: 'Viel Smalltalk, unnötige Details, Zögern.',
      strategie: 'Schnell zum Punkt: Amortisationszeit, Autarkiequote und Ersparnis zeigen. Zwei klare Paket-Optionen anbieten.',
      stil: 'Kurz, klar, führend, keine Spielchen.',
      abschluss: ['„Sollen wir direkt die Umsetzung starten und den Installationstermin festlegen?“', '„Möchten Sie sich die Anlage jetzt sichern, damit wir keine Zeit verlieren?“', '„Gibt es noch etwas Relevantes, oder gehen wir direkt in die Umsetzung?“'] },
    gelb: { n: 'Gelb', hex: '#e0a800', kurz: 'emotional, begeisterungsfähig',
      fokus: 'Begeisterung teilen, das große Ganze zeigen, Geschichten nutzen.',
      meiden: 'Trockene Zahlenwüsten, zu viele technische Details.',
      strategie: 'App auf dem Smartphone zeigen, über Wallbox und Smart Home sprechen, von begeisterten Kunden in der Region erzählen.',
      stil: 'Locker, inspirierend, mitreißend.',
      abschluss: ['„Wie schön wäre es, schon bald Ihren eigenen Strom zu nutzen – wollen wir das jetzt starten?“', '„Können Sie sich vorstellen, wie sich das anfühlt, unabhängiger von Energiepreisen zu sein?“', '„Haben Sie Lust, dieses Projekt jetzt gemeinsam umzusetzen?“'] },
    gruen: { n: 'Grün', hex: '#2e7d32', kurz: 'harmonieorientiert, sicherheitsbedürftig',
      fokus: 'Vertrauen aufbauen, Sicherheit geben, schrittweises Vorgehen zeigen.',
      meiden: 'Druck, zu schnelles Tempo, Konfrontation.',
      strategie: 'Zeit für Vertrauen nehmen. Regionale Nähe, saubere Baustelle, Wartung und Betreuung nach dem Kauf betonen. Partner einbeziehen.',
      stil: 'Sanft, verbindend, vertrauensvoll.',
      abschluss: ['„Fühlt sich die Lösung für Sie rund an, sodass wir den nächsten Schritt gemeinsam gehen können?“', '„Haben Sie ein gutes Gefühl dabei, langfristig auf diese Lösung zu setzen?“', '„Möchten Sie, dass ich Sie beim gesamten Ablauf begleite, sodass wir das in Ruhe gemeinsam umsetzen?“'] },
    blau: { n: 'Blau', hex: '#1565c0', kurz: 'analytisch, strukturiert',
      fokus: 'Fakten liefern, Fragen präzise beantworten, Zeit zum Prüfen lassen.',
      meiden: 'Übertreibungen, vage Aussagen, emotionales Drängen.',
      strategie: 'Datenblätter, Garantiebedingungen und genaue Ertragsprognosen liefern. Rechenweg offenlegen, nach dem Termin Zeit zum Prüfen lassen.',
      stil: 'Logisch, sauber, kompetent.',
      abschluss: ['„Gibt es noch eine Berechnung oder Kennzahl, die wir gemeinsam durchgehen sollten, bevor Sie sich entscheiden?“', '„Passt die dargestellte Wirtschaftlichkeit für Sie so, oder möchten Sie noch eine Variante vergleichen?“', '„Wenn alle Daten für Sie stimmig sind – spricht aus Ihrer Sicht noch etwas gegen die Umsetzung?“'] }
  };
  const IDX = ['rot', 'gelb', 'gruen', 'blau']; // Reihenfolge der Antwortoptionen in typ_q1..q3
  const BEOB = [['rot', 'gelb'], ['gruen', 'blau'], ['rot', 'blau'], ['gelb', 'gruen']];
  const MAN = { Rot: 'rot', Gelb: 'gelb', 'Grün': 'gruen', Blau: 'blau' };

  function calc(d) {
    const sc = { rot: 0, gelb: 0, gruen: 0, blau: 0 };
    ['typ_q1', 'typ_q2', 'typ_q3'].forEach(k => {
      const f = window.FIELDS[k]; (d[k] || []).forEach(v => { const i = f.o.indexOf(v); if (i >= 0) sc[IDX[i]] += 1; });
    });
    const fb = window.FIELDS.typ_beob; (d.typ_beob || []).forEach(v => { const i = fb.o.indexOf(v); if (i >= 0) BEOB[i].forEach(c => sc[c] += 0.5); });
    const rank = IDX.slice().sort((a, b) => sc[b] - sc[a]);
    let prim = sc[rank[0]] > 0 ? rank[0] : null, sec = null;
    if (prim && sc[rank[1]] > 0 && sc[rank[1]] >= sc[rank[0]] * 0.6) sec = rank[1];
    const man = MAN[d.typ_manuell];
    if (man) { if (man !== prim) sec = prim && prim !== man ? prim : sec; prim = man; if (sec === prim) sec = null; }
    const label = prim ? C[prim].n + (sec ? '-' + C[sec].n : '') : '';
    return { sc, prim, sec, label, sicher: prim ? sc[rank[0]] >= 2 || !!man : false };
  }

  // Abschnittsreihenfolge je Farbe
  const BASE = ['typstart', 'start', 'ziele', 'gebaeude', 'verbrauch', 'zielbild', 'zusammenfassung', 'heizung', 'wp_aussen', 'elektrik', 'dach', 'baustelle', 'loesung', 'abschluss'];
  const ORDER = {
    rot: ['typstart', 'start', 'ziele', 'verbrauch', 'zielbild', 'zusammenfassung', 'gebaeude', 'heizung', 'wp_aussen', 'elektrik', 'dach', 'baustelle', 'loesung', 'abschluss'],
    blau: ['typstart', 'start', 'gebaeude', 'verbrauch', 'ziele', 'zielbild', 'zusammenfassung', 'heizung', 'wp_aussen', 'elektrik', 'dach', 'baustelle', 'loesung', 'abschluss'],
    gruen: ['typstart', 'start', 'ziele', 'zielbild', 'gebaeude', 'verbrauch', 'zusammenfassung', 'heizung', 'wp_aussen', 'elektrik', 'dach', 'baustelle', 'loesung', 'abschluss'],
    gelb: ['typstart', 'start', 'zielbild', 'ziele', 'gebaeude', 'verbrauch', 'zusammenfassung', 'dach', 'elektrik', 'heizung', 'wp_aussen', 'baustelle', 'loesung', 'abschluss']
  };
  const WARUM = {
    rot: 'Rot: Ziele und Kosten zuerst, Hausdaten erst beim Rundgang.',
    blau: 'Blau: erst Fakten (Haus, Verbrauch), dann Ziele.',
    gruen: 'Grün: erst Ziele und Wünsche der Familie, Zahlen später.',
    gelb: 'Gelb: mit dem Zukunftsbild starten, beim Rundgang zuerst Dach und Wallbox.'
  };
  const RUND = {
    rot: 'Zügig durchgehen, Ergebnisse laut benennen: „Geht, so machen wir es.“',
    blau: 'Messwerte zeigen, Normen und Abstände erklären, ihn mitmessen und mitfotografieren lassen.',
    gruen: 'Erklären, wie die Montage abläuft, wie Böden und Wände geschützt werden und wer sich danach kümmert.',
    gelb: 'Zeigen, was möglich wird: Wallbox-Platz, Speicher, App, Smart Home.'
  };
  const TIPS = {
    start: { rot: 'Kontaktdaten zügig, Smalltalk kurz halten, Zeitrahmen nennen.', blau: 'Ablauf und Dauer genau nennen, Unterlagen-Liste ankündigen.', gruen: 'In Ruhe kennenlernen, Partner und Familie einbeziehen, ruhiges Tempo.', gelb: 'Persönlich und locker, Geschichten zulassen, Begeisterung spiegeln.' },
    ziele: { rot: 'Direkt fragen, knapp notieren, nicht ausschweifen lassen.', blau: 'Präzise fragen, Kriterien und Vergleichsangebote genau aufnehmen.', gruen: 'Offen fragen, zuhören, Sorgen ernst nehmen, nicht drängen.', gelb: 'Visionen erzählen lassen, Begeisterung aufgreifen, Details später.' },
    gebaeude: { rot: 'Nur das Nötigste, den Rest beim Rundgang erfassen.', blau: 'Energieausweis und Pläne zeigen lassen, Werte genau übernehmen.', gruen: 'Nach Familie und Plänen fürs Haus fragen: Wer wohnt in zehn Jahren hier?', gelb: 'Kurz halten, Fakten beim Rundgang sammeln.' },
    verbrauch: { rot: 'Jahres- und 20-Jahres-Kosten zeigen: das ist sein Hebel.', blau: 'Mehrere Jahre und Tarife exakt aufnehmen, Rechenweg zeigen, Abrechnungen fotografieren.', gruen: 'Kosten als Sorge um die Zukunft besprechen: planbare Kosten im Alter.', gelb: 'Zahlen kurz halten und ein Bild malen: Was wäre mit dem Geld möglich?' },
    zielbild: { rot: 'Messbares Ziel festhalten: Ersparnis, Autarkie, Termin.', blau: 'Erfolgskriterien als Zahlen festhalten.', gruen: 'Gefühl und Sicherheit der Familie festhalten.', gelb: 'Das Zukunftsbild ausmalen lassen und wörtlich notieren.' },
    zusammenfassung: { rot: 'In drei Punkten zusammenfassen, dann direkt weiter.', blau: 'Strukturiert: Fakten, Kriterien, offene Punkte.', gruen: 'Mit seinen Worten zusammenfassen und fragen, ob es sich so richtig anfühlt.', gelb: 'Das Zukunftsbild in den Mittelpunkt stellen.' },
    loesung: { rot: C.rot.strategie, blau: C.blau.strategie, gruen: C.gruen.strategie, gelb: C.gelb.strategie },
    abschluss: { rot: C.rot.abschluss.join(' '), blau: C.blau.abschluss.join(' '), gruen: C.gruen.abschluss.join(' '), gelb: C.gelb.abschluss.join(' ') }
  };
  ['heizung', 'wp_aussen', 'elektrik', 'dach', 'baustelle'].forEach(s => TIPS[s] = RUND);

  window.TYP = { C, calc, BASE, ORDER, WARUM, TIPS, IDX };
})();
