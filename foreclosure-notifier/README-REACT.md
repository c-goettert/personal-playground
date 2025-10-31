# React Frontend Setup

Das Projekt verwendet jetzt React mit Vite und Tailwind CSS für ein modernes Frontend.

## Entwicklung

### Voraussetzungen
- Node.js ≥ 18
- npm installiert

### Setup

1. **Dependencies installieren:**
   ```bash
   npm install
   ```

2. **Entwicklungsserver starten:**
   ```bash
   npm run dev-server
   ```
   
   Dies startet:
   - Vite Dev Server auf Port 5173 (Frontend)
   - Express Server auf Port 3000 (Backend API)

3. **Frontend öffnen:**
   - React App: http://localhost:5173
   - API: http://localhost:3000

## Produktion

### Build erstellen

```bash
npm run build
```

Dies erstellt optimierte Dateien im `dist/` Ordner.

### Production Server starten

```bash
NODE_ENV=production npm run server
```

Der Express-Server serviert dann die gebauten React-Dateien.

## Projektstruktur

```
foreclosure-notifier/
├── client/
│   └── src/
│       ├── components/     # React-Komponenten
│       ├── pages/          # Seiten-Komponenten
│       ├── App.jsx         # Haupt-App-Komponente
│       └── main.jsx        # React Entry Point
├── src/
│   └── server.js           # Express API Server
├── vite.config.js          # Vite Konfiguration
├── tailwind.config.js      # Tailwind CSS Konfiguration
└── package.json
```

## Technologien

- **React 18**: UI Framework
- **React Router**: Routing
- **Vite**: Build Tool & Dev Server
- **Tailwind CSS**: Utility-First CSS Framework
- **Express**: Backend API Server

