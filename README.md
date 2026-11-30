# APEX GP

3D-Formel-1-Rennspiel im Browser, gebaut mit Three.js (WebGL), Web Audio API und ohne Build-Schritt.

**Live:** https://f1.naerdev.ch

## Features

- Prozedurale GP-Strecke mit Haarnadel, Curbs, Leitplanken, Tribünen und Start-Ziel-Bogen
- Detailliertes F1-Auto mit Flügeln, Halo, Seitenkästen und lenkenden Rädern
- Fahrphysik mit Drift, Gras-Traktion und Barrieren-Kollision
- 5 KI-Gegner, 3-Runden-Rennen, Startampel und Positionsanzeige
- Chase-Cam mit FOV-Speed-Effekt, Curbs-Vibration, Reifenspuren und Funken
- HUD mit Tacho, Ganganzeige, Rundenzeiten, Position und DRS-Anzeige
- Synthetischer Motorensound und Reifenquietschen über Web Audio

## Lokal starten

Da ES-Module verwendet werden, über einen kleinen HTTP-Server öffnen:

```bash
python3 -m http.server 8080
```

Dann http://localhost:8080 aufrufen.

## Steuerung

| Taste | Aktion |
| --- | --- |
| W / ↑ | Gas |
| S / ↓ | Bremse |
| A D / ← → | Lenken |
| Leertaste | DRS-Boost |
| R | Neustart |
