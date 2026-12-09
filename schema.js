/* Holst ESM – Datenerfassung: Fragebogen-Schema
   Reihenfolge = Gesprächsablauf (Rapport → Bedarf/Schmerz → Zielbild → Zusammenfassung → Rundgang → Lösung → Abschluss).
   Feldtypen: text num date dt sel multi yn ta check rows photo sig info live sum
   req: Pflicht beim Ersttermin (nur wenn sichtbar). show: Bedingung (d = Daten). */
(function () {
  const YN = ['Ja', 'Nein'];
  const YNU = ['Ja', 'Nein', 'Unsicher'];
  const DAEMM = ['Nein', 'bis 3 cm', 'bis 8 cm', 'bis 12 cm', 'bis 16 cm', 'bis 20 cm', 'über 20 cm', 'unbekannt'];
  const ORIENT = ['S', 'SO', 'SW', 'O', 'W', 'NO', 'NW', 'N'];
  const ZS_BAU = ['Neubau, noch kein Zählerschrank', 'Im Zählerschrank (geschlossen, Kunststoff / Metall)', 'Zählertafel offen oder Schrank aus Holz', 'Einzeln hängende Zähler'];
  const ZS_ERG = ['Zählerschrank i. O., Unterverteilung reicht', 'Neuer Zählerschrank nötig', 'Unklar, Elektriker prüft'];
  // Vorschlag nach Prüfschema (Partnerunterlage „Benötigt der Kunde einen neuen Zählerschrank“)
  const zsVorschlag = d => {
    if (d.zs_bauart === ZS_BAU[0]) return ZS_ERG[0];
    if (d.zs_bauart === ZS_BAU[2] || d.zs_bauart === ZS_BAU[3]) return ZS_ERG[1];
    if (d.zs_bauart !== ZS_BAU[1]) return '';
    const a = [d.zs_frei_oben, d.zs_apz, d.zs_sls];
    if (a.includes('Nein')) return ZS_ERG[1];
    return a.every(x => x === 'Ja') ? ZS_ERG[0] : '';
  };
  const DACH_OK = ['Tonziegel', 'Betondachstein', 'Biberschwanz', 'Trapezblech', 'Stehfalz / Blech', 'Prefa / Aluschindel', 'Faserzement-Wellplatten', 'Folie / Kies (Flachdach)', 'Bitumen (Flachdach)', 'Gründach', 'Sonstiges'];
  const DACH_SONDER = ['Hohlpfannen', 'Pappdocken', 'Schiefer'];
  const DACH_NEIN = ['Bitumenwellplatten', 'Rautenziegel', 'Blechziegel / Blechpfannen (z. B. Decra)', 'Massivdach (Beton, Porenbeton, Ziegel)', 'PVC-Dachplatten', 'Keine Eindeckung (z. B. Carport, Module als Dach)'];
  const DACH_GRUND = {
    'Bitumenwellplatten': 'Platten sind weder belastbar noch begehbar und nur auf die Latten genagelt.',
    'Rautenziegel': 'Kein Platz für Dachhaken, jeder Ziegel verdeckt geschraubt, nicht zerstörungsfrei zu entnehmen.',
    'Blechziegel / Blechpfannen (z. B. Decra)': 'Nicht belastbar und nicht begehbar, sehr hohes Schadensrisiko, keine normgerechte Montage.',
    'Massivdach (Beton, Porenbeton, Ziegel)': 'Für die Unterkonstruktion ist eine klassische Holzkonstruktion nötig.',
    'PVC-Dachplatten': 'Nicht begehbar, keine normgerechte Montage möglich.',
    'Keine Eindeckung (z. B. Carport, Module als Dach)': 'Unterkonstruktion nur für eingedeckte Dächer zugelassen, Module nicht für Überkopfmontage.'
  };
  const ETAGE = ['Keller', 'EG', '1. OG', '2. OG', 'DG', 'Garage', 'Außen'];
  const fossil = d => ['Gas', 'Öl', 'Flüssiggas', 'Pellets', 'Scheitholz'].includes(d.heiz_traeger);
  const isOil = d => d.heiz_traeger === 'Öl';
  const PROJ = ['PV-Anlage', 'Wärmepumpe', 'PV + Wärmepumpe'];
  const needPV = d => d.projekt !== 'Wärmepumpe';
  const needWP = d => d.projekt !== 'PV-Anlage';

  const S = [
    {
      id: 'typstart', t: 'Projekt & Einstieg', ph: 'Phase 1 · Einstieg und Einschätzung',
      guide: 'Begrüßen, Tempo und Lautstärke spiegeln, Agenda in einem Satz: „Erst lerne ich Sie und Ihr Haus kennen, dann schauen wir gemeinsam in Keller, Zählerschrank und aufs Dach, am Ende rechnen wir zusammen.“ Dann die drei Fragen ganz natürlich als Bedarfsfragen stellen. Alle passenden Antworten ankreuzen, auch mehrere. Der Kunde sieht keine Farben.',
      f: [
        { k: 'projekt', l: 'Worum geht es dem Kunden?', t: 'btn', req: 1, o: PROJ },
        { k: 'typ_q1', l: '1. „Was war für Sie der Hauptauslöser, sich jetzt konkret mit einer PV-Anlage oder Wärmepumpe zu beschäftigen?“', t: 'multi', req: 1, o: ['Unabhängig von Energiekonzernen werden, laufende Kosten massiv senken', 'Technik ist spannend: E-Auto vom eigenen Dach laden, alles smart vernetzen', 'Haus für die Familie zukunftssicher machen, im Alter keine Sorgen um Heizkosten', 'Alte Heizung, selbst durchgerechnet: mit Förderung rechnet es sich jetzt am besten'] },
        { k: 'typ_q2', l: '2. „Was ist Ihnen bei der Umsetzung und im späteren Betrieb am allerwichtigsten?“', t: 'multi', req: 1, o: ['Schnelle Installation, maximale Autarkie, ein Ansprechpartner für alles', 'Moderne Optik, App-Steuerung, innovative Technik, gute Stimmung', 'Reibungsloser Ablauf ohne Dreck und Stress, regionaler Betrieb mit gutem Service', 'Hoher Wirkungsgrad, genaue Wirtschaftlichkeit, Markenkomponenten, lange Garantien'] },
        { k: 'typ_q3', l: '3. „Gibt es einen Punkt, der auf jeden Fall sauber geklärt sein muss, bevor Sie sich entscheiden?“', t: 'multi', req: 1, o: ['Verbindlicher Fertigstellungstermin, klarer Gesamtpreis ohne Nachforderungen', 'Dass es unkompliziert bleibt, keine seitenlangen Anträge', 'Was passiert, wenn im Winter etwas ausfällt, wie schnell kommt der Notdienst', 'Dachstatik, Heizlast nach DIN, genaue Aufschlüsselung der Förderung'] },
        { help: 1, k: 'typ_beob', l: 'Beobachtung (zählt halb)', t: 'multi', o: ['Spricht schnell und direkt', 'Spricht ruhig und überlegt', 'Fokus auf Ergebnisse, Zahlen, Fakten', 'Fokus auf Menschen, Familie, Gefühl'] },
        { help: 1, k: 'beruf', l: 'Beruf (nur schwacher Hinweis, zählt nicht)', t: 'text' },
        { help: 1, k: 'typ_manuell', l: 'Farbtyp manuell festlegen', t: 'sel', o: ['Rot', 'Gelb', 'Grün', 'Blau'] },
        { k: '_live_typ', t: 'live', id: 'typ' }
      ]
    },
    {
      id: 'start', t: 'Kontakt & Erwartungen', ph: 'Phase 1 · Rapport (ca. 10 %)',
      f: [
        { k: 'termin_datum', l: 'Datum Ersttermin', t: 'date', req: 1 },
        { k: 'berater', l: 'Berater', t: 'text', req: 1 },
        { k: 'anrede', l: 'Anrede', t: 'sel', o: ['Herr', 'Frau', 'Familie', 'Firma', 'Divers'] },
        { k: 'vorname', l: 'Vorname', t: 'text', req: 1, ac: 'given-name' },
        { k: 'nachname', l: 'Nachname', t: 'text', req: 1, ac: 'family-name' },
        { k: 'gewerbe', l: 'Gewerbekunde?', t: 'yn' },
        { k: 'firma', l: 'Firma', t: 'text', show: d => d.gewerbe === 'Ja' },
        { k: 'strasse', l: 'Straße und Hausnummer', t: 'text', req: 1, ac: 'street-address' },
        { k: 'plz', l: 'PLZ', t: 'text', req: 1, im: 'numeric', ac: 'postal-code' },
        { k: 'ort', l: 'Ort', t: 'text', req: 1, ac: 'address-level2' },
        { k: 'bundesland', l: 'Bundesland', t: 'sel', req: 1, o: ['Baden-Württemberg', 'Bayern', 'Berlin', 'Brandenburg', 'Bremen', 'Hamburg', 'Hessen', 'Mecklenburg-Vorpommern', 'Niedersachsen', 'Nordrhein-Westfalen', 'Rheinland-Pfalz', 'Saarland', 'Sachsen', 'Sachsen-Anhalt', 'Schleswig-Holstein', 'Thüringen'] },
        { k: 'telefon', l: 'Telefon', t: 'text', req: 1, im: 'tel', ac: 'tel' },
        { k: 'email', l: 'E-Mail', t: 'text', req: 1, im: 'email', ac: 'email' },
        { k: 'objekt_abweichend', l: 'Objektadresse weicht von Kundenadresse ab?', t: 'yn', req: 1 },
        { k: 'obj_strasse', l: 'Objekt: Straße und Hausnummer', t: 'text', req: 1, show: d => d.objekt_abweichend === 'Ja' },
        { k: 'obj_plz', l: 'Objekt: PLZ', t: 'text', req: 1, im: 'numeric', show: d => d.objekt_abweichend === 'Ja' },
        { k: 'obj_ort', l: 'Objekt: Ort', t: 'text', req: 1, show: d => d.objekt_abweichend === 'Ja' },
        { k: 'eigentuemer', l: 'Ist der Kunde Eigentümer?', t: 'yn', req: 1 },
        { k: 'entscheider', l: 'Wer entscheidet mit?', t: 'multi', req: 1, o: ['Nur ich', 'Partner/in', 'Kinder', 'Eltern', 'Miteigentümer', 'Bank / Finanzierer'] },
        { k: 'quelle', l: 'Wie sind Sie auf uns aufmerksam geworden?', t: 'sel', o: ['Empfehlung', 'Website', 'Social Media', 'Partnerfirma', 'Messe / Veranstaltung', 'Kaltakquise', 'Sonstiges'] },
        { k: 'erwartung', l: 'Welche Erwartungen haben Sie an den heutigen Termin?', t: 'ta', req: 1, lt: { rot: 'Was muss heute herauskommen, damit sich der Termin für Sie gelohnt hat?', blau: 'Welche Informationen und Berechnungen erwarten Sie heute von mir?', gruen: 'Was wünschen Sie sich vom heutigen Gespräch, damit Sie sich gut aufgehoben fühlen?', gelb: 'Worauf freuen Sie sich bei dem Projekt am meisten, und was soll heute dabei herauskommen?' } },
        { k: 'vorberatung', l: 'Haben Sie sich schon beraten lassen oder liegen Angebote vor?', t: 'yn', req: 1 },
        { k: 'vorangebote', l: 'Wie viele Angebote liegen schon vor?', t: 'sel', o: ['Keine', '1 Angebot', '2 Angebote', '3 oder mehr'], show: d => d.vorberatung === 'Ja' },
        { k: 'bed1', l: 'Was hat Ihnen bei den bisherigen Angeboten gefehlt?', t: 'ta', show: d => d.vorberatung === 'Ja', lt: { rot: 'Was hat Ihnen bei den bisherigen Angeboten konkret gefehlt?', blau: 'Welche Punkte waren in den bisherigen Angeboten für Sie noch nicht ausreichend geklärt?', gruen: 'Gab es etwas in den bisherigen Gesprächen, wo Sie sich noch nicht ganz abgeholt gefühlt haben?', gelb: 'Was hat Ihnen bisher noch gefehlt, damit Sie wirklich sagen: Das begeistert mich?' } }
      ]
    },
    {
      id: 'ziele', t: 'Ziele & Motivation', ph: 'Phase 2 · Bedarf und Schmerz (ca. 50 %)',
      guide: 'Wer fragt, der führt: offene W-Fragen, 80 % redet der Kunde. Nachfragen statt erklären („Was genau meinen Sie damit?“). Noch keine Produkte nennen.',
      f: [
        { k: 'bed2', l: 'Was ist jetzt der entscheidende Grund, das Thema anzugehen?', t: 'ta', req: 1, lt: { rot: 'Was ist für Sie jetzt der entscheidende Grund, das Thema umzusetzen?', blau: 'Was ist für Sie die Hauptmotivation hinter der Investition?', gruen: 'Was ist Ihnen persönlich am wichtigsten bei dieser Entscheidung?', gelb: 'Was reizt Sie am meisten an der Idee, Ihren eigenen Strom zu erzeugen?' } },
        { k: 'motive', l: 'Anlass (ankreuzen)', t: 'multi', req: 1, o: ['Energiekosten senken', 'Unabhängigkeit vom Versorger', 'Heizung alt oder defekt', 'Umwelt / Klima', 'Gesetz / GEG / CO₂-Preis', 'E-Mobilität', 'Notstrom / Versorgungssicherheit', 'Wertsteigerung Immobilie', 'Altersvorsorge / planbare Kosten'] },
        { k: 'bed3', l: 'Was hat für Sie Priorität: Rendite, Unabhängigkeit, Sicherheit oder ein gutes Gefühl?', t: 'ta', req: 1, lt: { rot: 'Was hat für Sie Priorität: Rendite, Unabhängigkeit oder Planungssicherheit?', blau: 'Welche Faktoren sind für Sie entscheidend: Wirtschaftlichkeit, Sicherheit oder Autarkie?', gruen: 'Was würde Ihnen mehr Sicherheit geben: eine hohe Ersparnis oder ein rundum gutes Gefühl?', gelb: 'Was ist Ihnen dabei wichtiger: mehr Freiheit, mehr Ersparnis oder einfach ein gutes Gefühl?' } },
        { k: 'konzept_muss', l: 'Was muss Ihr neues Energiekonzept unbedingt erfüllen?', t: 'ta', req: 1 },
        { k: 'heute_stoert', l: 'Was stört Sie heute am meisten an Ihrer Energieversorgung?', t: 'ta', req: 1 },
        { k: 'nichtstun', l: 'Was passiert aus Ihrer Sicht, wenn Sie in den nächsten Jahren nichts verändern?', t: 'ta', lt: { rot: 'Was kostet es Sie, wenn Sie noch zwei Jahre warten?', blau: 'Haben Sie schon durchgerechnet, wie sich Ihre Energiekosten ohne Veränderung entwickeln?', gruen: 'Was würde Ihnen Sorgen machen, wenn alles so bleibt wie heute?', gelb: 'Wie fühlt es sich an, wenn in fünf Jahren alles noch genauso ist wie heute?' } },
        { k: 'komponenten', l: 'Woran denken Sie bereits?', t: 'multi', o: ['Photovoltaik', 'Stromspeicher', 'Wärmepumpe', 'Wallbox', 'Notstrom / Ersatzstrom', 'Energiemanagement (HEMS)', 'Dynamischer Stromtarif', 'Klimatisierung'] },
        { k: 'komp_wuensche', l: 'Besondere Wünsche an Komponenten?', t: 'multi', o: ['Keine', 'Europäischer Hersteller', 'Schwarze Module (Full Black)', 'Lange Garantie', 'Bestimmte Marke', 'Notstrom / Ersatzstrom', 'App-Steuerung', 'Smart Home', 'Leise Wärmepumpe', 'Natürliches Kältemittel (R290)'] },
        { k: 'zeitrahmen', l: 'Bis wann soll das Projekt umgesetzt sein?', t: 'sel', req: 1, o: ['So schnell wie möglich', 'Innerhalb 3 Monaten', 'Innerhalb 6 Monaten', 'Innerhalb 12 Monaten', 'Noch offen'] },
        { k: 'budget', l: 'In welchem Investitionsrahmen sollen wir planen?', t: 'sel', o: ['bis 10.000 €', '10.000–20.000 €', '20.000–30.000 €', '30.000–45.000 €', '45.000–60.000 €', 'über 60.000 €', 'Noch offen', 'Finanzierung gewünscht'], lt: { rot: 'In welchem Investitionsrahmen bewegen wir uns, damit es für Sie Sinn ergibt?', blau: 'Welchen Investitionsrahmen haben Sie aktuell kalkuliert?', gruen: 'In welchem Rahmen würde sich die Investition für Sie gut anfühlen?', gelb: 'In welchem Rahmen darf sich das Ganze bewegen, damit es sich für Sie gut anfühlt?' } },
        { k: 'finanzierung', l: 'Finanzierung', t: 'sel', o: ['Eigenkapital', 'Kredit / KfW', 'Mischung', 'Noch offen'] }
      ]
    },
    {
      id: 'gebaeude', t: 'Haus & Haushalt', ph: 'Phase 2 · Fakten',
      guide: 'Leichte Faktenfragen bauen Vertrauen auf. Pläne oder Energieausweis zeigen lassen.',
      f: [
        { k: 'haustyp', l: 'Haustyp', t: 'sel', req: 1, o: ['Einfamilienhaus', 'Doppelhaushälfte', 'Reihenmittelhaus', 'Reihenendhaus', 'Zweifamilienhaus', 'Mehrfamilienhaus', 'Gewerbe'] },
        { k: 'baujahr', l: 'Baujahr Gebäude', t: 'num', req: 1, u: '' },
        { k: 'wohnflaeche', l: 'Beheizte Wohnfläche', t: 'num', req: 1, u: 'm²' },
        { k: 'etagen', l: 'Beheizte Etagen', t: 'sel', o: ['1', '2', '3', '4', '5'] },
        { k: 'keller', l: 'Keller', t: 'sel', o: ['Voll unterkellert', 'Teilunterkellert', 'Nicht unterkellert'] },
        { k: 'we', l: 'Anzahl Wohneinheiten', t: 'sel', req: 1, def: '1', o: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'] },
        { k: 'we_selbst', l: 'Davon selbst bewohnt', t: 'sel', req: 1, def: '1', o: ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'] },
        { k: 'einlieger', l: 'Einliegerwohnung vorhanden?', t: 'yn' },
        { k: 'personen', l: 'Personen im Haushalt', t: 'sel', req: 1, o: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'] },
        { k: 'kind_u18', l: 'Mindestens ein Kind unter 18 im Haushalt?', t: 'yn', req: 1 },
        { k: 'daemm_fassade', l: 'Fassadendämmung', t: 'sel', req: 1, o: DAEMM },
        { k: 'daemm_dach', l: 'Dach- / oberste Geschossdecke gedämmt', t: 'sel', req: 1, o: DAEMM },
        { k: 'daemm_keller', l: 'Kellerdecke / Bodenplatte gedämmt', t: 'sel', req: 1, o: DAEMM },
        { k: 'fenster', l: 'Fensterverglasung', t: 'sel', req: 1, o: ['Einfach', 'Doppel (alt)', 'Zweifach-Wärmeschutz', 'Dreifach-Wärmeschutz'] },
        { k: 'fenster_bj', l: 'Fenster eingebaut (Jahr)', t: 'num' },
        { k: 'sanierung', l: 'Geplante Sanierungen', t: 'multi', o: ['Keine', 'Dach', 'Fassade', 'Fenster', 'Kellerdecke', 'Oberste Geschossdecke', 'Heizkörper', 'Anbau', 'Bad'] },
        { k: 'energieausweis', l: 'Energieausweis / Bauplan vorhanden?', t: 'sel', o: ['Energieausweis', 'Bauplan', 'Beides', 'Nichts'] },
        { k: 'theta_e', l: 'Normaußentemperatur am Standort (leer = Standardwert aus Einstellungen)', t: 'num', u: '°C' },
        { k: 'denkmal', l: 'Denkmal- oder Ensembleschutz?', t: 'yn', req: 1 }
      ]
    },
    {
      id: 'verbrauch', t: 'Verbrauch & Kosten heute', ph: 'Phase 2 · Kosten des Nichtstuns',
      guide: 'Abrechnungen der letzten Jahre geben lassen und Seiten fotografieren. Die Kosten auf 20 Jahre unten gemeinsam ansehen: „Was würden Sie mit diesem Betrag lieber machen?“',
      f: [
        { k: 'strom_jahre', l: 'Stromverbrauch der letzten Jahre', t: 'rows', req: 1, min: 3, c: [{ k: 'jahr', l: 'Jahr', t: 'num' }, { k: 'kwh', l: 'kWh', t: 'num' }, { k: 'eur', l: 'Kosten €', t: 'num' }] },
        { k: 'strom_ap', l: 'Strom-Arbeitspreis (brutto)', t: 'num', req: 1, u: 'ct/kWh' },
        { k: 'strom_gp', l: 'Strom-Grundpreis (brutto)', t: 'num', req: 1, u: '€/Monat' },
        { k: 'strom_anbieter', l: 'Stromanbieter / Tarif', t: 'text', dl: ['Grundversorger', 'Stadtwerke', 'E.ON', 'EnBW', 'Vattenfall', 'EWE', 'Yello', 'Tibber (dynamisch)', 'Octopus Energy', 'Rabot Energy', 'Ostrom'] },
        { k: 'wp_tarif', l: 'Separater Wärmepumpen- / Heizstromzähler?', t: 'yn' },
        { k: 'heiz_traeger', l: 'Womit heizen Sie heute?', t: 'sel', req: 'wp', o: ['Gas', 'Öl', 'Flüssiggas', 'Pellets', 'Scheitholz', 'Nachtspeicher / Strom direkt', 'Wärmepumpe', 'Fernwärme'] },
        { k: 'heiz_jahre', l: 'Heizenergie der letzten Jahre (Menge laut Abrechnung)', t: 'rows', req: 'wp', min: 3, c: [{ k: 'jahr', l: 'Jahr', t: 'num' }, { k: 'menge', l: 'Menge', t: 'num' }, { k: 'eur', l: 'Kosten €', t: 'num' }], unit: d => window.CALC ? CALC.heizEinheit(d.heiz_traeger) : '' },
        { k: 'heiz_preis', l: 'Arbeitspreis Heizenergie (brutto)', t: 'num', req: 'wp', u: d => window.CALC ? CALC.heizPreisEinheit(d.heiz_traeger) : '' },
        { k: 'heiz_gp', l: 'Grundpreis Heizung (brutto)', t: 'num', u: '€/Jahr', show: d => ['Gas', 'Fernwärme', 'Flüssiggas', 'Wärmepumpe', 'Nachtspeicher / Strom direkt'].includes(d.heiz_traeger) },
        { k: 'heiz_ww', l: 'Wird das Warmwasser über die Heizung erzeugt?', t: 'yn', req: 'wp' },
        { k: 'ww_art', l: 'Wie wird Warmwasser sonst erzeugt?', t: 'sel', o: ['Durchlauferhitzer', 'Elektro-Boiler', 'Gastherme separat', 'Sonstiges'], show: d => d.heiz_ww === 'Nein' },
        { k: 'zusatzheiz', l: 'Zusatzheizung (Kamin, Ofen) – Holz pro Jahr', t: 'num', u: 'rm' },
        { k: 'wartung_heute', l: 'Wartung + Schornsteinfeger heute', t: 'num', u: '€/Jahr', def: 250 },
        { k: 'auto_km', l: 'Verbrenner-Fahrleistung (alle Fahrzeuge)', t: 'num', u: 'km/Jahr' },
        { k: 'auto_verbrauch', l: 'Durchschnittsverbrauch', t: 'num', u: 'l/100 km', show: d => +d.auto_km > 0 },
        { k: 'kraftstoffpreis', l: 'Kraftstoffpreis', t: 'num', u: '€/l', show: d => +d.auto_km > 0 },
        { k: 'eauto_vorh', l: 'E-Auto vorhanden?', t: 'yn' },
        { k: 'eauto_geplant', l: 'E-Auto (weiteres) geplant?', t: 'yn' },
        { k: 'eauto_km', l: 'Künftige E-Fahrleistung zu Hause geladen', t: 'num', u: 'km/Jahr', show: d => d.eauto_geplant === 'Ja' },
        { k: 'foto_abrechnungen', l: 'Fotos: Abrechnungen Strom und Heizung', t: 'photo', req: 1 },
        { k: '_live_kosten', t: 'live', id: 'kosten' }
      ]
    },
    {
      id: 'zielbild', t: 'Zielbild', ph: 'Phase 2 · Wunschzustand',
      guide: '„Woran würden Sie in einem Jahr merken, dass sich die Entscheidung gelohnt hat?“ Die Antwort wörtlich notieren, sie kommt in der Lösungspräsentation wieder.',
      f: [
        { k: 'zielbild', l: 'Woran merken Sie in einem Jahr, dass es sich gelohnt hat?', t: 'ta', req: 1, lt: { rot: 'Woran messen Sie in einem Jahr, dass es ein voller Erfolg war?', blau: 'Welche Zahlen müssen in einem Jahr stimmen, damit es für Sie ein Erfolg war?', gruen: 'Woran merken Sie und Ihre Familie in einem Jahr, dass es die richtige Entscheidung war?', gelb: 'Stellen Sie sich vor, die Anlage läuft seit einem Jahr: Was erzählen Sie Ihren Freunden?' } },
        { k: 'prio', l: 'Was ist Ihnen am wichtigsten?', t: 'multi', req: 1, o: ['Wirtschaftlichkeit', 'Möglichst hohe Autarkie', 'Niedrige Investition', 'Planbare Monatskosten', 'Optik', 'Marke / Qualität', 'Garantie und Service', 'Schnelle Umsetzung'] },
        { k: 'notstrom', l: 'Notstrom / Ersatzstrom gewünscht?', t: 'yn', pv: 1 },
        { k: 'smartmeter', l: 'Smart Meter gewünscht?', t: 'yn' },
        { k: 'dyn_tarif', l: 'Dynamischer Stromtarif interessant?', t: 'yn' },
        { k: 'pv_laden', l: 'E-Auto überwiegend tagsüber mit PV-Überschuss laden?', t: 'yn', pv: 1, show: d => d.eauto_geplant === 'Ja' || d.eauto_vorh === 'Ja' }
      ]
    },
    {
      id: 'zusammenfassung', t: 'Zusammenfassung', ph: 'Phase 3 · Das „Ja“ abholen (ca. 10 %)',
      guide: 'Die Punkte des Kunden mit seinen eigenen Worten wiederholen. Dann: „Habe ich Ihre Situation damit richtig erfasst, oder fehlt noch etwas Wichtiges?“',
      f: [
        { k: '_sum', t: 'sum' },
        { k: 'zus_ergaenzung', l: 'Ergänzungen des Kunden', t: 'ta' },
        { k: 'zus_bestaetigt', l: 'Kunde bestätigt: Situation und Ziele sind richtig erfasst', t: 'check', req: 1 }
      ]
    },
    {
      id: 'heizung', wp: 1, t: 'Rundgang: Heizungskeller', ph: 'Rundgang · Experte, der prüft',
      guide: 'Jetzt als Fachmann prüfen, ob und wie Sie helfen können. Laut mitdenken, kleine Tipps geben (Reziprozität). Sicherheit: nichts Plombiertes öffnen.',
      f: [
        { k: 'heiz_hersteller', l: 'Hersteller / Modell Bestandsheizung', t: 'text', dl: ['Viessmann', 'Buderus', 'Vaillant', 'Wolf', 'Junkers / Bosch', 'Brötje', 'Weishaupt', 'Remeha', 'Hoval', 'Elco', 'De Dietrich', 'Paradigma', 'ÖkoFEN', 'Hargassner'], req: 1 },
        { k: 'heiz_baujahr', l: 'Baujahr Heizung', t: 'num', req: 1 },
        { k: 'heiz_leistung', l: 'Nennleistung laut Typenschild', t: 'num', req: 1, u: 'kW' },
        { k: 'heiz_art', l: 'Kesseltechnik', t: 'sel', req: 1, o: ['Brennwert', 'Niedertemperatur', 'Konstanttemperatur', 'Kombitherme', 'Pellet / Holz', 'Wärmepumpe', 'Fernwärme-Übergabe', 'unbekannt'] },
        { k: 'heiz_aufstellung', l: 'Aufstellung', t: 'sel', o: ['Bodenstehend', 'Wandhängend'] },
        { k: 'heiz_eta', l: 'Jahresnutzungsgrad (leer = Standardwert)', t: 'num', u: '%' },
        { k: 'heiz_defekt', l: 'Ist die Heizung funktionstüchtig?', t: 'sel', req: 1, o: ['Ja, ohne Probleme', 'Ja, mit Störungen', 'Nein, defekt'] },
        { k: 'ww_speicher', l: 'Warmwasserspeicher', t: 'num', u: 'Liter', show: d => d.heiz_ww === 'Ja' },
        { k: 'solarthermie', l: 'Solarthermie vorhanden?', t: 'yn', req: 1 },
        { k: 'kamin', l: 'Kamin / Ofen', t: 'sel', req: 1, o: ['Nein', 'Ja, getrennt', 'Ja, ins Heizsystem eingebunden'] },
        { k: 'verteilung', l: 'Wärmeverteilung', t: 'sel', req: 1, o: ['Heizkörper', 'Fußbodenheizung', 'Heizkörper und Fußbodenheizung'] },
        { k: 'fbh_etagen', l: 'Etagen mit Fußbodenheizung', t: 'multi', o: ['Keller', 'EG', '1. OG', '2. OG', 'DG'], show: d => (d.verteilung || '').includes('Fußboden') },
        { k: 'vorlauf', l: 'Vorlauftemperatur am kältesten Tag (Regler / Heizkurve)', t: 'num', u: '°C' },
        { k: 'heizkreise', l: 'Anzahl Heizkreise', t: 'num', req: 1 },
        { k: 'hk_anzahl', l: 'Anzahl Heizkörper', t: 'num', req: 1, show: d => d.verteilung !== 'Fußbodenheizung' },
        { k: 'heizkoerper', l: 'Heizkörperliste (Höhe × Breite × Tiefe in mm)', t: 'rows', min: 4, c: [{ k: 'etage', l: 'Etage', t: 'text' }, { k: 'raum', l: 'Raum', t: 'text' }, { k: 'typ', l: 'Typ', t: 'text' }, { k: 'mass', l: 'H × B × T', t: 'text' }], show: d => d.verteilung !== 'Fußbodenheizung' },
        { k: 'hydr_abgleich', l: 'Hydraulischer Abgleich durchgeführt?', t: 'sel', o: YNU },
        { k: 'rohr_daemmung', l: 'Rohrleitungen gedämmt?', t: 'sel', o: ['Ja', 'Teilweise', 'Nein'] },
        { k: 'rohr_dn', l: 'Rohrdimension Vor-/Rücklauf am Kessel', t: 'sel', o: ['18 mm Cu / ½″ (DN 15)', '22 mm Cu / ¾″ (DN 20)', '28 mm Cu / 1″ (DN 25)', '35 mm Cu / 1¼″ (DN 32)', '42 mm Cu / 1½″ (DN 40)', 'Unbekannt'] },
        { k: 'heizraum_ort', l: 'Standort Heizungsraum', t: 'sel', req: 1, o: ['Keller', 'EG', 'OG', 'DG', 'Hausanschlussraum', 'Garage', 'Sonstiges'] },
        { k: 'heizraum_mass', l: 'Heizungsraum L × B × H', t: 'text', u: 'cm' },
        { k: 'heizraum_aussenwand', l: 'Heizungsraum an Außenwand?', t: 'yn', req: 1 },
        { k: 'durchgang', l: 'Schmalste Durchgangsstelle bis Heizungsraum', t: 'num', req: 1, u: 'cm' },
        { k: 'platz_inneneinheit', l: 'Wandfläche für Inneneinheit / Hydraulik frei?', t: 'sel', o: YNU },
        { k: 'oel_tank', l: 'Öltank: Volumen und Ort', t: 'text', dl: ['Kunststoff-Batterietank im Keller', 'Stahltank im Keller', 'Erdtank im Garten', 'Kellertank gemauert'], show: isOil },
        { k: 'oel_ausbau', l: 'Tankrückbau gewünscht?', t: 'yn', show: isOil },
        { k: 'foto_heizung', l: 'Fotos: Heizungsanlage Übersicht', t: 'photo', req: 1 },
        { k: 'foto_heizung_nah', l: 'Fotos: Heizungsanlage Nahaufnahme', t: 'photo', req: 1 },
        { k: 'foto_typenschild', l: 'Foto: Typenschild Bestandsheizung (lesbar)', t: 'photo', req: 1 },
        { k: 'foto_heizraum', l: 'Fotos: Heizungsraum Nah und Übersicht', t: 'photo', req: 1 },
        { k: 'foto_rohre', l: 'Fotos: Rohrleitungen und Heizkreise ab Kessel', t: 'photo', req: 1 },
        { k: 'foto_weg_heizraum', l: 'Fotos: Weg vom Hauszugang bis Heizungsraum, Engstellen', t: 'photo', req: 1 },
        { k: 'foto_aussenfuehler', l: 'Foto: Außenfühler (meist Nordseite)', t: 'photo', req: 1 },
        { k: 'foto_heizkoerper', l: 'Fotos: Heizkörper / Wärmeverteilung und Thermostate', t: 'photo', req: 1 },
        { k: 'foto_oeltank', l: 'Fotos: Öltank', t: 'photo', req: 1, show: isOil },
        { k: 'foto_solarthermie', l: 'Fotos: Solarthermie', t: 'photo', show: d => d.solarthermie === 'Ja' },
        { k: 'foto_grundriss', l: 'Fotos: Grundrisse / Pläne', t: 'photo' }
      ]
    },
    {
      id: 'wp_aussen', wp: 1, t: 'Rundgang: Aufstellort Wärmepumpe', ph: 'Rundgang',
      f: [
        { k: 'wp_untergrund', l: 'Untergrund am Aufstellort', t: 'sel', req: 1, o: ['Erde / Rasen', 'Pflaster', 'Kies', 'Beton', 'Asphalt', 'Sonstiges'] },
        { k: 'wp_abstand_eintritt', l: 'Abstand Außeneinheit bis Leitungseintritt', t: 'num', req: 1, u: 'm' },
        { k: 'wp_eintritt', l: 'Gebäudeeintritt', t: 'sel', req: 1, o: ['Oberirdisch', 'Unterirdisch'] },
        { k: 'wp_wanddurchf', l: 'Wanddurchführung bis Heizungsverteiler', t: 'num', req: 1, u: 'm' },
        { k: 'wp_zus_durchbr', l: 'Zusätzliche Wanddurchbrüche innen nötig?', t: 'yn', req: 1 },
        { k: 'wp_wand_gerade', l: 'Außenwand gerade und senkrecht?', t: 'yn', req: 1 },
        { k: 'wp_abstand_nachbar', l: 'Abstand zum Nachbargrundstück / Nachbarfenster', t: 'num', req: 1, u: 'm' },
        { k: 'wp_schlafraum', l: 'Schlafräume (eigene oder Nachbar) in der Nähe?', t: 'yn' },
        { k: 'wp_zs_abstand', l: 'Zählerschrank bis Heizungsverteiler', t: 'num', req: 1, u: 'm' },
        { k: 'wp_zaehler_sep', l: 'Separater Wärmepumpenzähler gewünscht?', t: 'yn', req: 1 },
        { k: 'wp_sperrzeit', l: 'EVU-Sperrzeit (falls WP-Tarif)', t: 'num', u: 'h/Tag' },
        { k: 'foto_wp_nah', l: 'Fotos: Aufstellort Wärmepumpe Nahansicht', t: 'photo', req: 1 },
        { k: 'foto_wp_fern', l: 'Fotos: Aufstellort Wärmepumpe Fernansicht', t: 'photo', req: 1 },
        { k: 'foto_kernbohrung', l: 'Foto: geplante Kernbohrung', t: 'photo', req: 1 },
        { k: 'foto_leitungsweg', l: 'Fotos: Leitungsweg, Gebäudeeintritt, Engstellen', t: 'photo', req: 1 },
        { k: 'foto_aussen', l: 'Fotos: Außenbereich allgemein', t: 'photo', req: 1 }
      ]
    },
    {
      id: 'elektrik', t: 'Rundgang: Zählerschrank & Elektrik', ph: 'Rundgang',
      guide: 'Zählerschrank nur öffnen, wenn gefahrlos und zulässig. Keine plombierten Abdeckungen entfernen.',
      f: [
        { k: 'zs_ort', l: 'Standort Hauptzählerschrank', t: 'sel', req: 1, o: ETAGE },
        { k: 'zs_bauart', l: 'Wo und wie ist der Zählerplatz?', t: 'sel', req: 1, info: 'zs', o: ZS_BAU },
        { k: 'zs_frei_oben', l: 'Oberhalb des Zählers ein 30 cm hohes, komplett freies Feld?', t: 'yn', req: 1, info: 'zs', show: d => d.zs_bauart === ZS_BAU[1] },
        { k: 'zs_apz', l: 'Im Zählerschrank ein APZ-Feld oder ein 30 cm hohes, komplett freies Feld?', t: 'yn', req: 1, info: 'zs', show: d => d.zs_bauart === ZS_BAU[1] },
        { k: 'zs_sls', l: 'Ist ein 3-poliger SLS-Schalter vorhanden?', t: 'yn', req: 1, info: 'zs', show: d => d.zs_bauart === ZS_BAU[1] },
        { k: 'zs_uess', l: 'Überspannungsschutz direkt unter dem Zähler bzw. neben dem SLS?', t: 'yn', info: 'zs', show: d => d.zs_bauart === ZS_BAU[1] },
        { k: 'zs_tab', l: 'Ergebnis Zählerschrank (wird aus den Antworten vorgeschlagen)', t: 'sel', req: 1, info: 'zs', o: ZS_ERG },
        { k: 'foto_zs_neu', l: 'Foto: Wo die Unterverteilung bzw. der neue Zählerschrank angebracht werden kann', t: 'photo', req: 1, show: d => !!d.zs_tab && d.zs_tab !== ZS_ERG[2] },
        { k: 'zs_platz', l: 'Platz für neuen Zählerschrank (ca. 600 × 1100 mm, davor 1,2 m frei)?', t: 'sel', o: YNU, show: d => d.zs_tab === ZS_ERG[1] },
        { k: 'uv', l: 'Unterverteilungen vorhanden?', t: 'sel', o: YNU },
        { k: 'pas', l: 'Potentialausgleichsschiene + Fundamenterder vorhanden?', t: 'sel', req: 1, o: YNU },
        { k: 'nullung', l: 'Klassische Nullung (TN-C, alte Installation)?', t: 'sel', o: YNU },
        { k: 'hak_art', l: 'Netzanschluss', t: 'sel', req: 1, o: ['HAK Hausanschlusskasten', 'HAS Hausanschlusssäule', 'ZAS Zähleranschlusssäule', 'Trafostation'] },
        { k: 'hak_ort', l: 'Lage Netzanschluss', t: 'sel', req: 1, o: ['Im Haus', 'Am Haus', 'An der Grundstücksgrenze'] },
        { k: 'hak_zuleitung', l: 'Zuleitung', t: 'sel', req: 1, o: ['Erdkabel', 'Freileitung'] },
        { k: 'hak_sicherung', l: 'Hausanschlusssicherung (Aufdruck auf dem Sicherungseinsatz im HAK)', t: 'sel', o: ['25 A', '35 A', '50 A', '63 A', '80 A', '100 A', '125 A', 'Nicht erkennbar'] },
        { k: 'hak_zs_m', l: 'Entfernung Netzanschluss bis Zählerschrank', t: 'num', u: 'm' },
        { k: 'zaehler', l: 'Zähler (alle)', t: 'rows', req: 1, min: 2, info: 'zaehler', c: [{ k: 'art', l: 'Art', t: 'sel', o: ['Haushalt, Ferraris (Drehscheibe)', 'Haushalt, digital (mME)', 'Haushalt, Smart Meter (iMSys)', 'Zweirichtungszähler', 'Zweitarif HT/NT', 'Wärmepumpe (eigener Zähler)', 'Nachtspeicher', 'Allgemeinstrom', 'Bestands-PV (Erzeugung)', 'Unbekannt'] }, { k: 'nr', l: 'Zählernummer', t: 'text' }, { k: 'stand', l: 'Stand', t: 'num' }] },
        { k: 'zaehler_zusammen', l: 'Zähler zusammenlegen?', t: 'yn', show: d => (d.zaehler || []).filter(r => r && (r.nr || r.art)).length > 1 },
        { k: 'grossverbr', l: 'Großverbraucher über 3,6 kW (Durchlauferhitzer, Sauna, Pool, Wallbox …)', t: 'rows', min: 1, c: [{ k: 'art', l: 'Art', t: 'text' }, { k: 'anz', l: 'Stück', t: 'num' }, { k: 'kw', l: 'kW', t: 'num' }] },
        { k: 'bestand_pv', l: 'Bestehende PV-Anlage?', t: 'yn', req: 1 },
        { k: 'bestand_pv_daten', l: 'Bestands-PV: kWp, Wechselrichter, Inbetriebnahme, Einspeiseart', t: 'ta', req: 1, show: d => d.bestand_pv === 'Ja' },
        { pv: 1, k: 'bestand_pv_integr', l: 'Bestands-PV in Eigenverbrauch integrieren?', t: 'yn', show: d => d.bestand_pv === 'Ja' },
        { k: 'weitere_erzeuger', l: 'Weitere Erzeuger', t: 'multi', o: ['Keine', 'Balkonkraftwerk', 'BHKW', 'Kleinwindanlage', 'Notstromaggregat', 'Solarthermie'] },
        { pv: 1, k: 'speicher_ort', l: 'Geplanter Standort Speicher / Wechselrichter', t: 'sel', req: 1, o: ['Hausanschlussraum', 'Heizungsraum', 'Kellerraum', 'Hauswirtschaftsraum', 'Garage', 'Carport / außen geschützt', 'Dachboden', 'Flur', 'Sonstiges'] },
        { pv: 1, k: 'speicher_etage', l: 'Etage Speicher / Wechselrichter', t: 'sel', req: 1, o: ETAGE },
        { pv: 1, k: 'speicher_temp', l: 'Standort frostfrei und unter 40 °C?', t: 'yn', req: 1 },
        { pv: 1, k: 'speicher_abstaende', l: 'Abstände eingehalten (HAK und Zählerschrank 1,2 m, Wasserzähler 0,5 m, Zugang 80 × 55 cm)?', t: 'yn', req: 1 },
        { pv: 1, k: 'kabel_speicher_zs', l: 'Kabellänge Speicher bis Zählerschrank', t: 'num', req: 1, u: 'm' },
        { pv: 1, k: 'durchbrueche', l: 'Wanddurchbrüche Speicher bis Zählerschrank', t: 'num', u: 'Stück' },
        { pv: 1, k: 'netzempfang', l: 'Mobilfunkempfang am Zähler / Speicher', t: 'sel', req: 1, o: ['Sehr gut (4 Balken)', 'Gut (3)', 'Ausreichend (2)', 'Schwach (1)', 'Kein Netz'] },
        { k: 'lan', l: 'Internet am Speicherstandort', t: 'sel', req: 1, o: ['LAN vorhanden', 'WLAN gut', 'WLAN schwach', 'dLAN / Powerline', 'Nichts'] },
        { k: 'wallbox_vorh', l: 'Wallbox vorhanden?', t: 'yn', req: 1 },
        { k: 'wallbox_daten', l: 'Wallbox: Hersteller, Modell, Leistung', t: 'text', dl: ['go-e Charger 11 kW', 'Wallbox Pulsar 11 kW', 'ABL eMH1 11 kW', 'KEBA KeContact P30 11 kW', 'Mennekes Amtron 11 kW', 'Heidelberg Energy Control 11 kW', 'SMA EV Charger 11 kW', 'Fronius Wattpilot 11 kW'], show: d => d.wallbox_vorh === 'Ja' },
        { pv: 1, k: 'wallbox_gew', l: 'Neue Wallbox gewünscht?', t: 'yn', req: 1 },
        { pv: 1, k: 'wallbox_m', l: 'Entfernung Wallbox bis Zählerschrank', t: 'num', u: 'm', req: 1, show: d => d.wallbox_gew === 'Ja' },
        { pv: 1, k: 'wmsb', l: 'Wettbewerblicher Messstellenbetreiber gewünscht?', t: 'yn' },
        { k: 'foto_zs_zu', l: 'Foto: Zählerschrank geschlossen, gerade von vorn', t: 'photo', req: 1 },
        { k: 'foto_zs_offen', l: 'Foto: Zählerschrank vollständig geöffnet', t: 'photo', req: 1 },
        { k: 'foto_zs_oben', l: 'Foto: oberer Anschlussraum', t: 'photo', req: 1 },
        { k: 'foto_zs_unten', l: 'Foto: unterer Anschlussraum', t: 'photo', req: 1 },
        { k: 'foto_sls', l: 'Foto: Hauptschalter / SLS / Vorsicherungen', t: 'photo', req: 1 },
        { k: 'foto_hak', l: 'Foto: Hausanschlusskasten mit Sicherungsgröße', t: 'photo', req: 1 },
        { k: 'foto_zaehler', l: 'Fotos: alle Zähler (Nummer und Stand lesbar)', t: 'photo', req: 1 },
        { k: 'foto_pas', l: 'Foto: Potentialausgleichsschiene / Erdung', t: 'photo', req: 1 },
        { pv: 1, k: 'foto_speicher_ort', l: 'Fotos: Standort Speicher / Wechselrichter', t: 'photo', req: 1 },
        { pv: 1, k: 'foto_kabelweg_ac', l: 'Fotos / Video: Kabelweg Speicher bis Zählerschrank', t: 'photo', req: 1 },
        { pv: 1, k: 'foto_netz', l: 'Screenshot: Mobilfunkempfang am Standort', t: 'photo', req: 1 },
        { k: 'foto_uv', l: 'Fotos: Unterverteilung / Sicherungen', t: 'photo', show: d => d.uv === 'Ja' },
        { k: 'foto_wallbox', l: 'Fotos: Wallbox-Standort / Typenschild', t: 'photo', req: 1, show: d => d.wallbox_vorh === 'Ja' || d.wallbox_gew === 'Ja' },
        { k: 'foto_grossverbr', l: 'Fotos: Typenschilder Großverbraucher', t: 'photo', show: d => (d.grossverbr || []).some(r => r && r.art) },
        { k: 'foto_bestand_pv', l: 'Fotos: Bestands-PV, Wechselrichter-Typenschilder, Unterlagen', t: 'photo', req: 1, show: d => d.bestand_pv === 'Ja' }
      ]
    },
    {
      id: 'dach', pv: 1, t: 'Rundgang: Dach', ph: 'Rundgang',
      guide: 'Dachneigung mit dem Smartphone messen. Ziegel von vorn und hinten mit Zollstock fotografieren. Pro Dachfläche eine Zeile.',
      f: [
        { k: 'dachform', l: 'Dachform', t: 'sel', req: 1, o: ['Satteldach', 'Walmdach', 'Pultdach', 'Flachdach', 'Zeltdach', 'Mansarddach', 'Sonstiges'] },
        { k: 'dachflaechen', l: 'Dachflächen (Breite und Traufe–First in m, Module = geplante Belegung)', t: 'rows', req: 1, min: 2, c: [{ k: 'name', l: 'Fläche', t: 'text' }, { k: 'ori', l: 'Richtung', t: 'sel', o: ORIENT }, { k: 'neig', l: 'Neigung °', t: 'num' }, { k: 'br', l: 'Breite m', t: 'num' }, { k: 'tf', l: 'Traufe–First m', t: 'num' }, { k: 'mod', l: 'Module', t: 'num' }] },
        { k: 'traufhoehe', l: 'Traufhöhe', t: 'num', req: 1, u: 'm' },
        { k: 'eindeckung', l: 'Dacheindeckung', t: 'sel', req: 1, info: 'dach', o: DACH_OK.concat(DACH_SONDER, DACH_NEIN) },
        { k: 'warn_dach', t: 'info', warn: 1, lf: d => DACH_NEIN.includes(d.eindeckung) ? `Laut Partnervorgabe nicht für PV geeignet: ${d.eindeckung}. ${DACH_GRUND[d.eindeckung] || ''} Kunden ehrlich informieren, Alternativen prüfen (anderes Dach, Garage, Neueindeckung).` : `Sonderdach (${d.eindeckung}): gesonderter Prozess beim Partner, Fotos und Maße besonders sorgfältig aufnehmen.`, show: d => DACH_NEIN.includes(d.eindeckung) || DACH_SONDER.includes(d.eindeckung) },
        { k: 'prefa_unterbau', l: 'Prefa / Aluschindel liegt auf …', t: 'sel', req: 1, o: ['Vollschalung', 'Dachlatten', 'Nicht erkennbar'], show: d => d.eindeckung === 'Prefa / Aluschindel' },
        { k: 'warn_prefa', t: 'info', warn: 1, l: 'Prefa auf Dachlatten: keine Befestigung des Solarhalters möglich. Der Prefa-Solarhalter muss auf Vollschalung verschraubt werden.', show: d => d.eindeckung === 'Prefa / Aluschindel' && d.prefa_unterbau === 'Dachlatten' },
        { k: 'asbest', l: 'Verdacht auf Asbest (Faserzement vor 1993)?', t: 'yn', req: 1, show: d => /Faserzement/.test(d.eindeckung || '') },
        { k: 'warn_asbest', t: 'info', warn: 1, l: 'Asbestverdacht: Laut Partnervorgabe nicht für PV geeignet. Asbest ist seit 1993 verboten, erkennbar an grauer, faseriger Struktur und Baujahren 1960–1993. Nicht bohren, nicht betreten. Dachsanierung vorab nötig.', show: d => /Faserzement/.test(d.eindeckung || '') && d.asbest === 'Ja' },
        { k: 'blech_staerke', l: 'Blechstärke (Alu ≥ 0,7 mm, Stahl ≥ 0,5 mm)', t: 'num', u: 'mm', show: d => /blech/i.test(d.eindeckung || '') },
        { k: 'ziegel_typ', l: 'Ziegel: Hersteller und Typ', t: 'text', dl: ['Braas Frankfurter Pfanne', 'Braas Doppel-S', 'Braas Harzer Pfanne', 'Creaton', 'Erlus', 'Nelskamp', 'Wienerberger / Koramic', 'Jacobi', 'Röben', 'Meyer-Holsen', 'Eternit'], req: 1, show: d => /ziegel|stein|Biber/i.test(d.eindeckung || '') },
        { k: 'ziegel_mass', l: 'Ziegel-Deckmaß (sichtbar) L × B', t: 'text', u: 'cm', req: 1, show: d => /ziegel|stein|Biber/i.test(d.eindeckung || '') },
        { k: 'ziegel_lage', l: 'Ziegel sind …', t: 'sel', req: 1, o: ['lose gelegt', 'First vermörtelt', 'komplett vermörtelt', 'verklammert', 'verschraubt', 'geklebt', 'nicht erkennbar'], show: d => /ziegel|stein|Biber/i.test(d.eindeckung || '') },
        { k: 'ersatzziegel', l: 'Ersatzziegel vorhanden (inkl. Ortgang / First)?', t: 'sel', req: 1, o: ['Ja, 10 oder mehr', 'Ja, weniger als 10', 'Keine', 'Unbekannt'] },
        { k: 'dach_alter', l: 'Dach eingedeckt im Jahr', t: 'num' },
        { k: 'dach_sanierung', l: 'Dachsanierung geplant oder nötig?', t: 'yn', req: 1 },
        { k: 'dachstuhl_einsehbar', l: 'Dachstuhl einsehbar?', t: 'yn', req: 1 },
        { k: 'sparren', l: 'Sparren: Abstand / Breite / Höhe', t: 'text', u: 'cm', req: 1, show: d => d.dachstuhl_einsehbar === 'Ja' },
        { k: 'sparren_mat', l: 'Material Dachstuhl', t: 'sel', o: ['Holz', 'Metall', 'Beton', 'Sonstiges'] },
        { k: 'aufsparren', l: 'Aufsparrendämmung?', t: 'sel', o: ['Keine', 'Ja, mit Konterlatte', 'Ja, ohne Konterlatte (Thermodach)', 'Unbekannt'] },
        { k: 'warn_thermo', t: 'info', warn: 1, l: 'Thermodach ohne Konterlatte (z. B. Maco, Isover): nicht geeignet. Es gibt keine zugelassene Befestigung, der Dachhaken lässt sich nicht normgerecht mit dem Sparren verbinden.', show: d => /ohne Konterlatte/.test(d.aufsparren || '') },
        { k: 'flachdach_attika', l: 'Flachdach: Attika (Höhe), Neigung, Innenmaß', t: 'text', show: d => d.dachform === 'Flachdach' },
        { k: 'verschattung', l: 'Verschattung durch Bäume, Häuser, Gauben im Umkreis 20 m?', t: 'yn', req: 1 },
        { k: 'verschattung_info', l: 'Verschattung: Objekt, Richtung, Höhe, Entfernung', t: 'ta', req: 1, show: d => d.verschattung === 'Ja' },
        { k: 'aufbauten', l: 'Dachaufbauten', t: 'multi', o: ['Gaube', 'Schornstein', 'Dachfenster', 'Sat-Schüssel', 'Lüftungsrohre', 'Solarthermie', 'Bestands-PV', 'Antenne'] },
        { k: 'blitzschutz', l: 'Äußerer Blitzschutz vorhanden?', t: 'yn', req: 1 },
        { k: 'oberleitung', l: 'Freileitung / Oberleitung am Dach?', t: 'yn', req: 1 },
        { k: 'dc_weg', l: 'DC-Kabelweg', t: 'sel', req: 1, o: ['Außenfassade', 'Durch Dachhaut', 'Alter Schornstein (stillgelegt)', 'Durch Wohnbereiche', 'Leerrohr vorhanden'] },
        { k: 'dc_laenge', l: 'DC-Kabellänge Hauseintritt bis Wechselrichter', t: 'num', req: 1, u: 'm' },
        { k: 'gleiches_gebaeude', l: 'Module auf dem Gebäude mit Speicher / Zählerschrank?', t: 'yn', req: 1 },
        { k: 'abstand_gebaeude', l: 'Abstand zwischen den Gebäuden', t: 'num', u: 'm', show: d => d.gleiches_gebaeude === 'Nein' },
        { k: 'foto_gebaeude', l: 'Foto: Gebäude frontal, Höhe bis Dachrinne erkennbar', t: 'photo', req: 1 },
        { k: 'foto_dach', l: 'Fotos: alle Dachflächen (N, O, S, W), mit Abstand oder Drohne', t: 'photo', req: 1 },
        { k: 'foto_dachneigung', l: 'Foto: Messung Dachneigung', t: 'photo', req: 1 },
        { k: 'foto_ziegel', l: 'Fotos: Ziegel Vorder- und Rückseite mit Zollstock', t: 'photo', req: 1, show: d => /ziegel|stein|Biber/i.test(d.eindeckung || '') },
        { k: 'foto_dachstuhl', l: 'Fotos: Dachstuhl mit Zollstock (oder Bauunterlagen)', t: 'photo', req: 1 },
        { k: 'foto_kabelweg_dc', l: 'Fotos / Video: DC-Kabelweg vom Dach bis Wechselrichter', t: 'photo', req: 1 },
        { k: 'foto_verschattung', l: 'Fotos: Verschattungsobjekte', t: 'photo', req: 1, show: d => d.verschattung === 'Ja' },
        { k: 'foto_blitzschutz', l: 'Fotos: Blitzschutzanlage', t: 'photo', req: 1, show: d => d.blitzschutz === 'Ja' },
        { k: 'foto_ersatzziegel', l: 'Foto: Ersatzziegel', t: 'photo' }
      ]
    },
    {
      id: 'baustelle', pv: 1, t: 'Rundgang: Gerüst & Logistik', ph: 'Rundgang',
      f: [
        { k: 'geruest_durch', l: 'Gerüst gestellt durch', t: 'sel', req: 1, o: ['Fachbetrieb (im Angebot)', 'Kunde (BG-konform)'] },
        { k: 'geruest_seiten', l: 'Gerüst an Seite', t: 'multi', req: 1, o: ['Nord', 'Ost', 'Süd', 'West'] },
        { k: 'geruest_mass', l: 'Gerüst Länge × Höhe', t: 'text', u: 'm' },
        { k: 'geruest_hindernis', l: 'Hindernisse (Kellertreppe, Teich, Beete, Hanglage, Anbauten)?', t: 'yn', req: 1 },
        { k: 'fassade_gedaemmt', l: 'Außenfassade gedämmt (Verankerung)?', t: 'yn', req: 1 },
        { k: 'gehweg', l: 'Gerüst auf öffentlichem Gehweg / blockiert Zufahrt (Genehmigung)?', t: 'yn', req: 1 },
        { k: 'anlieferzone', l: 'Anlieferzone für 3–4 Paletten vorhanden?', t: 'yn', req: 1 },
        { k: 'lager', l: 'Sichere, ebenerdige Lagermöglichkeit (bis 7 Tage)?', t: 'yn', req: 1 },
        { k: 'lbo_abstand', l: 'Abstand zum Nachbargrundstück nach Landesbauordnung eingehalten?', t: 'sel', req: 1, o: YNU },
        { k: 'mastr', l: 'Marktstammdatenregister', t: 'sel', o: ['Durch Fachbetrieb', 'Kunde selbst'] },
        { k: 'foto_geruest', l: 'Fotos: Gerüststandort und Dachseiten links / rechts', t: 'photo', req: 1 },
        { k: 'foto_anlieferung', l: 'Fotos: Anlieferzone und Lagermöglichkeit', t: 'photo', req: 1 },
        { k: 'foto_zufahrt', l: 'Foto: Zufahrt / Gehweg', t: 'photo', show: d => d.gehweg === 'Ja' }
      ]
    },
    {
      id: 'loesung', t: 'Lösung & Planung', ph: 'Phase 4 · Nutzen statt Datenblatt (ca. 20 %)',
      guide: 'Nur zeigen, was zu den genannten Zielen passt. Merkmal → Vorteil → Nutzen, und das Zielbild des Kunden wörtlich wieder aufgreifen. Ergebnisse unter „Auswertung“.',
      f: [
        { pv: 1, k: 'pv_modul_typ', l: 'Modul (Hersteller / Typ)', t: 'text', dl: ['Aiko', 'LONGi', 'JA Solar', 'Trina Solar', 'Jinko Solar', 'Qcells', 'Meyer Burger', 'SoliTek', 'Solarwatt', 'Heckert'] },
        { pv: 1, k: 'pv_modul_wp', l: 'Modulleistung', t: 'num', u: 'Wp', def: 450 },
        { pv: 1, k: 'pv_module', l: 'Module gesamt (leer = Summe der Dachflächen)', t: 'num', u: 'Stück' },
        { pv: 1, k: 'speicher_kwh', l: 'Speicher nutzbar', t: 'num', u: 'kWh' },
        { pv: 1, k: 'wr_kw', l: 'Wechselrichter', t: 'num', u: 'kW' },
        { k: 'wp_geplant', l: 'Wärmepumpe zusätzlich einplanen?', t: 'yn', def: 'Ja', show: d => !d.projekt },
        { wp: 1, k: 'wp_modell', l: 'Wärmepumpe (Hersteller / Modell / Kältemittel)', t: 'text', dl: ['Viessmann Vitocal 250-A (R290)', 'Vaillant aroTHERM plus (R290)', 'Buderus Logatherm WLW186i (R290)', 'Wolf CHA (R290)', 'Stiebel Eltron WPL-A (R290)', 'Bosch Compress 7800i (R290)', 'Daikin Altherma 3 (R32)', 'Panasonic Aquarea (R290)', 'NIBE S2125 (R290)', 'LG Therma V (R290)', 'Samsung EHS Mono (R290)', 'Lambda EU-L (R290)'], show: d => d.wp_geplant !== 'Nein' },
        { wp: 1, k: 'wp_kw', l: 'Wärmepumpe Heizleistung (A-7/W35 bzw. Norm)', t: 'num', u: 'kW', show: d => d.wp_geplant !== 'Nein' },
        { wp: 1, k: 'jaz', l: 'Jahresarbeitszahl (leer = aus Vorlauftemperatur)', t: 'num', show: d => d.wp_geplant !== 'Nein' },
        { pv: 1, k: 'preis_pv', l: 'Angebotspreis PV inkl. Speicher (0 % MwSt.)', t: 'num', u: '€' },
        { wp: 1, k: 'preis_wp', l: 'Angebotspreis Wärmepumpe brutto, vor Förderung', t: 'num', u: '€', show: d => d.wp_geplant !== 'Nein' },
        { k: 'preis_sonst', l: 'Sonstiges (Zählerschrank, Wallbox, Gerüst extra)', t: 'num', u: '€' },
        { wp: 1, k: 'einkommen', l: 'Zu versteuerndes Haushaltseinkommen (Ø letzte 2 Jahre)', t: 'sel', req: 1, o: ['bis 30.000 €', 'bis 40.000 €', 'bis 50.000 €', 'bis 60.000 €', 'über 60.000 €', 'keine Angabe'], show: d => d.wp_geplant !== 'Nein' },
        { wp: 1, k: 'antrag_datum', l: 'Geplantes Datum Förderantrag (KfW 458)', t: 'date', show: d => d.wp_geplant !== 'Nein' },
        { wp: 1, k: 'opp_aktiv', l: 'Opportunitätskosten einrechnen (Alternative: neue fossile Heizung)', t: 'check' },
        { wp: 1, k: 'opp_preis', l: 'Kosten Erneuerung Gasheizung / Ölheizung inkl. Montage', t: 'num', u: '€', def: 14000, show: d => d.opp_aktiv },
        { wp: 1, k: 'opp_jahr', l: 'Erneuerung fällig in Jahr (1 = sofort)', t: 'num', show: d => d.opp_aktiv },
        { k: 'fk_betrag', l: 'Fremdkapital (Kredit)', t: 'num', u: '€' },
        { k: 'fk_zins', l: 'Sollzins', t: 'num', u: '% p. a.', show: d => +d.fk_betrag > 0 },
        { k: 'fk_jahre', l: 'Laufzeit', t: 'num', u: 'Jahre', show: d => +d.fk_betrag > 0 },
        { k: '_live_loesung', t: 'live', id: 'loesung' }
      ]
    },
    {
      id: 'abschluss', t: 'Einwände & nächste Schritte', ph: 'Phase 5 · Abschluss (ca. 10 %)',
      guide: 'Einwand zuerst emotional anerkennen („Ich verstehe gut, dass Ihnen das wichtig ist …“), dann sachlich. Immer mit festem nächstem Termin gehen.',
      f: [
        { k: 'einwaende', l: 'Einwände und Antworten', t: 'rows', einw: 1, min: 1, c: [{ k: 'e', l: 'Einwand', t: 'text' }, { k: 'a', l: 'Antwort / Gegenfrage', t: 'text' }, { k: 'st', l: 'Status', t: 'sel', o: ['geklärt', 'offen'] }] },
        { k: 'bed5', l: 'Was brauchen Sie noch, um eine Entscheidung treffen zu können?', t: 'ta', lt: { rot: 'Was brauchen Sie noch von mir, um das heute entscheiden zu können?', blau: 'Welche Informationen benötigen Sie noch, um eine fundierte Entscheidung treffen zu können?', gruen: 'Was würde Ihnen helfen, am Ende mit einem wirklich guten Gefühl Ja zu sagen?', gelb: 'Was müsste heute passieren, damit Sie sagen: Das will ich jetzt angehen?' } },
        { k: 'abschlussfrage', l: 'Abschlussfrage gestellt, Reaktion des Kunden', t: 'ta' },
        { k: 'naechster_schritt', l: 'Nächster Schritt', t: 'sel', req: 1, o: ['Angebotsbesprechung', 'Technischer Vor-Ort-Termin', 'Auftrag erteilt', 'Bedenkzeit', 'Kein Interesse'] },
        { k: 'folgetermin', l: 'Folgetermin (Datum und Uhrzeit)', t: 'dt', req: 1, show: d => !['Kein Interesse', 'Auftrag erteilt'].includes(d.naechster_schritt) },
        { k: 'unterlagen', l: 'Unterlagen, die der Kunde nachreicht', t: 'multi', o: ['Ausweis Vorder- und Rückseite', 'Grundbuchauszug', 'Meldebescheinigung', 'Einkommensteuerbescheide (2 Jahre, ggf. Partner)', 'Vollmacht Netzanmeldung', 'Bauplan / Grundriss', 'Strom- und Heizkostenabrechnungen', 'Schornsteinfeger-Protokoll', 'Energieausweis'] },
        { wp: 1, k: 'kfw_konto', l: 'KfW-Konto gemeinsam angelegt?', t: 'yn', show: d => d.wp_geplant !== 'Nein' },
        { k: 'fb_note', l: 'Wie bewerten Sie den heutigen Termin? (1–10)', t: 'sel', o: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'] },
        { k: 'fb_fehlte', l: 'Was fehlt Ihnen für eine 10?', t: 'ta', show: d => d.fb_note !== '10', hint: 'Hier kommen oft die versteckten Einwände. Nachfragen und oben als Einwand erfassen.' },
        { k: 'fb_highlight', l: 'Was war heute Ihr Highlight?', t: 'ta' },
        { k: 'empfehlung', l: 'Würden Sie uns weiterempfehlen? Kennen Sie jemanden mit ähnlicher Situation?', t: 'ta' },
        { k: 'bemerkungen', l: 'Bemerkungen', t: 'ta' },
        { k: 'ok_angaben', l: 'Angaben nach bestem Wissen vollständig und richtig', t: 'check', req: 1 },
        { k: 'ok_dsgvo', l: 'Einwilligung zur Verarbeitung und projektbezogenen Weitergabe der Daten liegt vor', t: 'check', req: 1 },
        { k: 'sig_kunde', l: 'Unterschrift Kunde', t: 'sig', req: 1 },
        { k: 'sig_berater', l: 'Unterschrift Berater', t: 'sig' }
      ]
    }
  ];
  // Sichtbarkeit: Bedingung + Projektart (PV / WP)
  const SVIS = (s, d) => !(s.pv && !needPV(d)) && !(s.wp && !needWP(d));
  const VIS = (f, d) => !(f.pv && !needPV(d)) && !(f.wp && !needWP(d)) && (!f.show || !!f.show(d)) && SVIS(SEC_OF[f.k] || {}, d);
  const REQ = (f, d) => f.req === 'wp' ? needWP(d) : !!f.req;
  const SEC_OF = {};
  S.forEach(s => s.f.forEach(f => SEC_OF[f.k] = s));
  window.VIS = VIS; window.SVIS = SVIS; window.REQ = REQ; window.needPV = needPV; window.needWP = needWP; window.zsVorschlag = zsVorschlag; window.ZS_ERG = ZS_ERG;
  window.SCHEMA = S;
  window.FIELDS = {};
  S.forEach(s => s.f.forEach(f => { f.sec = s.id; window.FIELDS[f.k] = f; }));
})();
