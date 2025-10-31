# ⏰ Cron-Job Einrichtung auf Synology (Docker)

Die Anwendung läuft als Docker-Container. Cron/Task Scheduler startet das Image einmal täglich – schnell, ressourcenschonend und wartungsarm.

---

## 💡 Warum Cron + Docker?

- Läuft nur ein paar Minuten pro Tag
- Kein dauerhafter Node-Prozess notwendig
- Docker bringt alle Puppeteer-Abhängigkeiten mit
- Logs & Datenbank bleiben über Volumes persistent

---

## 🚀 Option A: DSM Aufgabenplanung (GUI)

1. DSM → **Systemsteuerung** → **Aufgabenplanung**
2. **Erstellen** → **Geplante Aufgabe** → **Benutzerdefiniertes Script**
3. **Allgemein**
   - Aufgabenname: `Foreclosure Notifier`
   - Benutzer: `root`
   - Aktiviert: ✅
4. **Zeitplan**
   - Täglich um 08:00 Uhr (oder Wunschzeit)
5. **Aufgabeneinstellungen**
   ```bash
   docker run --rm \
     -v "/volume1/Galway/Docker/Forclosure Notifier/data:/app/data" \
     -v "/volume1/Galway/Docker/Forclosure Notifier/logs:/app/logs" \
     --env-file "/volume1/Galway/Docker/Forclosure Notifier/.env" \
     foreclosure-notifier
   ```
6. Speichern und per Rechtsklick → **Ausführen** testen.

Tipp: Bei Pfaden mit Leerzeichen immer Anführungszeichen setzen.

---

## 🚀 Option B: Crontab per SSH

```bash
ssh christoph@<SYNOLOGY-IP>

# Root-Crontab bearbeiten
sudo crontab -e

# Beispiel: täglich um 08:00 Uhr
0 8 * * * docker run --rm \
  -v "/volume1/Galway/Docker/Forclosure Notifier/data:/app/data" \
  -v "/volume1/Galway/Docker/Forclosure Notifier/logs:/app/logs" \
  --env-file "/volume1/Galway/Docker/Forclosure Notifier/.env" \
  foreclosure-notifier >> /volume1/Galway/Docker/Forclosure Notifier/logs/cron.log 2>&1

# Cron-Einträge prüfen
sudo crontab -l
```

Das optionale Redirect schreibt Output & Fehler nach `logs/cron.log`.

---

## 🧪 Vor dem Planen testen

Führe den Container einmal manuell aus (siehe `DOCKER-SETUP.md`).

Erwartete Log-Zeilen:
```
[info]: Starting Foreclosure Notifier - Single Run
[info]: Found X total auctions
[info]: Detected Y NEW auctions
[info]: Foreclosure Notifier - Run completed successfully
```

---

## ⏱️ Weitere Cron-Beispiele

```bash
# Täglich 08:00 Uhr
0 8 * * *

# Täglich 08:00 & 20:00 Uhr
0 8,20 * * *

# Alle 6 Stunden
0 */6 * * *

# Nur Montags 08:00 Uhr
0 8 * * 1

# Werktags 08:00 Uhr
0 8 * * 1-5
```

Behalte Ressourcen im Blick – häufiger als 1–2× pro Tag ist selten nötig.

---

## 📁 Logs prüfen

```bash
# Container-Logs
tail -f "/volume1/Galway/Docker/Forclosure Notifier/logs/combined.log"
tail -f "/volume1/Galway/Docker/Forclosure Notifier/logs/error.log"

# Cron-Output (wenn umgeleitet)
tail -f "/volume1/Galway/Docker/Forclosure Notifier/logs/cron.log"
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



