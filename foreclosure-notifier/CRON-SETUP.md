# ⏰ Cron-Job Einrichtung auf Synology (Docker)

Die Anwendung läuft als Docker-Container. Cron/Task Scheduler startet die Scripts periodisch – schnell, ressourcenschonend und wartungsarm.

---

## 💡 Warum Cron + Docker?

- Läuft nur ein paar Minuten pro Tag
- Kein dauerhafter Node-Prozess notwendig
- Docker bringt alle Puppeteer-Abhängigkeiten mit
- Logs & Datenbank bleiben über Volumes persistent

---

## 📋 Verfügbare Scripts

Die Anwendung bietet zwei separate Scripts:

1. **`npm run crawl`** - Crawlt alle Gerichte, aktualisiert die Datenbank, deaktiviert abgelaufene Angebote und löscht alte Einträge
2. **`npm run send-newsletters`** - Sendet personalisierte Newsletter an alle abonnierten Nutzer

**Empfohlene Intervalle:**
- Crawl: Täglich (z.B. 08:00 Uhr)
- Newsletter: 2-3x pro Woche (z.B. Montag, Mittwoch, Freitag um 09:00 Uhr)

---

## 🚀 Option A: DSM Aufgabenplanung (GUI)

### Aufgabe 1: Crawl und Update

1. DSM → **Systemsteuerung** → **Aufgabenplanung**
2. **Erstellen** → **Geplante Aufgabe** → **Benutzerdefiniertes Script**
3. **Allgemein**
   - Aufgabenname: `Foreclosure Notifier - Crawl`
   - Benutzer: `root`
   - Aktiviert: ✅
4. **Zeitplan**
   - Täglich um 08:00 Uhr
5. **Aufgabeneinstellungen**
   ```bash
   docker run --rm \
     -v "/volume1/Galway/Docker/Forclosure Notifier/data:/app/data" \
     -v "/volume1/Galway/Docker/Forclosure Notifier/logs:/app/logs" \
     --env-file "/volume1/Galway/Docker/Forclosure Notifier/.env" \
     foreclosure-notifier npm run crawl
   ```

### Aufgabe 2: Newsletter Versand

1. Erstelle eine zweite Aufgabe: `Foreclosure Notifier - Newsletter`
2. **Zeitplan**
   - Montag, Mittwoch, Freitag um 09:00 Uhr
3. **Aufgabeneinstellungen**
   ```bash
   docker run --rm \
     -v "/volume1/Galway/Docker/Forclosure Notifier/data:/app/data" \
     -v "/volume1/Galway/Docker/Forclosure Notifier/logs:/app/logs" \
     --env-file "/volume1/Galway/Docker/Forclosure Notifier/.env" \
     foreclosure-notifier npm run send-newsletters
   ```

---

## 🚀 Option B: Crontab per SSH

```bash
ssh christoph@<SYNOLOGY-IP>

# Root-Crontab bearbeiten
sudo crontab -e

# Crawl täglich um 08:00 Uhr
0 8 * * * docker run --rm \
  -v "/volume1/Galway/Docker/Forclosure Notifier/data:/app/data" \
  -v "/volume1/Galway/Docker/Forclosure Notifier/logs:/app/logs" \
  --env-file "/volume1/Galway/Docker/Forclosure Notifier/.env" \
  foreclosure-notifier npm run crawl >> /volume1/Galway/Docker/Forclosure\ Notifier/logs/cron-crawl.log 2>&1

# Newsletter Montag, Mittwoch, Freitag um 09:00 Uhr
0 9 * * 1,3,5 docker run --rm \
  -v "/volume1/Galway/Docker/Forclosure Notifier/data:/app/data" \
  -v "/volume1/Galway/Docker/Forclosure Notifier/logs:/app/logs" \
  --env-file "/volume1/Galway/Docker/Forclosure Notifier/.env" \
  foreclosure-notifier npm run send-newsletters >> /volume1/Galway/Docker/Forclosure\ Notifier/logs/cron-newsletter.log 2>&1

# Cron-Einträge prüfen
sudo crontab -l
```

---

## 🧪 Vor dem Planen testen

Führe beide Scripts einmal manuell aus (siehe `DOCKER-SETUP.md`):

```bash
# Crawl testen
docker run --rm \
  -v "/volume1/Galway/Docker/Forclosure Notifier/data:/app/data" \
  -v "/volume1/Galway/Docker/Forclosure Notifier/logs:/app/logs" \
  --env-file "/volume1/Galway/Docker/Forclosure Notifier/.env" \
  foreclosure-notifier npm run crawl

# Newsletter testen
docker run --rm \
  -v "/volume1/Galway/Docker/Forclosure Notifier/data:/app/data" \
  -v "/volume1/Galway/Docker/Forclosure Notifier/logs:/app/logs" \
  --env-file "/volume1/Galway/Docker/Forclosure Notifier/.env" \
  foreclosure-notifier npm run send-newsletters
```

Erwartete Log-Zeilen für Crawl:
```
[info]: Starting Crawl and Update Process
[info]: Found X total auctions
[info]: Saved Y new auctions, updated Z existing auctions
[info]: Deactivated N expired auctions
[info]: Crawl and Update Process completed successfully
```

Erwartete Log-Zeilen für Newsletter:
```
[info]: Starting Newsletter Sending Process
[info]: Found X active auctions from last 24 hours
[info]: Sent personalized newsletters to Y users
[info]: Newsletter Sending Process completed successfully
```

---

## ⏱️ Weitere Cron-Beispiele

### Crawl-Intervalle
```bash
# Täglich 08:00 Uhr (empfohlen)
0 8 * * *

# Täglich 08:00 & 20:00 Uhr
0 8,20 * * *

# Alle 6 Stunden
0 */6 * * *

# Nur Werktags 08:00 Uhr
0 8 * * 1-5
```

### Newsletter-Intervalle
```bash
# Montag, Mittwoch, Freitag um 09:00 Uhr (empfohlen)
0 9 * * 1,3,5

# Täglich um 09:00 Uhr
0 9 * * *

# Nur Werktags um 09:00 Uhr
0 9 * * 1-5

# Einmal pro Woche (Montag)
0 9 * * 1
```

**Empfehlung:** Crawl täglich, Newsletter 2-3x pro Woche. Behalte Ressourcen im Blick – häufiger als 1–2× Crawl pro Tag ist selten nötig.

---

## 📁 Logs prüfen

```bash
# Container-Logs
tail -f "/volume1/Galway/Docker/Forclosure Notifier/logs/combined.log"
tail -f "/volume1/Galway/Docker/Forclosure Notifier/logs/error.log"

# Cron-Output (wenn umgeleitet)
tail -f "/volume1/Galway/Docker/Forclosure Notifier/logs/cron-crawl.log"
tail -f "/volume1/Galway/Docker/Forclosure Notifier/logs/cron-newsletter.log"
```

---

## 🔧 Troubleshooting

- **Cron läuft nicht?** → `sudo synoservicectl --status crond`
- **Docker nicht gefunden?** → Pfad prüfen (`which docker`), evtl. `PATH` ergänzen
- **Kein E-Mail-Versand?** → Logs kontrollieren, `test-email.js` ausführen
- **`Target closed` Fehler?** → Aktuelles Image verwenden, Container erneut starten

---

## ✅ Checkliste

- [ ] Docker-Testlauf manuell durchgeführt
- [ ] Cron/Task Scheduler eingerichtet
- [ ] Aufgabe einmal manuell gestartet
- [ ] Erfolgreich E-Mail erhalten
- [ ] Logs nach dem ersten automatischen Lauf geprüft

Fertig! 🎉




