# Holst ESM – Datenerfassung (Offline-Web-App)

Installierbare Web-App (PWA) für die Vor-Ort-Datenerfassung bei Heizung, PV und Speicher.

- Läuft nach dem ersten Öffnen offline (Service Worker); Daten und Fotos bleiben auf dem Gerät (IndexedDB).
- Fragebogen in Gesprächsreihenfolge mit Pflichtfeldern und Pflichtfotos (`schema.js`).
- Rechenkern: Heizlast, WP, PV mit Stundensimulation, Wirtschaftlichkeit, KfW 458 (`calc.js`).
- Export: PDF-Kundenkartei, Blanko-Bogen mit Rechenblatt (`pdf.js`, jsPDF 2.5.1), CSV, JSON.
- Wetterabgleich online über Open-Meteo (Gradtage, Einstrahlung).

**Installieren auf iPhone/iPad:** Adresse in Safari öffnen → Teilen → „Zum Home-Bildschirm“.

Keine Kundendaten im Repository.
