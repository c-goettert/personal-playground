# 📜 Available Scripts

Kurzer Überblick über die npm-Skripte in diesem Projekt.

---

## 🚀 Haupt-Scripts (für Cron/Task Scheduler)

### `npm run crawl`
```bash
npm run crawl
```
- Crawlt alle konfigurierten Gerichte
- Speichert neue Angebote in die Datenbank
- Aktualisiert bestehende Angebote
- Deaktiviert abgelaufene Angebote (Termin in Vergangenheit)
- Validiert Links und deaktiviert Angebote mit ungültigen Links
- Löscht deaktivierte Angebote die älter als 2 Wochen sind
- **Kein Newsletter-Versand**
- Empfohlen: Täglich ausführen (z.B. 08:00 Uhr)

### `npm run send-newsletters`
```bash
npm run send-newsletters
```
- Lädt aktive Angebote aus den letzten 24 Stunden
- Sendet personalisierte Newsletter basierend auf User-Subscriptions
- **Kein Crawling**
- Empfohlen: 2-3x pro Woche (z.B. Montag, Mittwoch, Freitag um 09:00 Uhr)

---

## 🚀 Legacy/Entwicklung

### `npm start`
```bash
npm start
```
- Führt `run-once.js` aus (veraltet - nutzt `npm run crawl` statt)
- Führt Crawl UND Newsletter-Versand zusammen aus
- Nur für Backwards-Kompatibilität - neue Setup nutzt separate Scripts

### `npm run dev`
```bash
npm run dev
```
- Startet `run-once.js` mit Nodemon
- Führt bei Dateiänderungen automatisch einen weiteren Crawl aus
- Hilfreich beim Entwickeln / Debuggen

---

## 🧪 Tests & Hilfen

### `npm run test-email`
```bash
npm run test-email
```
- Sendet eine Test-E-Mail mit den `.env`-Einstellungen
- Empfohlen nach Änderungen am SMTP-Setup

### `npm run test-all`
```bash
npm run test-all
```
- Crawlt alle konfigurierten Websites
- Sendet eine E-Mail mit *allen* gefundenen Auktionen (unabhängig von Duplikaten)
- Praktisch zum Überprüfen des HTML-Layouts

### `npm run test-duplicates`
```bash
npm run test-duplicates
```
- Führt zwei Crawls hintereinander aus
- Zeigt in der Konsole, dass beim zweiten Lauf keine neuen Auktionen erkannt werden
- Dient zum Verständnis der Duplikat-Logik

### `npm run test-personalized`
```bash
npm run test-personalized
```
- Sendet personalisierte Newsletter an alle Nutzer (alle Auktionen, nicht nur neue)
- Nützlich zum Testen der Newsletter-Funktionalität

---

## 🔧 Utility Scripts

### `npm run import-postal-codes`
```bash
npm run import-postal-codes
```
- Importiert Gemeinde- und Postleitzahlen-Daten aus CSV in `municipalities.json`
- Siehe `IMPORT-MUNICIPALITIES.md` für Details

### `npm run update-images`
```bash
npm run update-images
```
- Crawlt alle Gerichte erneut und aktualisiert bestehende Auktionen mit Bildern
- Nützlich wenn Bild-URLs fehlen oder aktualisiert werden müssen

---

## 💡 Tipps

- Logs lokal ansehen: `tail -f logs/combined.log`
- Datenbank zurücksetzen: `rm data/foreclosures.db`
- Docker-Workflow siehe `DOCKER-SETUP.md`
- Cron-Setup siehe `CRON-SETUP.md`

## 📋 Empfohlene Cron-Konfiguration

**Crawl (täglich):**
```bash
0 8 * * * docker run --rm ... foreclosure-notifier npm run crawl
```

**Newsletter (2-3x pro Woche):**
```bash
0 9 * * 1,3,5 docker run --rm ... foreclosure-notifier npm run send-newsletters
```

Siehe `CRON-SETUP.md` für vollständige Anleitung.

---

Viele langfristige Aufgaben (Deployment, Scheduling) laufen über Docker und Cron auf der Synology. Die separaten Scripts (`crawl` und `send-newsletters`) ermöglichen flexible Zeitpläne und unabhängige Ausführung.

