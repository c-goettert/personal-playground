# 🐳 Docker Deployment auf Synology DS224+

Docker liefert alle Bibliotheken, die Puppeteer benötigt, und läuft nur bei Bedarf. Dieser Leitfaden spiegelt den aktuellen Workflow (Image lokal bauen, tar exportieren, auf der Synology ausführen).

---

## 📋 Voraussetzungen

- Synology DS224+ mit DSM 7.x
- Paket **Container Manager** (oder Docker) installiert
- Zugriff per SSH auf die Synology
- Netzlaufwerk / SCP, um Dateien zu übertragen

---

## 🔨 Image lokal bauen & exportieren

```bash
# Im Projektordner auf deinem Rechner
docker build -t foreclosure-notifier .

# Als tar-Datei exportieren
docker save -o foreclosure-notifier-image.tar foreclosure-notifier

# Tar-Datei auf die Synology kopieren
# Beispiel: per Explorer in ein Netzlaufwerk (z. B. "G:\GIT\foreclosure-notifier\")
```

Damit liegt ein vollständiges Image vor, das auf der Synology ohne erneutes Bauen geladen werden kann.

---

## 📥 Image auf der Synology laden

```bash
ssh christoph@<SYNOLOGY-IP>

cd "/volume1/Galway/Docker/Forclosure Notifier"

# Altes Image optional entfernen
sudo docker rmi foreclosure-notifier

# Neues Image importieren
sudo docker load -i foreclosure-notifier-image.tar
```

Über `sudo docker images` kannst du prüfen, ob das Image korrekt importiert wurde.

---

## ▶️ Testlauf

```bash
sudo docker run --rm \
  -v "/volume1/Galway/Docker/Forclosure Notifier/data:/app/data" \
  -v "/volume1/Galway/Docker/Forclosure Notifier/logs:/app/logs" \
  --env-file "/volume1/Galway/Docker/Forclosure Notifier/.env" \
  foreclosure-notifier
```

- `--rm` entfernt den Container nach dem Lauf automatisch.
- Die Volumes stellen sicher, dass Datenbank & Logs persistent auf der Synology liegen.
- `.env` wird zur Laufzeit eingelesen (nicht ins Image kopieren!).

Wenn der Testlauf eine E-Mail sendet und im Log `Run completed successfully` erscheint, ist alles korrekt.

---

## ⏰ Automatisierung mit Aufgabenplanung

1. DSM → **Systemsteuerung** → **Aufgabenplanung**
2. **Erstellen** → **Geplante Aufgabe** → **Benutzerdefiniertes Script**
3. Einstellungen:
   - **Aufgabenname:** `Foreclosure Notifier`
   - **Benutzer:** `root`
   - **Zeitplan:** z. B. täglich um 08:00 Uhr
4. **Script**:
   ```bash
   docker run --rm \
     -v "/volume1/Galway/Docker/Forclosure Notifier/data:/app/data" \
     -v "/volume1/Galway/Docker/Forclosure Notifier/logs:/app/logs" \
     --env-file "/volume1/Galway/Docker/Forclosure Notifier/.env" \
     foreclosure-notifier
   ```
5. Speichern und mit Rechtsklick → **Ausführen** testen.

Alternativ kannst du den Befehl auch in `sudo crontab -e` eintragen (siehe `CRON-SETUP.md`).

---

## 🔄 Updates einspielen

1. Lokal Code anpassen
2. Neues Image bauen: `docker build -t foreclosure-notifier .`
3. Tar exportieren: `docker save -o foreclosure-notifier-image.tar foreclosure-notifier`
4. Datei auf die Synology kopieren und das Image erneut über `docker load` importieren
5. Optional alten Cron-Log prüfen oder Testlauf starten

Keine Änderungen in `.env`? → Nur die Datei austauschen, kein neues Image nötig.

---

## 📊 Ressourcenverbrauch

- Docker-Image: ~1 GB Speicher
- Laufzeit: ca. 2–3 Minuten pro Ausführung
- RAM während der Laufzeit: ~250 MB
- Keine permanenten Hintergrundprozesse – im Vergleich zu PM2 massiv ressourcenschonend

---

## 🐛 Troubleshooting

- **`docker load` dauert ewig?** → Prüfe Netzwerk und Dateigröße (1 GB ist normal)
- **Kein Zugriff auf `.env`** → Pfad prüfen, Anführungszeichen bei Leerzeichen verwenden
- **`Target closed` Fehler** → Stelle sicher, dass du das aktuelle Image mit den optimierten Puppeteer-Flags importiert hast
- **Keine E-Mail** → Logs im Volume `logs/` prüfen (`combined.log`, `error.log`)

---

## ✅ Checkliste

- [ ] Neues Image lokal gebaut
- [ ] `foreclosure-notifier-image.tar` auf die Synology kopiert
- [ ] Image via `docker load` importiert
- [ ] Testlauf erfolgreich (`docker run ...`)
- [ ] Cron-Job/Task in DSM erstellt und getestet
- [ ] Logs nach dem ersten Cron-Lauf geprüft

Fertig! 🎉
