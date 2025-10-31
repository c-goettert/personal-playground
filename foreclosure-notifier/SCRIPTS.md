# 📜 Available Scripts

Kurzer Überblick über die npm-Skripte in diesem Projekt.

---

## 🚀 Laufzeit

### `npm start`
```bash
npm start
```
- Führt `run-once.js` aus
- Initialisiert Datenbank & SMTP und startet einen Crawl
- Läuft einmal durch (kein persistenter Prozess)
- Ideal für lokale Tests oder manuelle Läufe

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

---

## 💡 Tipps

- Logs lokal ansehen: `tail -f logs/combined.log`
- Datenbank zurücksetzen: `rm data/foreclosures.db`
- Docker-Workflow siehe `DOCKER-SETUP.md`

Viele langfristige Aufgaben (Deployment, Scheduling) laufen inzwischen über Docker und Cron auf der Synology – npm-Skripte werden hauptsächlich für lokale Tests benötigt.

