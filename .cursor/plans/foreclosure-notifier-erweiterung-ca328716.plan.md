<!-- ca328716-9828-4071-bcd6-d64b62ee5dd4 e9ba35ee-1dfe-4a73-83e0-8d8c969f37fa -->
# Foreclosure Notifier Erweiterung

## Übersicht

Das Projekt wird erweitert um:

1. **Multi-Court-Support**: Unterstützung mehrerer Amtsgerichte mit modularen Crawlern
2. **Normalisierte Datenstruktur**: Einheitliches Format für alle Auktionen unabhängig von der Quelle
3. **Web-Interface**: Benutzerfreundliche Oberfläche für Registrierung, Login und Abonnement-Verwaltung
4. **Personalisierte Newsletter**: Newsletter werden pro Nutzer basierend auf ausgewählten Postleitzahlen/Gemeinden gefiltert

## Implementierungsplan

### 1. Datenbank-Schema erweitern

**Datei**: `src/services/database.js`

Neue Tabellen:

- `users`: E-Mail, Verifizierungs-Token, Status, Erstellungsdatum
- `user_subscriptions`: Nutzer-ID, Postleitzahl, Gebietsname, Gericht-ID
- `courts`: Gerichtsname, URL, Crawler-Modul-Name, aktiv/inaktiv
- `postal_codes`: Postleitzahl, Gebietsname, Gericht-ID, Region

Migration der bestehenden `auctions` Tabelle: Hinzufügen von `court_id` als Foreign Key.

### 2. Crawler-Architektur modularisieren

**Neue Dateien**:

- `src/services/crawlers/baseCrawler.js`: Abstrakte Basis-Klasse mit normalisierter Schnittstelle
- `src/services/crawlers/mannheimCrawler.js`: Mannheim-spezifische Implementierung (refactored aus `crawler.js`)
- `src/services/crawlers/crawlerFactory.js`: Factory für Instanziierung basierend auf Gericht-Konfiguration
- `src/config/courts.json`: Konfigurationsdatei für Gerichte (Name, URL, Crawler-Modul, PLZ-Bereiche)

**Zu ändernde Dateien**:

- `src/services/crawler.js`: Umbenennen/Refactoring zu `src/services/crawlerManager.js` - verwaltet alle Crawler über Factory

**Normalisierte Datenstruktur**:

```javascript
{
  id: string,
  title: string,
  address: string,
  postalCode: string,  // Extrahiert aus address
  price: string,
  date: string,
  link: string,
  image: string,
  description: string,
  courtId: string,
  aktenzeichen: string,
  amtsgericht: string,
  normalizedDate: ISO8601,  // Für Filterung
  normalizedPrice: number,  // Für Sortierung
  crawledAt: ISO8601
}
```

### 3. Web-Interface mit Express.js

**Neue Abhängigkeiten**: `express`, `express-session`, `crypto` (für Token-Generierung)

**Neue Dateien**:

- `src/server.js`: Express-Server mit Routen
- `src/routes/auth.js`: Registrierung, Login, Verifizierung, Logout
- `src/routes/subscriptions.js`: Abonnement-Verwaltung (PLZ/Gemeinde hinzufügen/entfernen)
- `src/routes/dashboard.js`: Übersichtsseite für Nutzer
- `src/views/`: HTML-Templates (EJS oder einfaches HTML)
  - `register.html`: Registrierungsformular
  - `login.html`: Login-Formular (Magic-Link)
  - `dashboard.html`: Übersicht der Abonnements
  - `manage-subscriptions.html`: PLZ/Gemeinde-Verwaltung
- `src/middleware/auth.js`: Middleware für geschützte Routen
- `src/services/authService.js`: Token-Generierung, E-Mail-Verifizierung

**Umgebungsvariablen**:

- `SERVER_PORT`: Port für Web-Server (z.B. 3000)
- `BASE_URL`: Basis-URL für Magic-Links (z.B. http://localhost:3000)
- `SESSION_SECRET`: Secret für Sessions

### 4. Authentifizierung (Magic-Link mit Session-Management)

**Wichtig**: Der Magic-Link-Flow wird sowohl für Registrierung als auch für jedes Login verwendet. Es gibt keinen Unterschied - beide verwenden den gleichen Prozess.

**Zwei-Stufen-System**:

**Stufe 1: Verifizierungs-Token (Magic-Link)**

- Kurzlebig (24h Gültigkeit)
- Einmalige Nutzung
- Wird nach erfolgreicher Verifizierung gelöscht
- Wird bei **jedem** Login/Registrierung neu generiert

**Stufe 2: Session-Token**

- Wird nach erfolgreicher Verifizierung erstellt
- Längere Gültigkeit (30 Tage Standard, konfigurierbar)
- Gespeichert in Cookie/Express-Session
- **Geräte-spezifisch**: Jedes Gerät hat eigene Session
- Erlaubt wiederholte Zugriffe ohne erneuten Magic-Link

**Flow**:

**Registrierung (erstes Mal)**:

1. Nutzer gibt E-Mail ein auf Registrierungsseite
2. System prüft: E-Mail existiert bereits? → Weiter zu Login-Flow
3. System generiert eindeutigen Verifizierungs-Token (crypto.randomBytes)
4. Token wird in DB gespeichert (`users.verification_token`) mit Ablaufzeit (24h)
5. E-Mail mit Magic-Link wird versendet: `{BASE_URL}/verify?token={token}`
6. Nutzer klickt Link → Account wird erstellt und verifiziert
7. **Session wird erstellt** (30 Tage gültig) für weitere Requests
8. Verifizierungs-Token wird gelöscht (einmalige Nutzung)

**Login (wiederholte Anmeldung)**:

1. Nutzer gibt E-Mail ein auf Login-Seite
2. System prüft: E-Mail existiert? → Fehler, wenn nicht
3. System generiert neuen Verifizierungs-Token (24h gültig)
4. Token wird in DB gespeichert (überschreibt alten Token, falls vorhanden)
5. E-Mail mit Magic-Link wird versendet: `{BASE_URL}/verify?token={token}`
6. Nutzer klickt Link → Login erfolgt
7. **Session wird erstellt** (30 Tage gültig) für weitere Requests
8. Verifizierungs-Token wird gelöscht (einmalige Nutzung)

**Szenarien**:

**Nach 30 Tagen (Session abgelaufen)**:

- Nutzer öffnet Webseite → Session ungültig
- Automatische Weiterleitung zur Login-Seite
- Nutzer gibt E-Mail ein → bekommt Magic-Link per E-Mail
- Klickt Link → neue Session wird erstellt (30 Tage)

**Auf anderem Gerät**:

- Nutzer öffnet Webseite auf neuem Gerät → keine Session vorhanden
- Weiterleitung zur Login-Seite
- Nutzer gibt E-Mail ein → bekommt Magic-Link per E-Mail
- Klickt Link → Session wird auf neuem Gerät erstellt (30 Tage)
- **Wichtig**: Jedes Gerät hat eigene Session, gleichzeitig möglich

**Gleichzeitige Sessions**:

- Mehrere Geräte können gleichzeitig eingeloggt sein
- Jede Session ist unabhängig (30 Tage jeweils)
- Session-Invalidierung funktioniert pro Gerät (z.B. bei Logout)

**Datenbank-Schema (users Tabelle)**:

- `email`: E-Mail-Adresse (Primary Key)
- `verification_token`: Temporärer Token für Magic-Link (nullable)
- `token_expires_at`: Ablaufzeit des Verifizierungs-Tokens (nullable)
- `verified`: Boolean (Account verifiziert?)
- `created_at`: Erstellungsdatum
- `last_login`: Letzter Login-Zeitpunkt

**Dateien**:

- `src/services/authService.js`: Token-Logik, Verifizierung, Session-Management
- `src/services/emailService.js`: Erweitern um Verifizierungs-E-Mails
- `src/middleware/auth.js`: Prüft Session-Token, leitet bei Ablauf zur Login-Seite weiter
- `src/routes/auth.js`: 
  - `POST /auth/register` oder `POST /auth/login` (beide verwenden gleichen Flow)
  - `GET /auth/verify?token=...` (verifiziert Token und erstellt Session)
  - `POST /auth/logout` (invalidiert Session)

### 5. Abonnement-Verwaltung

**Gemeinden-Mapping**:

- Neue Tabelle `postal_codes` mit Mapping: PLZ → Gebietsname → Gericht
- Nutzer können wählen:
  - Einzelne PLZ direkt
  - Gemeinde (intern wird auf PLZ-Liste gemappt)

**Dateien**:

- `src/services/subscriptionService.js`: Logik für PLZ/Gemeinde-Verwaltung
- `src/data/postal-codes.json`: Initiales Mapping (optional, kann auch in DB)

### 6. Newsletter-Logik anpassen

**Zu ändernde Dateien**:

- `src/services/emailService.js`: 
  - `sendNotification()` erweitern um Nutzer-Array
  - Neue Methode `sendPersonalizedNewsletter(userId, auctions)`
  - Newsletter pro Nutzer basierend auf dessen Abonnements

- `run-once.js` / `src/index.js`:
  - Für jede neue Auktion: Postleitzahl extrahieren
  - Abonnenten finden, die diese PLZ/Gemeinde abonniert haben
  - Personalisierte Newsletter pro Nutzer versenden

### 7. Konfiguration und Setup

**Neue Dateien**:

- `src/config/courts.json`: Gericht-Konfigurationen
- `migration.sql`: SQL-Script für Datenbank-Migration (optional)
- `POSTAL_CODES.md`: Dokumentation für PLZ/Gemeinde-Struktur

**Zu ändernde Dateien**:

- `env.example`: Neue Variablen hinzufügen
- `package.json`: Neue Dependencies (`express`, `express-session`, `ejs` optional)
- `README.md`: Dokumentation aktualisieren

## Wichtige Design-Entscheidungen

1. **Crawler-Module**: Jedes Gericht bekommt eigenes JS-Modul (`mannheimCrawler.js`, `koelnCrawler.js`, etc.), die von `baseCrawler.js` erben
2. **Normalisierung**: Alle Crawler müssen die gleiche Datenstruktur zurückgeben, normalisiert in `baseCrawler.js`
3. **PLZ-Extraktion**: Automatische Extraktion aus `address` Feld beim Speichern
4. **Gemeinden**: Städte/Gemeinden werden intern als PLZ-Listen gespeichert, Nutzer sieht aber Gemeinde-Namen
5. **Token-Sicherheit**: Tokens mit Ablaufzeit (24h), einmalige Nutzung für Verifizierung

## Migration der bestehenden Daten

- Bestehende `auctions` Tabelle bleibt, wird um `court_id` erweitert
- Bestehende Crawler-Logik wird nach `mannheimCrawler.js` verschoben
- `TARGET_WEBSITES` aus `.env` wird in `courts.json` migriert