# 🏠 Foreclosure Notifier

Automatischer Web-Crawler für Zwangsversteigerungen mit E-Mail-Benachrichtigungen. Der Dienst läuft lokal zum Testen und täglich auf einer Synology DS224+ über Docker.

---

## 📚 Dokumentation

- **[⚡ Quickstart Guide](QUICKSTART.md)** – Lokale Einrichtung & Tests
- **[🐳 Docker Setup](DOCKER-SETUP.md)** – Image bauen, übertragen und auf der Synology starten
- **[⏰ Cron Setup](CRON-SETUP.md)** – Docker-Container täglich per Aufgabenplanung ausführen
- **[🖥️ React Frontend](README-REACT.md)** – Dev-Server & Build-Pipeline für das Dashboard
- **[📝 Changelog](CHANGELOG.md)** – Versionshistorie

---

## ✨ Features

- 🕷️ Automatisches Web-Crawling mit Puppeteer
- 📧 HTML-E-Mails mit Titel, Ort, Termin, Verkehrswert und Bild-Link
- 💾 SQLite-Datenbank zur Duplikat-Erkennung
- ⏰ Docker + Cron Job für einen einmaligen Lauf pro Tag
- 🪵 Strukturierte Logs mit Winston
- 🗺️ React-Dashboard zum Verwalten von Abonnements, Gemeinden und Postleitzahlen
- 🗂️ Pflege von Gerichten und Suchgebieten über `src/config/courts.json` und `data/municipalities.json`

---

## 🚀 Schnellstart

Voraussetzungen: Node.js ≥ 18, npm, SMTP-Zugangsdaten.

### Einmaliger Lauf (CLI / Cron-kompatibel)

```bash
# Repository klonen
git clone <repository-url>
cd foreclosure-notifier

# Abhängigkeiten installieren
npm install

# Konfigurationsdatei anlegen
cp env.example .env
# ... SMTP & Ziel-Websites in .env eintragen ...

# Test-Mail senden
npm run test-email

# Einmalige Ausführung (z. B. für manuelle Tests)
npm start
```

Die Skripte `test-all-auctions.js` und `test-new-auctions-only.js` helfen beim Testen des E-Mail-Layouts bzw. der Duplikaterkennung.

---

### Fullstack-Entwicklung mit React-Dashboard

```bash
# Abhängigkeiten installieren (falls noch nicht geschehen)
npm install

# Backend-API (Express) + Vite-Dev-Server gemeinsam starten
npm run dev-server

# Frontend aufrufen
# React-App:    http://localhost:5173
# Backend-API:  http://localhost:3000
```

Für einen Production-Build siehe Abschnitt „Deployment“ oder `README-REACT.md`.

---

## ⚙️ Wichtige Umgebungsvariablen

```env
SMTP_HOST=mail.example.com
SMTP_PORT=25
SMTP_USER=your-email@example.com
SMTP_PASS=your-password
NOTIFICATION_EMAIL=recipient@example.com

DATABASE_PATH=./data/foreclosures.db
CRAWL_INTERVAL=0 8 * * *
USER_AGENT=Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36

LOG_LEVEL=info
LOG_FILE=./logs/foreclosure-notifier.log

SERVER_PORT=3000
BASE_URL=http://localhost:3000
SESSION_SECRET=change-me-in-production

# Für Legacy-Kompatibilität (bevorzugt: Konfiguration über courts.json)
TARGET_WEBSITES=https://versteigerungspool.de/amtsgerichte/mannheim.2739/zwangsversteigerungen
```

`CRAWL_INTERVAL` wird lokal von `src/index.js` ausgewertet. Der Docker-Workflow nutzt stattdessen einen Cron-Job auf der Synology.

Gerichte und Gemeinden werden in `src/config/courts.json` bzw. `data/municipalities.json` gepflegt. Zum Import aktueller Postleitzahlen kann das Skript `npm run import-postal-codes` verwendet werden.

---

## 🐳 Deployment auf der Synology (Kurzfassung)

1. **Image lokal bauen:** `docker build -t foreclosure-notifier .`
2. **Image exportieren:** `docker save -o foreclosure-notifier-image.tar foreclosure-notifier`
3. **Tar-Datei auf die Synology kopieren** (z. B. via Netzlaufwerk)
4. **Auf der Synology importieren:** `sudo docker load -i foreclosure-notifier-image.tar`
5. **Manuell testen:**
   ```bash
   sudo docker run --rm \
     -v "/volume1/.../data:/app/data" \
     -v "/volume1/.../logs:/app/logs" \
     --env-file "/volume1/.../.env" \
     foreclosure-notifier
   ```
6. **Cron-Job anlegen** (DSM Aufgabenplanung) und dort den `docker run` Befehl täglich ausführen lassen.

Details zu Verzeichnisstruktur, Pfaden mit Leerzeichen und DSM-Konfiguration stehen in `DOCKER-SETUP.md` und `CRON-SETUP.md`.

---

## 📁 Projektstruktur

```
foreclosure-notifier/
├── src/
│   ├── index.js              # Cron-gesteuerte Anwendung (für lokale Nutzung)
│   ├── services/
│   │   ├── crawler.js        # Puppeteer-Crawler & Parser
│   │   ├── database.js       # SQLite-Persistenz
│   │   └── emailService.js   # Nodemailer-Integration
│   └── utils/logger.js       # Winston-Logger
├── run-once.js               # Einstiegspunkt für Docker/Cron
├── Dockerfile
├── docker-compose.yml        # Optionaler Helper für lokale Tests
├── test-email.js             # SMTP-Test
├── test-all-auctions.js      # Mail mit allen Auktionen (Dev)
├── test-new-auctions-only.js # Demonstration Duplikat-Erkennung
├── data/                     # SQLite-Datenbank (wird erstellt)
├── logs/                     # Logdateien (werden erstellt)
├── env.example
├── package.json
└── README.md
```

Das React-Frontend liegt in `client/` und wird über Vite gebaut. Im Entwicklungsmodus leitet der Express-Server Anfragen automatisch an den Vite-Dev-Server weiter.

---

## 🧪 Tests & Troubleshooting

- `npm run test-email` – SMTP-Setup prüfen
- `npm run test-all` – E-Mail-Aufbau mit allen Auktionen testen
- `npm run test-duplicates` – Sicherstellen, dass Duplikate gefiltert werden
- `npm run test-personalized` – Newsletter mit personalisierten Suchgebieten prüfen
- `npm run import-postal-codes` – Gemeinden & PLZ aus JSON/CSV aktualisieren
- Logs: `logs/combined.log`, `logs/error.log`

Probleme mit Puppeteer auf der Synology lassen sich fast immer durch den Docker-Container lösen, da er alle benötigten Bibliotheken enthält.

---

## 🔐 Sicherheitshinweise

- `.env` niemals einchecken
- Starke SMTP-Passwörter verwenden
- Docker-Volumes auf der Synology mit passenden Rechten versehen

---

## 📝 Lizenz & Credits

- MIT License – siehe `LICENSE`
- Danke an: [Puppeteer](https://pptr.dev/), [Nodemailer](https://nodemailer.com/), [SQLite](https://www.sqlite.org/)

---

**Made with ❤️ to keep foreclosure opportunities at your fingertips.**