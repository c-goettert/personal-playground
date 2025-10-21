# 🐳 Docker Deployment auf Synology DS224+

Die **empfohlene Lösung** für Synology, da Docker alle benötigten Bibliotheken für Puppeteer bereitstellt.

## 📋 Voraussetzungen

- ✅ Synology DS224+ mit DSM 7.x
- ✅ **Container Manager** installiert (Paket-Zentrum)
- ✅ Projekt-Dateien auf Synology (`npm run deploy`)

## 🚀 Installation

### Schritt 1: Container Manager installieren

1. **DSM öffnen** → **Paket-Zentrum**
2. Suche: **"Container Manager"**
3. **Installieren**

### Schritt 2: Docker Image bauen

```bash
# SSH zur Synology
ssh christoph@192.168.178.61

# Zum Projekt
cd /volume1/Galway/GIT/foreclosure-notifier

# Docker Image bauen (dauert 5-10 Minuten beim ersten Mal)
sudo docker build -t foreclosure-notifier .
```

**Was passiert:**
- Lädt Node.js 20 Image
- Installiert Chrome und alle benötigten Bibliotheken
- Installiert npm-Dependencies
- Erstellt fertiges Image (~1 GB)

### Schritt 3: Container testen

```bash
# Einmaliger Test-Lauf
sudo docker run --rm \
  -v /volume1/Galway/GIT/foreclosure-notifier/data:/app/data \
  -v /volume1/Galway/GIT/foreclosure-notifier/logs:/app/logs \
  --env-file /volume1/Galway/GIT/foreclosure-notifier/.env \
  foreclosure-notifier
```

**Erwartete Ausgabe:**
```
[info]: Starting Foreclosure Notifier - Single Run
[info]: Database initialized
[info]: Email service initialized
[info]: Crawling 1 website(s)
[info]: Found 11 total auctions
[info]: Detected X NEW auctions
[info]: Run completed successfully
```

✅ **Wenn du eine E-Mail erhältst** → Perfekt, es funktioniert!

### Schritt 4: Automatisierung mit Cron

#### Option A: DSM Aufgabenplanung (Einfacher)

1. **DSM** → **Systemsteuerung** → **Aufgabenplanung**
2. **Erstellen** → **Geplante Aufgabe** → **Benutzerdefiniertes Script**
3. **Konfiguration:**
   - **Name**: `Foreclosure Notifier Docker`
   - **Benutzer**: `root`
   - **Zeitplan**: Täglich um 8:00 Uhr
   - **Script**:
   ```bash
   docker run --rm \
     -v /volume1/Galway/GIT/foreclosure-notifier/data:/app/data \
     -v /volume1/Galway/GIT/foreclosure-notifier/logs:/app/logs \
     --env-file /volume1/Galway/GIT/foreclosure-notifier/.env \
     foreclosure-notifier
   ```
4. **Speichern**
5. **Testen**: Rechtsklick auf Aufgabe → **Ausführen**

#### Option B: Crontab

```bash
# Als root
sudo crontab -e

# Füge hinzu:
0 8 * * * docker run --rm -v /volume1/Galway/GIT/foreclosure-notifier/data:/app/data -v /volume1/Galway/GIT/foreclosure-notifier/logs:/app/logs --env-file /volume1/Galway/GIT/foreclosure-notifier/.env foreclosure-notifier >> /volume1/Galway/GIT/foreclosure-notifier/logs/cron.log 2>&1
```

## 🔄 Updates deployen

```bash
# Auf deinem PC
npm run deploy

# Auf der Synology
ssh christoph@192.168.178.61
cd /volume1/Galway/GIT/foreclosure-notifier

# Image neu bauen (nur nötig bei Code-Änderungen)
sudo docker build -t foreclosure-notifier .

# Bei nur .env-Änderungen: kein Rebuild nötig
```

## 📊 Ressourcen-Verbrauch

**Docker-Lösung:**
- **Disk**: ~1 GB für Docker Image (einmalig)
- **RAM**: ~200-300 MB während der ~2 Minuten Laufzeit
- **CPU**: Nur während der Ausführung
- **Pro Tag**: ~2 Minuten Laufzeit

**Vergleich:**
- PM2 (permanent): ~50 MB RAM 24/7 = ~1.2 GB-Stunden/Tag
- Docker (on-demand): ~250 MB RAM für 2 Min = ~8 MB-Stunden/Tag
- **Docker ist 99% sparsamer!** ✅

## 🐛 Troubleshooting

### Docker-Build schlägt fehl

```bash
# Prüfe Docker-Status
sudo docker ps
sudo docker version

# Logs anzeigen
sudo docker logs foreclosure-notifier
```

### Container startet nicht

```bash
# Prüfe Image
sudo docker images

# Manuell starten mit Logs
sudo docker run --rm \
  -v /volume1/Galway/GIT/foreclosure-notifier/data:/app/data \
  -v /volume1/Galway/GIT/foreclosure-notifier/logs:/app/logs \
  --env-file /volume1/Galway/GIT/foreclosure-notifier/.env \
  foreclosure-notifier
```

### Keine E-Mail erhalten

```bash
# Logs prüfen
cat /volume1/Galway/GIT/foreclosure-notifier/logs/combined.log
cat /volume1/Galway/GIT/foreclosure-notifier/logs/error.log
```

## ✅ Deployment-Checkliste

- [ ] Container Manager in DSM installiert
- [ ] Projekt-Dateien deployed (`npm run deploy`)
- [ ] Docker Image gebaut (`docker build`)
- [ ] Container getestet (`docker run`)
- [ ] Test-E-Mail erhalten
- [ ] Cron-Job in DSM Aufgabenplanung erstellt
- [ ] Cron-Job manuell getestet
- [ ] Logs überprüft

---

## 🎯 Nächste Schritte

1. **Container Manager installieren** (falls noch nicht)
2. **Docker Image bauen** auf der Synology
3. **Container testen**
4. **Cron-Job einrichten**
5. **Fertig!** 🎉

**Das ist die beste Lösung für deine Synology!** Docker bringt alle Bibliotheken mit und läuft nur on-demand. 🐳

## Test docker auf der Synology:

cd "/volume1/Galway/Docker/Forclosure Notifier"

# Altes Image entfernen
sudo docker rmi foreclosure-notifier

# Neues Image laden
sudo docker load -i foreclosure-notifier-image.tar


sudo docker run --rm -v "/volume1/Galway/Docker/Forclosure Notifier/data:/app/data" -v "/volume1/Galway/Docker/Forclosure Notifier/logs:/app/logs" --env-file "/volume1/Galway/Docker/Forclosure Notifier/.env" foreclosure-notifier


