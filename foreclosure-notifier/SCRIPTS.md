# 📜 Available Scripts

Übersicht über alle verfügbaren npm-Scripts und deren Verwendung.

## 🚀 Production Scripts

### `npm start`
Startet die Anwendung im Production-Modus mit Cron-Scheduler.

```bash
npm start
```

**Was passiert:**
- Initialisiert Datenbank, E-Mail-Service und Crawler
- Startet Cron-Scheduler (Standard: täglich um 8:00 Uhr)
- Läuft dauerhaft bis manuell gestoppt

**Verwendung:**
- Für lokale Tests
- Für einmalige Ausführung
- Nicht für 24/7-Betrieb (verwende stattdessen PM2)

---

## 🧪 Test Scripts

### `npm run test-email`
Testet die E-Mail-Konfiguration.

```bash
npm run test-email
```

**Was passiert:**
- Verbindet sich zum SMTP-Server
- Versendet eine Test-E-Mail
- Zeigt detaillierte Fehler bei Problemen

**Verwendung:**
- Nach initialer Konfiguration
- Nach Änderungen der SMTP-Einstellungen
- Bei E-Mail-Problemen

---

### `npm run test-all`
Versendet E-Mail mit ALLEN aktuellen Auktionen (für Entwicklung/Tests).

```bash
npm run test-all
```

**Was passiert:**
- Crawlt die Website
- Versendet E-Mail mit allen gefundenen Auktionen
- Ignoriert die Duplikat-Erkennung

**Verwendung:**
- Für Entwicklung und Tests
- Zum Testen des E-Mail-Layouts
- Zum Überprüfen aller verfügbaren Angebote

---

### `npm run test-duplicates`
Demonstriert die Duplikat-Erkennung.

```bash
npm run test-duplicates
```

**Was passiert:**
- Führt zwei Crawls nacheinander aus
- Zeigt, dass beim zweiten Crawl keine E-Mail versendet wird
- Demonstriert die "Nur neue Angebote"-Logik

**Verwendung:**
- Zum Verstehen der Duplikat-Logik
- Zum Testen der Datenbank-Funktionalität
- Vor dem Deployment

---

## 🔧 Development Scripts

### `npm run dev`
Startet die Anwendung im Development-Modus mit Auto-Reload.

```bash
npm run dev
```

**Was passiert:**
- Verwendet Nodemon für automatisches Neuladen
- Zeigt ausführliche Console-Logs
- Startet bei Code-Änderungen neu

**Verwendung:**
- Während der Entwicklung
- Beim Testen von Code-Änderungen
- Für lokales Debugging

---

## 🚀 Deployment Scripts

### `npm run deploy`
Bereitet die Anwendung für Deployment vor.

```bash
npm run deploy
```

**Was passiert:**
- Installiert Production-Dependencies
- Erstellt notwendige Verzeichnisse (data/, logs/)
- Zeigt nächste Schritte an

**Verwendung:**
- Vor dem ersten Deployment
- Nach größeren Updates
- Für Setup auf neuen Servern

---

## 💡 Tipps

### Logs in Echtzeit anzeigen

**Mit PM2:**
```bash
pm2 logs foreclosure-notifier
```

**Ohne PM2:**
```bash
tail -f logs/combined.log
```

### Manuellen Crawl auslösen

```bash
node -e "const app = require('./src/index.js'); const notifier = new app(); notifier.initialize().then(() => notifier.runOnce());"
```

### Datenbank zurücksetzen

```bash
rm data/foreclosures.db
npm start
```

---

## 🔄 Workflow-Beispiele

### Initiales Setup
```bash
npm install
cp env.example .env
# .env bearbeiten
npm run test-email
npm start
```

### Deployment auf Synology
```bash
npm run deploy
cp env.example .env
# .env bearbeiten
npm run test-email
pm2 start src/index.js --name foreclosure-notifier
pm2 save
```

### Nach Code-Änderungen
```bash
npm run dev
# Testen...
pm2 restart foreclosure-notifier
```

---

**Für weitere Details siehe [README.md](README.md) und [DEPLOYMENT.md](DEPLOYMENT.md)**

