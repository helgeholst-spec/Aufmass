/* Holst ESM – Datenerfassung: Fragebogen-Schema
   Reihenfolge = Gesprächsablauf (Rapport → Bedarf/Schmerz → Zielbild → Zusammenfassung → Rundgang → Lösung → Abschluss).
   Feldtypen: text num date dt sel multi yn ta check rows photo sig info live sum
   req: Pflicht beim Ersttermin (nur wenn sichtbar). show: Bedingung (d = Daten). */
(function () {
  const YN = ['Ja', 'Nein'];
  const YNU = ['Ja', 'Nein', 'Unsicher'];
  const DAEMM = ['Nein', 'bis 3 cm', 'bis 8 cm', 'bis 12 cm', 'bis 16 cm', 'bis 20 cm', 'über 20 cm', 'unbekannt'];
  const ORIENT = ['S', 'SO', 'SW', 'O', 'W', 'NO', 'NW', 'N'];
  const ETAGE = ['Keller', 'EG', '1. OG', '2. OG', 'DG', 'Garage', 'Außen'];
  const fossil = d => ['Gas', 'Öl', 'Flüssiggas', 'Pellets', 'Scheitholz'].includes(d.heiz_traeger);
  const isOil = d => d.heiz_traeger === 'Öl';

  const S = [
    {
      id: 'start', t: 'Einstieg & Kontakt', ph: 'Phase 1 · Rapport (ca. 10 %)',
      guide: 'Tempo und Lautstärke des Kunden spiegeln, kurzer echter Smalltalk. Dann Agenda setzen: „Ich schlage vor: Erst lerne ich Sie und Ihr Haus kennen, dann schauen wir gemeinsam in Keller, Zählerschrank und aufs Dach, und am Ende rechnen wir zusammen. Etwa 90 Minuten, passt das für Sie?“',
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
        { k: 'entscheider', l: 'Wer entscheidet mit? (Partner, Kinder, Miteigentümer)', t: 'text', req: 1 },
        { k: 'quelle', l: 'Wie sind Sie auf uns aufmerksam geworden?', t: 'sel', o: ['Empfehlung', 'Website', 'Social Media', 'Partnerfirma', 'Messe / Veranstaltung', 'Kaltakquise', 'Sonstiges'] },
        { k: 'erwartung', l: 'Welche Erwartungen haben Sie an den heutigen Termin?', t: 'ta', req: 1 },
        { k: 'vorberatung', l: 'Haben Sie sich schon beraten lassen oder liegen Angebote vor?', t: 'yn', req: 1 },
        { k: 'vorangebote', l: 'Welche Angebote / Anbieter? Was hat Ihnen gefallen, was nicht?', t: 'ta', show: d => d.vorberatung === 'Ja' }
      ]
    },
    {
      id: 'ziele', t: 'Ziele & Motivation', ph: 'Phase 2 · Bedarf und Schmerz (ca. 50 %)',
      guide: 'Wer fragt, der führt: offene W-Fragen, 80 % redet der Kunde. Nachfragen statt erklären („Was genau meinen Sie damit?“). Noch keine Produkte nennen.',
      f: [
        { k: 'motive', l: 'Was ist der Anlass, sich jetzt damit zu beschäftigen?', t: 'multi', req: 1, o: ['Energiekosten senken', 'Unabhängigkeit vom Versorger', 'Heizung alt oder defekt', 'Umwelt / Klima', 'Gesetz / GEG / CO₂-Preis', 'E-Mobilität', 'Notstrom / Versorgungssicherheit', 'Wertsteigerung Immobilie', 'Altersvorsorge / planbare Kosten'] },
        { k: 'konzept_muss', l: 'Was muss Ihr neues Energiekonzept unbedingt erfüllen?', t: 'ta', req: 1 },
        { k: 'heute_stoert', l: 'Was stört Sie heute am meisten an Ihrer Energieversorgung?', t: 'ta', req: 1 },
        { k: 'nichtstun', l: 'Was passiert aus Ihrer Sicht, wenn Sie in den nächsten Jahren nichts verändern?', t: 'ta' },
        { k: 'komponenten', l: 'Woran denken Sie bereits?', t: 'multi', o: ['Photovoltaik', 'Stromspeicher', 'Wärmepumpe', 'Wallbox', 'Notstrom / Ersatzstrom', 'Energiemanagement (HEMS)', 'Dynamischer Stromtarif', 'Klimatisierung'] },
        { k: 'komp_wuensche', l: 'Besondere Wünsche an Komponenten (Marke, Optik, Garantie, Herkunft)?', t: 'ta' },
        { k: 'zeitrahmen', l: 'Bis wann soll das Projekt umgesetzt sein?', t: 'sel', req: 1, o: ['So schnell wie möglich', 'Innerhalb 3 Monaten', 'Innerhalb 6 Monaten', 'Innerhalb 12 Monaten', 'Noch offen'] },
        { k: 'budget', l: 'Gibt es ein Budget, in dem wir planen sollen?', t: 'text' },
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
        { k: 'etagen', l: 'Beheizte Etagen', t: 'num' },
        { k: 'keller', l: 'Keller', t: 'sel', o: ['Voll unterkellert', 'Teilunterkellert', 'Nicht unterkellert'] },
        { k: 'we', l: 'Anzahl Wohneinheiten', t: 'num', req: 1, def: 1 },
        { k: 'we_selbst', l: 'Davon selbst bewohnt', t: 'num', req: 1, def: 1 },
        { k: 'einlieger', l: 'Einliegerwohnung vorhanden?', t: 'yn' },
        { k: 'personen', l: 'Personen im Haushalt', t: 'num', req: 1 },
        { k: 'kind_u18', l: 'Mindestens ein Kind unter 18 im Haushalt?', t: 'yn', req: 1 },
        { k: 'daemm_fassade', l: 'Fassadendämmung', t: 'sel', req: 1, o: DAEMM },
        { k: 'daemm_dach', l: 'Dach- / oberste Geschossdecke gedämmt', t: 'sel', req: 1, o: DAEMM },
        { k: 'daemm_keller', l: 'Kellerdecke / Bodenplatte gedämmt', t: 'sel', req: 1, o: DAEMM },
        { k: 'fenster', l: 'Fensterverglasung', t: 'sel', req: 1, o: ['Einfach', 'Doppel (alt)', 'Zweifach-Wärmeschutz', 'Dreifach-Wärmeschutz'] },
        { k: 'fenster_bj', l: 'Fenster eingebaut (Jahr)', t: 'num' },
        { k: 'sanierung', l: 'Geplante Sanierungen (Dach, Fassade, Fenster, Anbau)?', t: 'ta' },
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
        { k: 'strom_anbieter', l: 'Stromanbieter / Tarif', t: 'text' },
        { k: 'wp_tarif', l: 'Separater Wärmepumpen- / Heizstromzähler?', t: 'yn' },
        { k: 'heiz_traeger', l: 'Womit heizen Sie heute?', t: 'sel', req: 1, o: ['Gas', 'Öl', 'Flüssiggas', 'Pellets', 'Scheitholz', 'Nachtspeicher / Strom direkt', 'Wärmepumpe', 'Fernwärme'] },
        { k: 'heiz_jahre', l: 'Heizenergie der letzten Jahre (Menge laut Abrechnung)', t: 'rows', req: 1, min: 3, c: [{ k: 'jahr', l: 'Jahr', t: 'num' }, { k: 'menge', l: 'Menge', t: 'num' }, { k: 'eur', l: 'Kosten €', t: 'num' }], unit: d => window.CALC ? CALC.heizEinheit(d.heiz_traeger) : '' },
        { k: 'heiz_preis', l: 'Arbeitspreis Heizenergie (brutto)', t: 'num', req: 1, u: d => window.CALC ? CALC.heizPreisEinheit(d.heiz_traeger) : '' },
        { k: 'heiz_gp', l: 'Grundpreis Heizung (brutto)', t: 'num', u: '€/Jahr', show: d => ['Gas', 'Fernwärme', 'Flüssiggas', 'Wärmepumpe', 'Nachtspeicher / Strom direkt'].includes(d.heiz_traeger) },
        { k: 'heiz_ww', l: 'Wird das Warmwasser über die Heizung erzeugt?', t: 'yn', req: 1 },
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
        { k: 'zielbild', l: 'Woran merken Sie in einem Jahr, dass es sich gelohnt hat?', t: 'ta', req: 1 },
        { k: 'prio', l: 'Was ist Ihnen am wichtigsten?', t: 'multi', req: 1, o: ['Wirtschaftlichkeit', 'Möglichst hohe Autarkie', 'Niedrige Investition', 'Planbare Monatskosten', 'Optik', 'Marke / Qualität', 'Garantie und Service', 'Schnelle Umsetzung'] },
        { k: 'notstrom', l: 'Notstrom / Ersatzstrom gewünscht?', t: 'yn' },
        { k: 'smartmeter', l: 'Smart Meter gewünscht?', t: 'yn' },
        { k: 'dyn_tarif', l: 'Dynamischer Stromtarif interessant?', t: 'yn' },
        { k: 'pv_laden', l: 'E-Auto überwiegend tagsüber mit PV-Überschuss laden?', t: 'yn', show: d => d.eauto_geplant === 'Ja' || d.eauto_vorh === 'Ja' }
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
      id: 'heizung', t: 'Rundgang: Heizungskeller', ph: 'Rundgang · Experte, der prüft',
      guide: 'Jetzt als Fachmann prüfen, ob und wie Sie helfen können. Laut mitdenken, kleine Tipps geben (Reziprozität). Sicherheit: nichts Plombiertes öffnen.',
      f: [
        { k: 'heiz_hersteller', l: 'Hersteller / Modell Bestandsheizung', t: 'text', req: 1 },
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
        { k: 'fbh_etagen', l: 'Etagen mit Fußbodenheizung', t: 'text', show: d => (d.verteilung || '').includes('Fußboden') },
        { k: 'vorlauf', l: 'Vorlauftemperatur am kältesten Tag (Regler / Heizkurve)', t: 'num', u: '°C' },
        { k: 'heizkreise', l: 'Anzahl Heizkreise', t: 'num', req: 1 },
        { k: 'hk_anzahl', l: 'Anzahl Heizkörper', t: 'num', req: 1, show: d => d.verteilung !== 'Fußbodenheizung' },
        { k: 'heizkoerper', l: 'Heizkörperliste (Höhe × Breite × Tiefe in mm)', t: 'rows', min: 4, c: [{ k: 'etage', l: 'Etage', t: 'text' }, { k: 'raum', l: 'Raum', t: 'text' }, { k: 'typ', l: 'Typ', t: 'text' }, { k: 'mass', l: 'H × B × T', t: 'text' }], show: d => d.verteilung !== 'Fußbodenheizung' },
        { k: 'hydr_abgleich', l: 'Hydraulischer Abgleich durchgeführt?', t: 'sel', o: YNU },
        { k: 'rohr_daemmung', l: 'Rohrleitungen gedämmt?', t: 'sel', o: ['Ja', 'Teilweise', 'Nein'] },
        { k: 'rohr_dn', l: 'Rohrdimension Vor-/Rücklauf am Kessel', t: 'text' },
        { k: 'heizraum_ort', l: 'Standort Heizungsraum', t: 'sel', req: 1, o: ['Keller', 'EG', 'OG', 'DG', 'Hausanschlussraum', 'Garage', 'Sonstiges'] },
        { k: 'heizraum_mass', l: 'Heizungsraum L × B × H', t: 'text', u: 'cm' },
        { k: 'heizraum_aussenwand', l: 'Heizungsraum an Außenwand?', t: 'yn', req: 1 },
        { k: 'durchgang', l: 'Schmalste Durchgangsstelle bis Heizungsraum', t: 'num', req: 1, u: 'cm' },
        { k: 'platz_inneneinheit', l: 'Wandfläche für Inneneinheit / Hydraulik frei?', t: 'sel', o: YNU },
        { k: 'oel_tank', l: 'Öltank: Volumen und Ort', t: 'text', show: isOil },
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
      id: 'wp_aussen', t: 'Rundgang: Aufstellort Wärmepumpe', ph: 'Rundgang',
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
        { k: 'zs_tab', l: 'Zählerschrank entspricht aktueller TAB (Zählerplatz mit Platz, SLS)?', t: 'sel', req: 1, o: YNU },
        { k: 'zs_platz', l: 'Platz für zusätzlichen Zählerschrank (600 × 1100 mm)?', t: 'sel', o: YNU, show: d => d.zs_tab !== 'Ja' },
        { k: 'uv', l: 'Unterverteilungen vorhanden?', t: 'sel', o: YNU },
        { k: 'pas', l: 'Potentialausgleichsschiene + Fundamenterder vorhanden?', t: 'sel', req: 1, o: YNU },
        { k: 'nullung', l: 'Klassische Nullung (TN-C, alte Installation)?', t: 'sel', o: YNU },
        { k: 'hak_art', l: 'Netzanschluss', t: 'sel', req: 1, o: ['HAK Hausanschlusskasten', 'HAS Hausanschlusssäule', 'ZAS Zähleranschlusssäule', 'Trafostation'] },
        { k: 'hak_ort', l: 'Lage Netzanschluss', t: 'sel', req: 1, o: ['Im Haus', 'Am Haus', 'An der Grundstücksgrenze'] },
        { k: 'hak_zuleitung', l: 'Zuleitung', t: 'sel', req: 1, o: ['Erdkabel', 'Freileitung'] },
        { k: 'hak_sicherung', l: 'Hausanschlusssicherung', t: 'num', u: 'A' },
        { k: 'hak_zs_m', l: 'Entfernung Netzanschluss bis Zählerschrank', t: 'num', u: 'm' },
        { k: 'zaehler', l: 'Zähler (alle)', t: 'rows', req: 1, min: 2, c: [{ k: 'art', l: 'Art', t: 'text' }, { k: 'nr', l: 'Zählernummer', t: 'text' }, { k: 'stand', l: 'Stand', t: 'num' }] },
        { k: 'zaehler_zusammen', l: 'Zähler zusammenlegen?', t: 'yn', show: d => (d.zaehler || []).filter(r => r && (r.nr || r.art)).length > 1 },
        { k: 'grossverbr', l: 'Großverbraucher über 3,6 kW (Durchlauferhitzer, Sauna, Pool, Wallbox …)', t: 'rows', min: 1, c: [{ k: 'art', l: 'Art', t: 'text' }, { k: 'anz', l: 'Stück', t: 'num' }, { k: 'kw', l: 'kW', t: 'num' }] },
        { k: 'bestand_pv', l: 'Bestehende PV-Anlage?', t: 'yn', req: 1 },
        { k: 'bestand_pv_daten', l: 'Bestands-PV: kWp, Wechselrichter, Inbetriebnahme, Einspeiseart', t: 'ta', req: 1, show: d => d.bestand_pv === 'Ja' },
        { k: 'bestand_pv_integr', l: 'Bestands-PV in Eigenverbrauch integrieren?', t: 'yn', show: d => d.bestand_pv === 'Ja' },
        { k: 'weitere_erzeuger', l: 'Weitere Erzeuger (BHKW, Wind, Balkonkraftwerk)', t: 'text' },
        { k: 'speicher_ort', l: 'Geplanter Standort Speicher / Wechselrichter', t: 'text', req: 1 },
        { k: 'speicher_etage', l: 'Etage Speicher / Wechselrichter', t: 'sel', req: 1, o: ETAGE },
        { k: 'speicher_temp', l: 'Standort frostfrei und unter 40 °C?', t: 'yn', req: 1 },
        { k: 'speicher_abstaende', l: 'Abstände eingehalten (HAK und Zählerschrank 1,2 m, Wasserzähler 0,5 m, Zugang 80 × 55 cm)?', t: 'yn', req: 1 },
        { k: 'kabel_speicher_zs', l: 'Kabellänge Speicher bis Zählerschrank', t: 'num', req: 1, u: 'm' },
        { k: 'durchbrueche', l: 'Wanddurchbrüche Speicher bis Zählerschrank', t: 'num', u: 'Stück' },
        { k: 'netzempfang', l: 'Mobilfunkempfang am Zähler / Speicher', t: 'sel', req: 1, o: ['Sehr gut (4 Balken)', 'Gut (3)', 'Ausreichend (2)', 'Schwach (1)', 'Kein Netz'] },
        { k: 'lan', l: 'Internet am Speicherstandort', t: 'sel', req: 1, o: ['LAN vorhanden', 'WLAN gut', 'WLAN schwach', 'dLAN / Powerline', 'Nichts'] },
        { k: 'wallbox_vorh', l: 'Wallbox vorhanden?', t: 'yn', req: 1 },
        { k: 'wallbox_daten', l: 'Wallbox: Hersteller, Modell, Leistung', t: 'text', show: d => d.wallbox_vorh === 'Ja' },
        { k: 'wallbox_gew', l: 'Neue Wallbox gewünscht?', t: 'yn', req: 1 },
        { k: 'wallbox_m', l: 'Entfernung Wallbox bis Zählerschrank', t: 'num', u: 'm', req: 1, show: d => d.wallbox_gew === 'Ja' },
        { k: 'wmsb', l: 'Wettbewerblicher Messstellenbetreiber gewünscht?', t: 'yn' },
        { k: 'foto_zs_zu', l: 'Foto: Zählerschrank geschlossen, gerade von vorn', t: 'photo', req: 1 },
        { k: 'foto_zs_offen', l: 'Foto: Zählerschrank vollständig geöffnet', t: 'photo', req: 1 },
        { k: 'foto_zs_oben', l: 'Foto: oberer Anschlussraum', t: 'photo', req: 1 },
        { k: 'foto_zs_unten', l: 'Foto: unterer Anschlussraum', t: 'photo', req: 1 },
        { k: 'foto_sls', l: 'Foto: Hauptschalter / SLS / Vorsicherungen', t: 'photo', req: 1 },
        { k: 'foto_hak', l: 'Foto: Hausanschlusskasten mit Sicherungsgröße', t: 'photo', req: 1 },
        { k: 'foto_zaehler', l: 'Fotos: alle Zähler (Nummer und Stand lesbar)', t: 'photo', req: 1 },
        { k: 'foto_pas', l: 'Foto: Potentialausgleichsschiene / Erdung', t: 'photo', req: 1 },
        { k: 'foto_speicher_ort', l: 'Fotos: Standort Speicher / Wechselrichter', t: 'photo', req: 1 },
        { k: 'foto_kabelweg_ac', l: 'Fotos / Video: Kabelweg Speicher bis Zählerschrank', t: 'photo', req: 1 },
        { k: 'foto_netz', l: 'Screenshot: Mobilfunkempfang am Standort', t: 'photo', req: 1 },
        { k: 'foto_uv', l: 'Fotos: Unterverteilung / Sicherungen', t: 'photo', show: d => d.uv === 'Ja' },
        { k: 'foto_wallbox', l: 'Fotos: Wallbox-Standort / Typenschild', t: 'photo', req: 1, show: d => d.wallbox_vorh === 'Ja' || d.wallbox_gew === 'Ja' },
        { k: 'foto_grossverbr', l: 'Fotos: Typenschilder Großverbraucher', t: 'photo', show: d => (d.grossverbr || []).some(r => r && r.art) },
        { k: 'foto_bestand_pv', l: 'Fotos: Bestands-PV, Wechselrichter-Typenschilder, Unterlagen', t: 'photo', req: 1, show: d => d.bestand_pv === 'Ja' }
      ]
    },
    {
      id: 'dach', t: 'Rundgang: Dach', ph: 'Rundgang',
      guide: 'Dachneigung mit dem Smartphone messen. Ziegel von vorn und hinten mit Zollstock fotografieren. Pro Dachfläche eine Zeile.',
      f: [
        { k: 'dachform', l: 'Dachform', t: 'sel', req: 1, o: ['Satteldach', 'Walmdach', 'Pultdach', 'Flachdach', 'Zeltdach', 'Mansarddach', 'Sonstiges'] },
        { k: 'dachflaechen', l: 'Dachflächen (Breite und Traufe–First in m, Module = geplante Belegung)', t: 'rows', req: 1, min: 2, c: [{ k: 'name', l: 'Fläche', t: 'text' }, { k: 'ori', l: 'Richtung', t: 'sel', o: ORIENT }, { k: 'neig', l: 'Neigung °', t: 'num' }, { k: 'br', l: 'Breite m', t: 'num' }, { k: 'tf', l: 'Traufe–First m', t: 'num' }, { k: 'mod', l: 'Module', t: 'num' }] },
        { k: 'traufhoehe', l: 'Traufhöhe', t: 'num', req: 1, u: 'm' },
        { k: 'eindeckung', l: 'Dacheindeckung', t: 'sel', req: 1, o: ['Tonziegel', 'Betondachstein', 'Schiefer', 'Biberschwanz', 'Trapezblech', 'Stehfalz / Blech', 'Wellplatten / Faserzement', 'Bitumen / Schindel', 'Folie / Kies (Flachdach)', 'Gründach', 'Sonstiges'] },
        { k: 'asbest', l: 'Verdacht auf Asbest (Faserzement vor 1993)?', t: 'yn', req: 1, show: d => d.eindeckung === 'Wellplatten / Faserzement' },
        { k: 'blech_staerke', l: 'Blechstärke (Alu ≥ 0,7 mm, Stahl ≥ 0,5 mm)', t: 'num', u: 'mm', show: d => /blech/i.test(d.eindeckung || '') },
        { k: 'ziegel_typ', l: 'Ziegel: Hersteller und Typ', t: 'text', req: 1, show: d => /ziegel|stein|Biber/i.test(d.eindeckung || '') },
        { k: 'ziegel_mass', l: 'Ziegel-Deckmaß (sichtbar) L × B', t: 'text', u: 'cm', req: 1, show: d => /ziegel|stein|Biber/i.test(d.eindeckung || '') },
        { k: 'ziegel_lage', l: 'Ziegel sind …', t: 'sel', req: 1, o: ['lose gelegt', 'First vermörtelt', 'komplett vermörtelt', 'verklammert', 'verschraubt', 'geklebt', 'nicht erkennbar'], show: d => /ziegel|stein|Biber/i.test(d.eindeckung || '') },
        { k: 'ersatzziegel', l: 'Ersatzziegel vorhanden (Anzahl, inkl. Ortgang / First)', t: 'text', req: 1 },
        { k: 'dach_alter', l: 'Dach eingedeckt im Jahr', t: 'num' },
        { k: 'dach_sanierung', l: 'Dachsanierung geplant oder nötig?', t: 'yn', req: 1 },
        { k: 'dachstuhl_einsehbar', l: 'Dachstuhl einsehbar?', t: 'yn', req: 1 },
        { k: 'sparren', l: 'Sparren: Abstand / Breite / Höhe', t: 'text', u: 'cm', req: 1, show: d => d.dachstuhl_einsehbar === 'Ja' },
        { k: 'sparren_mat', l: 'Material Dachstuhl', t: 'sel', o: ['Holz', 'Metall', 'Beton', 'Sonstiges'] },
        { k: 'aufsparren', l: 'Aufsparrendämmung (Art, Höhe)', t: 'text' },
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
      id: 'baustelle', t: 'Rundgang: Gerüst & Logistik', ph: 'Rundgang',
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
        { k: 'pv_modul_typ', l: 'Modul (Hersteller / Typ)', t: 'text' },
        { k: 'pv_modul_wp', l: 'Modulleistung', t: 'num', u: 'Wp', def: 450 },
        { k: 'pv_module', l: 'Module gesamt (leer = Summe der Dachflächen)', t: 'num', u: 'Stück' },
        { k: 'speicher_kwh', l: 'Speicher nutzbar', t: 'num', u: 'kWh' },
        { k: 'wr_kw', l: 'Wechselrichter', t: 'num', u: 'kW' },
        { k: 'wp_geplant', l: 'Wärmepumpe einplanen?', t: 'yn', def: 'Ja' },
        { k: 'wp_modell', l: 'Wärmepumpe (Hersteller / Modell / Kältemittel)', t: 'text', show: d => d.wp_geplant !== 'Nein' },
        { k: 'wp_kw', l: 'Wärmepumpe Heizleistung (A-7/W35 bzw. Norm)', t: 'num', u: 'kW', show: d => d.wp_geplant !== 'Nein' },
        { k: 'jaz', l: 'Jahresarbeitszahl (leer = aus Vorlauftemperatur)', t: 'num', show: d => d.wp_geplant !== 'Nein' },
        { k: 'preis_pv', l: 'Angebotspreis PV inkl. Speicher (0 % MwSt.)', t: 'num', u: '€' },
        { k: 'preis_wp', l: 'Angebotspreis Wärmepumpe brutto, vor Förderung', t: 'num', u: '€', show: d => d.wp_geplant !== 'Nein' },
        { k: 'preis_sonst', l: 'Sonstiges (Zählerschrank, Wallbox, Gerüst extra)', t: 'num', u: '€' },
        { k: 'einkommen', l: 'Zu versteuerndes Haushaltseinkommen (Ø letzte 2 Jahre)', t: 'sel', req: 1, o: ['bis 30.000 €', 'bis 40.000 €', 'bis 50.000 €', 'bis 60.000 €', 'über 60.000 €', 'keine Angabe'], show: d => d.wp_geplant !== 'Nein' },
        { k: 'antrag_datum', l: 'Geplantes Datum Förderantrag (KfW 458)', t: 'date', show: d => d.wp_geplant !== 'Nein' },
        { k: 'opp_aktiv', l: 'Opportunitätskosten einrechnen (Alternative: neue fossile Heizung)', t: 'check' },
        { k: 'opp_preis', l: 'Kosten Erneuerung Gasheizung / Ölheizung inkl. Montage', t: 'num', u: '€', def: 14000, show: d => d.opp_aktiv },
        { k: 'opp_jahr', l: 'Erneuerung fällig in Jahr (1 = sofort)', t: 'num', show: d => d.opp_aktiv },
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
        { k: 'einwaende', l: 'Einwände und Antworten', t: 'rows', min: 2, c: [{ k: 'e', l: 'Einwand', t: 'text' }, { k: 'a', l: 'Antwort / Status', t: 'text' }] },
        { k: 'naechster_schritt', l: 'Nächster Schritt', t: 'sel', req: 1, o: ['Angebotsbesprechung', 'Technischer Vor-Ort-Termin', 'Auftrag erteilt', 'Bedenkzeit', 'Kein Interesse'] },
        { k: 'folgetermin', l: 'Folgetermin (Datum und Uhrzeit)', t: 'dt', req: 1, show: d => !['Kein Interesse', 'Auftrag erteilt'].includes(d.naechster_schritt) },
        { k: 'unterlagen', l: 'Unterlagen, die der Kunde nachreicht', t: 'multi', o: ['Ausweis Vorder- und Rückseite', 'Grundbuchauszug', 'Meldebescheinigung', 'Einkommensteuerbescheide (2 Jahre, ggf. Partner)', 'Vollmacht Netzanmeldung', 'Bauplan / Grundriss', 'Strom- und Heizkostenabrechnungen', 'Schornsteinfeger-Protokoll', 'Energieausweis'] },
        { k: 'kfw_konto', l: 'KfW-Konto gemeinsam angelegt?', t: 'yn', show: d => d.wp_geplant !== 'Nein' },
        { k: 'fb_note', l: 'Wie bewerten Sie den heutigen Termin? (1–10)', t: 'sel', o: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'] },
        { k: 'fb_highlight', l: 'Was war heute Ihr Highlight?', t: 'ta' },
        { k: 'fb_fehlte', l: 'Was fehlte zur 10?', t: 'ta', show: d => d.fb_note && +d.fb_note < 10 },
        { k: 'empfehlung', l: 'Würden Sie uns weiterempfehlen? Kennen Sie jemanden mit ähnlicher Situation?', t: 'ta' },
        { k: 'bemerkungen', l: 'Bemerkungen', t: 'ta' },
        { k: 'ok_angaben', l: 'Angaben nach bestem Wissen vollständig und richtig', t: 'check', req: 1 },
        { k: 'ok_dsgvo', l: 'Einwilligung zur Verarbeitung und projektbezogenen Weitergabe der Daten liegt vor', t: 'check', req: 1 },
        { k: 'sig_kunde', l: 'Unterschrift Kunde', t: 'sig', req: 1 },
        { k: 'sig_berater', l: 'Unterschrift Berater', t: 'sig' }
      ]
    }
  ];
  window.SCHEMA = S;
  window.FIELDS = {};
  S.forEach(s => s.f.forEach(f => { f.sec = s.id; window.FIELDS[f.k] = f; }));
})();
