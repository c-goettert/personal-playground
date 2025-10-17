# 🚀 Deployment Guide - Synology DS224+

Diese Anleitung zeigt dir Schritt für Schritt, wie du den Foreclosure Notifier auf deiner Synology DS224+ installierst und als 24/7-Service einrichtest.

## 📋 Voraussetzungen

- Synology DS224+ mit DSM 7.x
- Node.js v20 (über Paket-Zentrum installiert)
- SSH-Zugriff aktiviert
- Mindestens 500 MB freier Speicherplatz

## 🔧 Schritt 1: SSH-Zugriff aktivieren

1. DSM öffnen → **Systemsteuerung** → **Terminal & SNMP**
2. **SSH-Dienst aktivieren** ankreuzen
3. Port: 22 (Standard)
4. Übernehmen

## 💻 Schritt 2: Projekt auf Synology übertragen

### Option A: Via Git (Empfohlen)

```bash
# SSH zur Synology
ssh admin@[DEINE-SYNOLOGY-IP]

# Projekt-Verzeichnis erstellen
mkdir -p /volume1/docker/foreclosure-notifier
cd /volume1/docker/foreclosure-notifier

# Repository klonen
git clone <repository-url> .
```

### Option B: Via SCP/SFTP

```bash
# Von deinem lokalen PC aus:
scp -r ./foreclosure-notifier admin@[SYNOLOGY-IP]:/volume1/docker/

# Dann via SSH zur Synology verbinden:
ssh admin@[SYNOLOGY-IP]
cd /volume1/docker/foreclosure-notifier
```

## 📦 Schritt 3: Dependencies installieren

```bash
# Im Projekt-Verzeichnis
npm install --production
```

**Hinweis:** Die Installation kann 5-10 Minuten dauern, besonders Puppeteer lädt Chrome herunter.

## ⚙️ Schritt 4: Konfiguration

```bash
# .env-Datei erstellen
cp env.example .env

# .env bearbeiten
nano .env
# oder
vi .env
```

**Wichtige Einstellungen:**
```env
SMTP_HOST=mail.febas.net
SMTP_PORT=25
SMTP_USER=notifications@cg-media.net
SMTP_PASS=dein-passwort
NOTIFICATION_EMAIL=deine-email@example.com
TARGET_WEBSITES=https://versteigerungspool.de/amtsgerichte/mannheim.2739/zwangsversteigerungen
```

## 🧪 Schritt 5: Tests durchführen

```bash
# E-Mail-Konfiguration testen
npm run test-email

# Duplikat-Erkennung testen
npm run test-duplicates
```

## 🚀 Schritt 6: Als Service einrichten (PM2)

### PM2 installieren

```bash
npm install -g pm2
```

### Anwendung starten

```bash
# Anwendung starten
pm2 start src/index.js --name foreclosure-notifier

# Status prüfen
pm2 status

# Logs anzeigen
pm2 logs foreclosure-notifier

# Bei Systemstart automatisch starten
pm2 save
pm2 startup
```

**Wichtig:** Nach `pm2 startup` wird ein Befehl angezeigt, den du als root ausführen musst:
```bash
sudo [angezeigter Befehl]
```

## 📊 Schritt 7: Überwachung und Wartung

### Status prüfen
```bash
pm2 status
```

### Logs anzeigen
```bash
# Live-Logs
pm2 logs foreclosure-notifier

# Letzte 100 Zeilen
pm2 logs foreclosure-notifier --lines 100

# Nur Fehler
pm2 logs foreclosure-notifier --err
```

### Anwendung neu starten
```bash
pm2 restart foreclosure-notifier
```

### Anwendung stoppen
```bash
pm2 stop foreclosure-notifier
```

### Anwendung entfernen
```bash
pm2 delete foreclosure-notifier
```

## 🔄 Updates einspielen

```bash
# SSH zur Synology
ssh admin@[SYNOLOGY-IP]
cd /volume1/docker/foreclosure-notifier

# Code aktualisieren (via Git)
git pull

# Dependencies aktualisieren
npm install --production

# Anwendung neu starten
pm2 restart foreclosure-notifier
```

## 🐛 Troubleshooting

### Puppeteer funktioniert nicht

```bash
# Zusätzliche System-Dependencies installieren
sudo apt-get update
sudo apt-get install -y chromium
```

Oder in der Crawler-Konfiguration:
```javascript
puppeteer.launch({
    headless: true,
    executablePath: '/usr/bin/chromium-browser',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
});
```

### E-Mail-Versand schlägt fehl

```bash
# Test-E-Mail senden
npm run test-email

# Firewall-Regeln prüfen
# DSM → Systemsteuerung → Sicherheit → Firewall
# Port 25 (oder 587) muss für ausgehende Verbindungen offen sein
```

### Logs zeigen Fehler

```bash
# Detaillierte Logs anzeigen
tail -f logs/error.log

# Alle Logs
tail -f logs/combined.log
```

### Datenbank-Probleme

```bash
# Datenbank neu erstellen
rm data/foreclosures.db

# Anwendung neu starten
pm2 restart foreclosure-notifier
```

## 📈 Performance-Optimierung

### Ressourcen-Limits setzen

```bash
pm2 start src/index.js --name foreclosure-notifier --max-memory-restart 500M
```

### Crawl-Intervall anpassen

In der `.env`:
```env
# Weniger häufig crawlen (alle 12 Stunden)
CRAWL_INTERVAL=0 */12 * * *

# Oder nur einmal pro Woche
CRAWL_INTERVAL=0 8 * * 1
```

## 🔒 Sicherheit

1. **Berechtigungen setzen**
```bash
chmod 600 .env  # Nur Owner kann lesen/schreiben
chmod 755 src/  # Ausführbar
```

2. **Firewall konfigurieren**
- Nur notwendige Ports öffnen (SMTP)
- SSH nur aus lokalem Netzwerk erlauben

3. **Regelmäßige Updates**
```bash
npm update
pm2 update
```

## 📞 Support

Bei Problemen:
1. Logs überprüfen: `pm2 logs foreclosure-notifier`
2. Status prüfen: `pm2 status`
3. Test-Scripts ausführen: `npm run test-email`

---

**Viel Erfolg beim Deployment! 🎉**



