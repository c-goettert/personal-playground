# 🏠 Foreclosure Notifier

Ein automatisierter Web-Crawler für Zwangsversteigerungen mit E-Mail-Benachrichtigungen. Das System überwacht täglich Zwangsversteigerungs-Websites und benachrichtigt dich per E-Mail über neue Angebote.

---

## 📚 Dokumentation

- **[⚡ Quickstart Guide](QUICKSTART.md)** - Schnelleinstieg in 5 Minuten
- **[🚀 Deployment Guide](DEPLOY-GUIDE.md)** - Automatisiertes Synology-Deployment
- **[🔐 SSH-Keys Setup](SETUP-SSH-KEYS.md)** - Passwortloses Deployment einrichten
- **[📜 Scripts Overview](SCRIPTS.md)** - Alle verfügbaren npm-Scripts
- **[📝 Changelog](CHANGELOG.md)** - Versionshistorie

---

## ✨ Features

- 🕷️ **Automatisches Web-Crawling** - Überwacht Zwangsversteigerungs-Websites
- 📧 **E-Mail-Benachrichtigungen** - Sofortige Benachrichtigung bei neuen Angeboten
- 🖼️ **Mit Bildern** - Zeigt Fotos der Immobilien in der E-Mail
- 💾 **Duplikat-Erkennung** - Verhindert mehrfache Benachrichtigungen
- ⏰ **Zeitgesteuert** - Automatische tägliche Ausführung via Cron
- 🎨 **Professionelle E-Mails** - Übersichtliches HTML-Layout

## 🚀 Schnellstart

### Voraussetzungen

- Node.js v18 oder höher
- SMTP-Server für E-Mail-Versand
- (Optional) Synology NAS für 24/7-Betrieb

### Installation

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
# Bearbeite .env mit deinen Einstellungen
```

4. **E-Mail-Konfiguration testen**
```bash
npm run test-email
```

5. **System starten**
```bash
npm start
```

## ⚙️ Konfiguration

### Umgebungsvariablen (.env)

```env
# E-Mail-Konfiguration
SMTP_HOST=mail.example.com
SMTP_PORT=25
SMTP_USER=notifications@example.com
SMTP_PASS=dein-passwort
NOTIFICATION_EMAIL=deine-email@example.com

# Datenbank
DATABASE_PATH=./data/foreclosures.db

# Crawler-Konfiguration
CRAWL_INTERVAL=0 8 * * *  # Täglich um 8:00 Uhr
USER_AGENT=Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36

# Logging
LOG_LEVEL=info
LOG_FILE=./logs/foreclosure-notifier.log

# Ziel-Websites (kommagetrennt)
TARGET_WEBSITES=https://versteigerungspool.de/amtsgerichte/mannheim.2739/zwangsversteigerungen
```

### Cron-Zeitplan anpassen

Die `CRAWL_INTERVAL` Variable verwendet Cron-Syntax:
- `0 8 * * *` - Täglich um 8:00 Uhr
- `0 */6 * * *` - Alle 6 Stunden
- `0 8 * * 1` - Jeden Montag um 8:00 Uhr
- `0 8,20 * * *` - Täglich um 8:00 und 20:00 Uhr

## 🧪 Tests

### E-Mail-Konfiguration testen
```bash
npm run test-email
```

### Duplikat-Erkennung testen
```bash
npm run test-duplicates
```

## 📁 Projektstruktur

```
foreclosure-notifier/
├── src/
│   ├── index.js              # Hauptanwendung mit Scheduler
│   ├── services/
│   │   ├── crawler.js        # Web-Crawling-Logik
│   │   ├── database.js       # SQLite-Datenbank
│   │   └── emailService.js   # E-Mail-Versand
│   └── utils/
│       └── logger.js         # Logging
├── scripts/
│   └── deploy.js             # Deployment-Script
├── data/                     # SQLite-Datenbank (auto-generiert)
├── logs/                     # Log-Dateien (auto-generiert)
├── test-email.js             # E-Mail-Test
├── test-new-auctions-only.js # Duplikat-Test
├── package.json
├── env.example
└── README.md
```

## 🖥️ Deployment

### Lokal ausführen

```bash
# Einmalig ausführen
npm start

# Mit Nodemon (Development)
npm run dev
```

### 🔐 SSH-Keys einrichten (Empfohlen)

Für passwortloses und sicheres Deployment wird die Verwendung von SSH-Keys empfohlen:

**Vorteile:**
- ✅ Sicherer als Passwörter
- ✅ Kein Passwort in `.env` speichern
- ✅ Automatisiertes Deployment ohne Interaktion

**Anleitung:**
Folge der offiziellen Synology-Anleitung: [SSH-Keys auf Synology einrichten](https://kb.synology.com/de-de/DSM/tutorial/How_to_log_in_to_DSM_with_key_pairs_as_admin_or_root_permission_via_SSH_on_computers)

Oder siehe unsere Kurzanleitung: [SETUP-SSH-KEYS.md](SETUP-SSH-KEYS.md)

### Auf Synology NAS deployen

1. **SSH zur Synology**
```bash
ssh admin@[SYNOLOGY-IP]
```

2. **Projekt-Verzeichnis erstellen**
```bash
mkdir -p /volume1/docker/foreclosure-notifier
cd /volume1/docker/foreclosure-notifier
```

3. **Code übertragen**
```bash
# Von deinem PC:
scp -r ./foreclosure-notifier/* admin@[SYNOLOGY-IP]:/volume1/docker/foreclosure-notifier/
```

4. **Dependencies installieren**
```bash
npm install --production
```

5. **Als Service mit PM2 einrichten**
```bash
npm install -g pm2
pm2 start src/index.js --name foreclosure-notifier
pm2 save
pm2 startup
```

6. **Status prüfen**
```bash
pm2 status
pm2 logs foreclosure-notifier
```

## 📧 E-Mail-Format

Die E-Mails enthalten für jede Auktion:
- 🖼️ **Foto der Immobilie**
- 📌 **Titel** (z.B. "2-Zimmer-Wohnung")
- 📍 **Ort** (z.B. "68307 Mannheim")
- 📅 **Versteigerungstermin** (z.B. "14.10.2025")
- 💰 **Verkehrswert** (z.B. "346.700,00 €")
- 🔗 **"Zum Angebot" Button** - Link zur Detailseite

## 🔄 Wie funktioniert die Duplikat-Erkennung?

1. Jede Auktion erhält eine eindeutige ID basierend auf Titel, Adresse, Preis und Datum
2. Die SQLite-Datenbank speichert alle gesehenen Auktionen
3. Bei jedem Crawl werden nur neue Auktionen (noch nicht in DB) per E-Mail versendet
4. Bereits bekannte Auktionen werden ignoriert

**Beispiel:**
- **Tag 1**: 12 Auktionen gefunden → 12 neue → E-Mail mit 12 Auktionen ✅
- **Tag 2**: 12 Auktionen gefunden → 0 neue → Keine E-Mail ✅
- **Tag 3**: 14 Auktionen gefunden → 2 neue → E-Mail mit 2 neuen Auktionen ✅

## 🛠️ Troubleshooting

### E-Mail-Versand schlägt fehl
```bash
# SMTP-Credentials überprüfen
# Firewall-Einstellungen prüfen
# Test-E-Mail senden:
npm run test-email
```

### Keine Auktionen gefunden
```bash
# Website-Erreichbarkeit prüfen
# Logs überprüfen:
tail -f logs/combined.log
```

### Datenbank-Fehler
```bash
# Schreibrechte für data/ Verzeichnis prüfen
# Datenbank neu erstellen:
rm data/foreclosures.db
npm start
```

## 📊 Logs

- **Info-Logs**: `logs/combined.log`
- **Error-Logs**: `logs/error.log`
- **Console-Output**: Bei Development-Modus

## 🔐 Sicherheit

- ⚠️ **Niemals `.env` committen** - Enthält sensible Zugangsdaten
- ✅ `.env` ist bereits in `.gitignore`
- ✅ Verwende starke Passwörter für SMTP
- ✅ Logs enthalten keine Passwörter

## 🤝 Beitragen

Dieses Projekt ist für persönlichen Gebrauch entwickelt. Bei Fragen oder Verbesserungsvorschlägen, erstelle gerne ein Issue.

## 📝 Lizenz

MIT License - Siehe LICENSE-Datei für Details

## 🙏 Danksagungen

- [Puppeteer](https://pptr.dev/) - Headless Chrome für Web-Crawling
- [Nodemailer](https://nodemailer.com/) - E-Mail-Versand
- [SQLite](https://www.sqlite.org/) - Leichtgewichtige Datenbank
- [Node-Cron](https://github.com/node-cron/node-cron) - Cron-Job Scheduler

---

**Made with ❤️ for finding great real estate deals**