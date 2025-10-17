# 🔐 SSH-Keys einrichten (Passwortloses Deployment)

Diese Anleitung zeigt dir, wie du SSH-Keys einrichtest, um ohne Passwort auf deine Synology zuzugreifen.

## ⚡ Schnellanleitung

### **Schritt 1: SSH-Key generieren**

Öffne PowerShell und führe aus:

```powershell
ssh-keygen -t rsa -b 4096
```

**Fragen:**
- **"Enter file"** → Drücke **Enter** (Standard-Pfad verwenden)
- **"Enter passphrase"** → Drücke **Enter** (kein Passwort)
- **"Enter same passphrase"** → Drücke **Enter**

✅ Key erstellt in: `C:\Users\[DeinName]\.ssh\id_rsa`

### **Schritt 2: Public Key anzeigen**

```powershell
type $env:USERPROFILE\.ssh\id_rsa.pub
```

**Kopiere die komplette Ausgabe!** (beginnt mit `ssh-rsa ...`)

### **Schritt 3: Public Key zur Synology hinzufügen**

```powershell
# Verbinde zur Synology (mit Passwort - zum letzten Mal!)
ssh admin@[DEINE-SYNOLOGY-IP]

# Erstelle .ssh Verzeichnis
mkdir -p ~/.ssh
chmod 700 ~/.ssh

# Füge Public Key hinzu
echo "DEIN-PUBLIC-KEY-HIER" >> ~/.ssh/authorized_keys

# Setze Berechtigungen
chmod 600 ~/.ssh/authorized_keys

# Ausloggen
exit
```

**Ersetze `DEIN-PUBLIC-KEY-HIER` mit dem kopierten Key!**

### **Schritt 4: Testen**

```powershell
# Sollte jetzt OHNE Passwort funktionieren!
ssh admin@[DEINE-SYNOLOGY-IP]
```

✅ Wenn du **nicht** nach einem Passwort gefragt wirst → **Perfekt!**

### **Schritt 5: .env anpassen**

In deiner `.env` Datei:

```env
# Synology Deployment Configuration
SYNOLOGY_IP=192.168.1.XXX
SYNOLOGY_USER=admin
# SYNOLOGY_PASSWORD nicht mehr nötig!
SYNOLOGY_PATH=/volume1/docker/foreclosure-notifier
```

### **Schritt 6: Deployment ausführen**

```powershell
npm run deploy-synology
```

**Jetzt läuft alles automatisch ohne Passwort-Eingabe!** 🎉

---

## 🐛 Troubleshooting

### SSH fragt immer noch nach Passwort

**Mögliche Ursachen:**

1. **Berechtigungen falsch**
```bash
# Auf der Synology:
chmod 700 ~/.ssh
chmod 600 ~/.ssh/authorized_keys
```

2. **Falscher Public Key**
```bash
# Überprüfe auf Synology:
cat ~/.ssh/authorized_keys
# Sollte deinen Public Key enthalten
```

3. **SSH-Konfiguration**
```bash
# Auf der Synology als root:
sudo nano /etc/ssh/sshd_config
# Stelle sicher, dass folgende Zeilen vorhanden sind:
# PubkeyAuthentication yes
# AuthorizedKeysFile .ssh/authorized_keys

# SSH-Dienst neu starten
sudo synoservicectl --restart sshd
```

### Public Key wird nicht akzeptiert

**Lösung:**
```bash
# Überprüfe den Inhalt
cat ~/.ssh/authorized_keys

# Sollte eine Zeile sein, die mit ssh-rsa beginnt
# Keine Zeilenumbrüche in der Mitte!
```

### Kann mich nicht zur Synology verbinden

**Lösung:**
1. Überprüfe IP-Adresse
2. Stelle sicher, dass SSH aktiviert ist (DSM → Terminal & SNMP)
3. Prüfe Firewall-Einstellungen
4. Teste mit Passwort: `ssh admin@[IP]`

---

## 💡 Vorteile von SSH-Keys

- ✅ **Sicherer** als Passwörter
- ✅ **Bequemer** - kein Passwort-Tippen mehr
- ✅ **Automatisierung** - Scripts laufen ohne Interaktion
- ✅ **Keine Klartext-Passwörter** in Dateien

---

## 🎯 Nächste Schritte

Nach erfolgreicher SSH-Key-Einrichtung:

1. ✅ SSH-Key funktioniert
2. ⏭️ `.env` mit Synology-Config anpassen (ohne Passwort)
3. ⏭️ `npm run deploy-synology` ausführen
4. ⏭️ Auf Synology einrichten (siehe [DEPLOY-GUIDE.md](DEPLOY-GUIDE.md))

---

**Viel Erfolg! 🚀**




