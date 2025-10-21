# ⏰ Cron-Job Einrichtung auf Synology

Diese Anleitung zeigt dir, wie du den Foreclosure Notifier als Cron-Job einrichtest.

## 💡 Warum Cron statt PM2?

**Vorteile:**
- 💰 **Minimaler Ressourcenverbrauch** - läuft nur 1-2 Minuten pro Tag
- ⚡ **Effizient** - kein permanenter Prozess
- 🔋 **Energiesparend** - perfekt für tägliche Tasks
- 🎯 **Einfacher** - keine zusätzlichen Tools nötig

**Vergleich:**
- **PM2**: ~30-50 MB RAM permanent, läuft 24/7
- **Cron**: ~0 MB RAM (außer während der ~2 Minuten Laufzeit)

## 🚀 Einrichtung

### Option 1: Via DSM Task Scheduler (GUI - Empfohlen)

1. **DSM öffnen** → **Systemsteuerung** → **Aufgabenplanung**

2. **Erstellen** → **Geplante Aufgabe** → **Benutzerdefiniertes Script**

3. **Allgemein-Tab:**
   - **Aufgabenname**: `Foreclosure Notifier`
   - **Benutzer**: `root` (oder dein User)
   - **Aktiviert**: ✅

4. **Zeitplan-Tab:**
   - **Datum**: Täglich
   - **Erste Ausführung**: 08:00 (oder gewünschte Zeit)
   - **Häufigkeit**: Täglich
   - **Letztes Ausführungsdatum**: Leer lassen

5. **Aufgabeneinstellungen-Tab:**
   ```bash
   # Script eingeben:
   /usr/local/bin/node /volume1/Galway/GIT/foreclosure-notifier/run-once.js
   ```

6. **Speichern**

7. **Testen** (Rechtsklick auf Aufgabe → Ausführen)

---

### Option 2: Via SSH und Crontab (Manuell)

```bash
# SSH zur Synology
ssh christoph@192.168.178.61

# Crontab bearbeiten
crontab -e

# Folgende Zeile hinzufügen (täglich um 8:00 Uhr):
0 8 * * * /usr/local/bin/node /volume1/Galway/GIT/foreclosure-notifier/run-once.js >> /volume1/Galway/GIT/foreclosure-notifier/logs/cron.log 2>&1

# Speichern und beenden (in vi: ESC, :wq, Enter)

# Crontab anzeigen zur Verifizierung
crontab -l
```

---

## 🧪 Manueller Test

Vor der Cron-Einrichtung, teste das Script manuell:

```bash
# SSH zur Synology
ssh christoph@192.168.178.61

# Zum Projekt
cd /volume1/Galway/GIT/foreclosure-notifier

# Script ausführen
/usr/local/bin/node run-once.js

# Oder via npm
/usr/local/bin/npm start
```

**Erwartete Ausgabe:**
```
[info]: ============================================================
[info]: Starting Foreclosure Notifier - Single Run
[info]: ============================================================
[info]: Database initialized
[info]: Email service initialized
[info]: Crawling 1 website(s)
[info]: Crawling: https://versteigerungspool.de/...
[info]: Found 11 total auctions
[info]: Detected 0 NEW auctions
[info]: No new auctions - no email sent
[info]: Database connection closed
[info]: ============================================================
[info]: Foreclosure Notifier - Run completed successfully
[info]: ============================================================
```

---

## 📊 Cron-Zeitplan Beispiele

```bash
# Täglich um 8:00 Uhr
0 8 * * *

# Täglich um 8:00 und 20:00 Uhr
0 8,20 * * *

# Alle 6 Stunden
0 */6 * * *

# Nur Montags um 8:00 Uhr
0 8 * * 1

# Werktags um 8:00 Uhr (Mo-Fr)
0 8 * * 1-5
```

## 📝 Logs überprüfen

```bash
# Anwendungs-Logs
tail -f /volume1/Galway/GIT/foreclosure-notifier/logs/combined.log

# Nur Fehler
tail -f /volume1/Galway/GIT/foreclosure-notifier/logs/error.log

# Cron-Logs (falls mit >> in crontab umgeleitet)
tail -f /volume1/Galway/GIT/foreclosure-notifier/logs/cron.log
```

## 🔧 Troubleshooting

### Cron-Job läuft nicht

**Überprüfen:**
```bash
# Crontab anzeigen
crontab -l

# Cron-Service Status (als root)
sudo synoservicectl --status crond

# Logs prüfen
cat /var/log/messages | grep CRON
```

### Node.js nicht gefunden

**Problem:** `node: command not found`

**Lösung:** Verwende vollständigen Pfad:
```bash
/usr/local/bin/node /volume1/Galway/GIT/foreclosure-notifier/run-once.js
```

### Script läuft, aber keine E-Mail

**Überprüfen:**
```bash
# Logs prüfen
tail -50 /volume1/Galway/GIT/foreclosure-notifier/logs/combined.log

# Manuell testen
/usr/local/bin/node /volume1/Galway/GIT/foreclosure-notifier/run-once.js
```

---

## ✅ Vorteile dieser Lösung

- ✅ **Ressourcenschonend** - Script läuft nur ~2 Minuten pro Tag
- ✅ **Einfach** - Kein PM2 oder andere Tools nötig
- ✅ **Zuverlässig** - Synology Cron ist sehr stabil
- ✅ **Transparent** - Alle Logs in log-Dateien
- ✅ **Flexibel** - Zeitplan einfach anpassbar

---

## 🎯 Deployment-Checkliste (mit Cron)

- [ ] Dateien auf Synology kopiert (`npm run deploy`)
- [ ] Dependencies installiert (`npm install --production`)
- [ ] `.env` konfiguriert
- [ ] Script manuell getestet (`node run-once.js`)
- [ ] E-Mail empfangen
- [ ] Cron-Job in DSM Task Scheduler erstellt
- [ ] Cron-Job einmal manuell ausgeführt
- [ ] Logs überprüft

---

**Das war's! Viel einfacher und effizienter als PM2! 🎉**



