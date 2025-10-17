# 🚀 Deployment auf Synology DS224+

Diese Anleitung zeigt dir, wie du das System auf deiner Synology installierst.

## 📋 Voraussetzungen

### Auf deinem PC:
- ✅ Synology als Netzlaufwerk eingebunden (z.B. `G:\`)
- ✅ SSH-Keys für passwortlosen Zugriff eingerichtet
- ✅ `.env` Datei konfiguriert

### Auf der Synology:
- ✅ SSH aktiviert (DSM → Systemsteuerung → Terminal & SNMP)
- ✅ Node.js v20 installiert (Paket-Zentrum)

## ⚙️ Konfiguration

### .env Datei anpassen

Füge am Ende deiner `.env` Datei hinzu:

```env
# Synology Deployment Configuration
SYNOLOGY_IP=192.168.178.XXX                         # Deine Synology IP
SYNOLOGY_USER=admin                                  # Dein SSH-Username
SYNOLOGY_PATH=/volume1/Galway/GIT/foreclosure-notifier
```

**Hinweis:** Passe den `SYNOLOGY_PATH` an deinen Netzlaufwerk-Pfad an.

## 🚀 Deployment ausführen

### Schritt 1: Dateien kopieren

Einfach ausführen:

```powershell
npm run deploy
```

**Das Script kopiert automatisch:**
- ✅ Kompletten Source Code (`src/`)
- ✅ Dependencies-Konfiguration (`package.json`)
- ✅ **Deine `.env` Datei** mit allen Einstellungen
- ✅ Test-Scripts
- ✅ Dokumentation

### Schritt 2: SSH zur Synology

```bash
ssh christoph@192.168.178.61
```

### Schritt 3: Dependencies installieren

```bash
cd /volume1/Galway/GIT/foreclosure-notifier

# Dependencies installieren (5-10 Minuten)
/usr/local/bin/npm install --production
```

### Schritt 4: E-Mail testen

```bash
/usr/local/bin/npm run test-email
```

Sollte anzeigen: `✅ Test email sent successfully!`

### Schritt 5: PM2 Service einrichten

```bash
# PM2 installieren
sudo /usr/local/bin/npm install -g pm2

# Service starten
pm2 start src/index.js --name foreclosure-notifier

# Status prüfen
pm2 status

# Logs anzeigen
pm2 logs foreclosure-notifier --lines 20

# Automatischer Start beim Booten
pm2 save
pm2 startup
# Führe den angezeigten sudo-Befehl aus!
```

### Schritt 6: Verifizieren

```bash
# Status prüfen
pm2 status
# Sollte "online" zeigen

# Test mit allen Auktionen
/usr/local/bin/npm run test-all
```

## 🔄 Updates deployen

Für zukünftige Updates ist es super einfach:

```powershell
# Auf deinem PC
npm run deploy

# Auf der Synology
ssh christoph@192.168.178.61
cd /volume1/Galway/GIT/foreclosure-notifier
/usr/local/bin/npm install --production
pm2 restart foreclosure-notifier
```

## ✅ Deployment-Checkliste

- [ ] `.env` mit Synology-Konfiguration erstellt
- [ ] `npm run deploy` ausgeführt
- [ ] SSH zur Synology verbunden
- [ ] Dependencies installiert (`npm install --production`)
- [ ] E-Mail-Test erfolgreich (`npm run test-email`)
- [ ] PM2 installiert
- [ ] Service gestartet (`pm2 start`)
- [ ] `pm2 save` und `pm2 startup` ausgeführt
- [ ] Status geprüft (`pm2 status` zeigt "online")

## 🐛 Troubleshooting

### Node.js nicht gefunden

```bash
# Vollständiger Pfad verwenden
/usr/local/bin/node --version
/usr/local/bin/npm --version
```

### PM2 nicht gefunden

```bash
# Als root installieren
sudo /usr/local/bin/npm install -g pm2

# Pfad prüfen
which pm2
# Oder
find /usr -name pm2 2>/dev/null
```

### Service startet nicht

```bash
# Logs prüfen
pm2 logs foreclosure-notifier

# Manuell starten zum Debuggen
/usr/local/bin/node src/index.js
```

## 📊 Nützliche Befehle

```bash
# Status prüfen
pm2 status

# Logs in Echtzeit
pm2 logs foreclosure-notifier

# Service neu starten
pm2 restart foreclosure-notifier

# Service stoppen
pm2 stop foreclosure-notifier

# Detaillierte Infos
pm2 show foreclosure-notifier

# Alle PM2-Services
pm2 list
```

## 🎯 Das war's!

Nach erfolgreichem Deployment läuft das System 24/7 auf deiner Synology und benachrichtigt dich täglich über neue Zwangsversteigerungen! 🎉

---

**Bei Problemen siehe [README.md](README.md) oder [SETUP-SSH-KEYS.md](SETUP-SSH-KEYS.md)**
