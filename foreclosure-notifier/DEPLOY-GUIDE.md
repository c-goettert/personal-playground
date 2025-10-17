# 🚀 Automatisiertes Deployment auf Synology

Diese Anleitung zeigt dir, wie du das automatisierte PowerShell-Deployment verwendest.

## 📋 Voraussetzungen

### Auf deinem PC:
- ✅ PowerShell (bereits vorhanden auf Windows)
- ✅ OpenSSH Client installiert
- ✅ `.env` Datei konfiguriert

### Auf der Synology:
- ✅ SSH aktiviert (DSM → Systemsteuerung → Terminal & SNMP)
- ✅ Node.js v20 installiert (Paket-Zentrum)

## ⚙️ Schritt 1: Synology-Konfiguration in .env hinzufügen

Öffne deine `.env` Datei und füge am Ende hinzu:

```env
# ========================================
# Synology Deployment Configuration
# ========================================
SYNOLOGY_IP=192.168.1.100                           # Deine Synology IP-Adresse
SYNOLOGY_USER=admin                                  # Dein SSH-Username
SYNOLOGY_PASSWORD=dein-synology-passwort            # Dein SSH-Passwort
SYNOLOGY_PATH=/volume1/docker/foreclosure-notifier  # Ziel-Pfad auf Synology
```

**Wichtig:** 
- Ersetze `192.168.1.100` mit der tatsächlichen IP-Adresse deiner Synology
- Ersetze `dein-synology-passwort` mit deinem SSH-Passwort
- ⚠️ Das Passwort wird in Klartext gespeichert - nur für private Umgebungen!

## 🔐 Schritt 2: SSH-Verbindung testen

Teste zuerst, ob die SSH-Verbindung funktioniert:

```powershell
ssh admin@[DEINE-SYNOLOGY-IP]
# Passwort eingeben
# Wenn erfolgreich: exit
```

## 🚀 Schritt 3: Automatisches Deployment starten

Im Projekt-Verzeichnis:

```powershell
npm run deploy-synology
```

**Das Script wird automatisch:**
1. ✅ Konfiguration aus `.env` lesen
2. ✅ SSH-Verbindung testen
3. ✅ Remote-Verzeichnis erstellen
4. ✅ Alle notwendigen Dateien übertragen
5. ✅ Nächste Schritte anzeigen

## 📦 Schritt 4: Auf Synology einrichten

Nach erfolgreichem Transfer, verbinde dich zur Synology:

```bash
# SSH-Verbindung
ssh admin@[DEINE-SYNOLOGY-IP]

# Zum Projekt-Verzeichnis
cd /volume1/docker/foreclosure-notifier

# Dependencies installieren (dauert 5-10 Minuten)
npm install --production

# .env-Datei erstellen
cp env.example .env
nano .env

# WICHTIG: Entferne die Synology-Deployment-Zeilen aus der .env:
# - SYNOLOGY_IP
# - SYNOLOGY_USER
# - SYNOLOGY_PATH
```

## 🧪 Schritt 5: Tests durchführen

```bash
# E-Mail-Test
npm run test-email

# Sollte "✅ Test email sent successfully!" zeigen
```

## 🔧 Schritt 6: PM2 Service einrichten

```bash
# PM2 global installieren
sudo npm install -g pm2

# Anwendung starten
pm2 start src/index.js --name foreclosure-notifier

# Status prüfen
pm2 status

# Logs anzeigen
pm2 logs foreclosure-notifier --lines 20

# Bei Systemstart automatisch starten
pm2 save
pm2 startup
# Führe den angezeigten sudo-Befehl aus!
```

## ✅ Schritt 7: Verifizierung

```bash
# Status prüfen
pm2 status
# Sollte "online" zeigen

# Logs in Echtzeit
pm2 logs foreclosure-notifier

# Manuellen Test-Crawl auslösen
npm run test-all
```

## 🔄 Updates deployen

Für zukünftige Updates:

```powershell
# Auf deinem PC:
npm run deploy-synology

# Auf der Synology:
ssh admin@[SYNOLOGY-IP]
cd /volume1/docker/foreclosure-notifier
npm install --production
pm2 restart foreclosure-notifier
```

## 🐛 Troubleshooting

### SSH-Verbindung schlägt fehl

**Problem:** "Connection refused" oder "Permission denied"

**Lösung:**
1. SSH in DSM aktivieren: Systemsteuerung → Terminal & SNMP → SSH aktivieren
2. Firewall prüfen: Systemsteuerung → Sicherheit → Firewall
3. IP-Adresse überprüfen: DSM → Systemsteuerung → Netzwerk

### SCP nicht gefunden

**Problem:** "scp: command not found"

**Lösung:**
1. Windows: Einstellungen → Apps → Optionale Features
2. "OpenSSH Client" installieren
3. PowerShell neu starten

### Deployment schlägt fehl

**Problem:** Dateien werden nicht übertragen

**Lösung:**
1. Überprüfe `.env` Konfiguration
2. Teste SSH-Verbindung manuell
3. Prüfe Schreibrechte auf Synology
4. Verwende File Station als Alternative

### PM2 funktioniert nicht

**Problem:** "pm2: command not found"

**Lösung:**
```bash
# Als root installieren
sudo npm install -g pm2

# Oder ohne sudo (in User-Verzeichnis)
npm install -g pm2
export PATH=$PATH:~/.npm-global/bin
```

## 📊 Nützliche Befehle

```bash
# Status prüfen
pm2 status

# Logs anzeigen
pm2 logs foreclosure-notifier

# Anwendung neu starten
pm2 restart foreclosure-notifier

# Anwendung stoppen
pm2 stop foreclosure-notifier

# Anwendung entfernen
pm2 delete foreclosure-notifier

# Alle PM2-Prozesse anzeigen
pm2 list

# Detaillierte Infos
pm2 show foreclosure-notifier
```

## 🎯 Deployment-Checkliste

- [ ] SSH auf Synology aktiviert
- [ ] Node.js v20 auf Synology installiert
- [ ] `.env` mit Synology-Konfiguration erstellt
- [ ] `npm run deploy-synology` ausgeführt
- [ ] SSH zur Synology verbunden
- [ ] `npm install --production` ausgeführt
- [ ] `.env` auf Synology konfiguriert
- [ ] `npm run test-email` erfolgreich
- [ ] PM2 installiert und Service gestartet
- [ ] `pm2 save` und `pm2 startup` ausgeführt
- [ ] Test-E-Mail erhalten

---

**Bei Fragen oder Problemen, siehe [DEPLOYMENT.md](DEPLOYMENT.md) für detaillierte Informationen.**

