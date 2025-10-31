# ⚡ Quickstart Guide

Schneller Überblick für lokale Tests und den Docker-Workflow auf der Synology.

---

## 🎯 Lokal ausprobieren

```bash
# 1. Abhängigkeiten installieren
npm install

# 2. Konfiguration anlegen & befüllen
cp env.example .env
# .env öffnen und SMTP / Ziel-Website eintragen

# 3. SMTP testen
npm run test-email

# 4. Einmaligen Crawl ausführen
npm start

# Optionale Tests
npm run test-all          # Mail mit allen Auktionen
npm run test-duplicates   # Duplikat-Erkennung prüfen
```

---

## 🐳 Docker-Workflow (Kurzfassung)

```bash
# 1. Image lokal bauen
docker build -t foreclosure-notifier .

# 2. Image exportieren
docker save -o foreclosure-notifier-image.tar foreclosure-notifier

# 3. Tar-Datei auf die Synology kopieren (z. B. Netzlaufwerk)

# 4. Auf der Synology importieren
ssh christoph@<SYNOLOGY-IP>
cd "/volume1/.../Foreclosure Notifier"
sudo docker load -i foreclosure-notifier-image.tar

# 5. Testlauf (auf der Synology)
sudo docker run --rm \
  -v "/volume1/.../data:/app/data" \
  -v "/volume1/.../logs:/app/logs" \
  --env-file "/volume1/.../.env" \
  foreclosure-notifier

# 6. Cron-Job in DSM anlegen (Aufgabenplanung)
# -> siehe CRON-SETUP.md
```

---

## ✅ Weiterführend

- Detailanleitungen in `DOCKER-SETUP.md` & `CRON-SETUP.md`
- Logs prüfen: `logs/combined.log` & `logs/error.log`
- Für Deployments einfach neues Image bauen, exportieren und auf der Synology ersetzen

Viel Erfolg! 🎉




