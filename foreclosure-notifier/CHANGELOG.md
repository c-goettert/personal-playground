# Changelog

Alle wichtigen Änderungen an diesem Projekt werden in dieser Datei dokumentiert.

## [1.0.0] - 2025-10-12

### ✨ Features

- **Web-Crawler** für versteigerungspool.de implementiert
- **Automatische E-Mail-Benachrichtigungen** bei neuen Zwangsversteigerungen
- **SQLite-Datenbank** für Duplikat-Erkennung und Historie
- **Puppeteer-Integration** für JavaScript-heavy Websites
- **Cron-Scheduler** für automatische tägliche Ausführung
- **Professionelle E-Mail-Templates** mit HTML und Text-Version
- **Immobilienbilder** in E-Mail-Benachrichtigungen
- **Links zu Detailseiten** für jede Auktion

### 📋 Extrahierte Daten

Für jede Zwangsversteigerung:
- Vollständiger Titel der Immobilie
- Adresse (PLZ + Stadt)
- Versteigerungstermin
- Verkehrswert
- Foto der Immobilie
- Link zur Detailseite

### 🔧 Technische Details

- Node.js v18+ erforderlich
- Puppeteer für Web-Crawling
- SQLite für Datenpersistierung
- Nodemailer für E-Mail-Versand
- Winston für Logging
- Node-Cron für Scheduling

### 🎯 Unterstützte Websites

- versteigerungspool.de (Amtsgericht Mannheim)

---

## Kommende Features

### [1.1.0] - Geplant

- [ ] Unterstützung für weitere Amtsgerichte
- [ ] Web-Dashboard für Übersicht
- [ ] Filter nach Preis, Ort, Immobilientyp
- [ ] Push-Benachrichtigungen
- [ ] Export als PDF
- [ ] Statistiken und Auswertungen

---

**Format basiert auf [Keep a Changelog](https://keepachangelog.com/)**



