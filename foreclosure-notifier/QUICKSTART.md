# ⚡ Quickstart Guide

Schnelleinstieg in 5 Minuten!

## 🎯 Lokaler Test

```bash
# 1. Dependencies installieren
npm install

# 2. Konfiguration erstellen
cp env.example .env

# 3. .env bearbeiten (mit deinen SMTP-Daten)
# - SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS
# - NOTIFICATION_EMAIL

# 4. E-Mail testen
npm run test-email

# 5. System starten
npm start
```

## 🚀 Synology Deployment

```bash
# 1. SSH zur Synology
ssh admin@[DEINE-IP]

# 2. Projekt übertragen
mkdir -p /volume1/docker/foreclosure-notifier
cd /volume1/docker/foreclosure-notifier
# Code hierher kopieren (via SCP oder Git)

# 3. Setup
npm install --production
cp env.example .env
nano .env  # Konfiguration anpassen

# 4. Als Service starten
npm install -g pm2
pm2 start src/index.js --name foreclosure-notifier
pm2 save
pm2 startup
```

## ✅ Fertig!

Das System läuft jetzt und wird dich täglich über neue Zwangsversteigerungen informieren.

### Nützliche Befehle

```bash
# Status prüfen
pm2 status

# Logs anzeigen
pm2 logs foreclosure-notifier

# Neu starten
pm2 restart foreclosure-notifier
```

---

**Für Details siehe [README.md](README.md) und [DEPLOYMENT.md](DEPLOYMENT.md)**




