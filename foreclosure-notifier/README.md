# Foreclosure Notifier

Ein Node.js-basierter Web-Crawler für Zwangsversteigerungen mit E-Mail-Benachrichtigungen.

## Features

- 🕷️ **Web-Crawling**: Automatisches Crawling von Zwangsversteigerungs-Websites
- 📧 **E-Mail-Benachrichtigungen**: Sofortige Benachrichtigung bei neuen Angeboten
- 💾 **Datenpersistierung**: SQLite-Datenbank für Historie und Duplikat-Erkennung
- ⏰ **Scheduling**: Automatische tägliche Ausführung via Cron-Jobs
- 🔍 **Flexible Crawling-Methoden**: Unterstützung für statische und JavaScript-heavy Websites

## Installation

### Lokale Entwicklung

1. **Repository klonen**
```bash
git clone <repository-url>
cd foreclosure-notifier
```

2. **Dependencies installieren**
```bash
npm install
```

3. **Umgebungsvariablen konfigurieren**
```bash
cp env.example .env
# .env-Datei bearbeiten und deine Einstellungen eintragen
```

4. **Anwendung starten**
```bash
# Entwicklung
npm run dev

# Produktion
npm start
```

### Deployment auf Synology DS224+

1. **SSH-Zugriff zur Synology**
```bash
ssh admin@[DEINE-SYNOLOGY-IP]
```

2. **Projekt-Verzeichnis erstellen**
```bash
mkdir -p /volume1/docker/foreclosure-notifier
cd /volume1/docker/foreclosure-notifier
```

3. **Code übertragen**
```bash
# Option A: Git Clone (falls Repository verfügbar)
git clone <repository-url> .

# Option B: SCP/SFTP von lokalem PC
# scp -r ./foreclosure-notifier admin@[SYNOLOGY-IP]:/volume1/docker/
```

4. **Dependencies installieren**
```bash
npm install --production
```

5. **Umgebungsvariablen konfigurieren**
```bash
cp env.example .env
nano .env  # oder vi .env
```

6. **Anwendung starten**
```bash
# Einmaliger Test
node src/index.js

# Als Service (mit PM2)
npm install -g pm2
pm2 start src/index.js --name foreclosure-notifier
pm2 save
pm2 startup
```

## Konfiguration

### Umgebungsvariablen (.env)

```env
# E-Mail-Konfiguration
SMTP_HOST=your-smtp-host.com
SMTP_PORT=587
SMTP_USER=your-email@domain.com
SMTP_PASS=your-email-password
NOTIFICATION_EMAIL=your-notification-email@domain.com

# Datenbank
DATABASE_PATH=./data/foreclosures.db

# Crawler-Konfiguration
CRAWL_INTERVAL=0 8 * * *  # Täglich um 8:00 Uhr
USER_AGENT=Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36

# Logging
LOG_LEVEL=info
LOG_FILE=./logs/foreclosure-notifier.log

# Ziel-Websites (kommagetrennt)
TARGET_WEBSITES=https://example-auction-site.com,https://another-auction-site.com
```

### Cron-Expression

Die `CRAWL_INTERVAL` Variable verwendet Cron-Syntax:
- `0 8 * * *` - Täglich um 8:00 Uhr
- `0 */6 * * *` - Alle 6 Stunden
- `0 8 * * 1` - Jeden Montag um 8:00 Uhr

## Verwendung

### Manueller Crawl
```bash
node -e "const app = require('./src/index.js'); app.runOnce();"
```

### Logs anzeigen
```bash
tail -f logs/combined.log
tail -f logs/error.log
```

### Datenbank einsehen
```bash
sqlite3 data/foreclosures.db
.tables
SELECT * FROM auctions LIMIT 10;
```

## Website-spezifische Anpassungen

Der Crawler verwendet generische Selektoren, die für spezifische Websites angepasst werden müssen:

### Crawler anpassen (src/services/crawler.js)

```javascript
// Beispiel für spezifische Website
if (url.includes('specific-auction-site.com')) {
    // Spezifische Selektoren für diese Website
    $('.specific-auction-class').each((index, element) => {
        // Spezifische Extraktion
    });
}
```

## Troubleshooting

### Häufige Probleme

1. **E-Mail-Versand schlägt fehl**
   - SMTP-Credentials überprüfen
   - Firewall-Einstellungen prüfen
   - Test-E-Mail senden: `node -e "require('./src/services/emailService').testEmail()"`

2. **Crawling schlägt fehl**
   - Website-Erreichbarkeit prüfen
   - User-Agent anpassen
   - Timeout-Werte erhöhen

3. **Datenbank-Fehler**
   - Schreibrechte für data/ Verzeichnis prüfen
   - SQLite-Installation überprüfen

### Logs

- **Info-Logs**: `logs/combined.log`
- **Error-Logs**: `logs/error.log`
- **Console-Output**: Bei Entwicklungsumgebung

## Entwicklung

### Projektstruktur

```
foreclosure-notifier/
├── src/
│   ├── index.js              # Hauptanwendung
│   ├── services/
│   │   ├── crawler.js        # Web-Crawling-Logik
│   │   ├── database.js       # Datenbank-Operationen
│   │   └── emailService.js   # E-Mail-Versand
│   └── utils/
│       └── logger.js         # Logging-Konfiguration
├── data/                     # SQLite-Datenbank
├── logs/                     # Log-Dateien
├── package.json
├── env.example
└── README.md
```

### Tests

```bash
npm test
```

### Code-Qualität

```bash
npm run lint
```

## Lizenz

MIT License


