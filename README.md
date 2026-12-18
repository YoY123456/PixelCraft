# PixelCraft – Multiplayer-Prototyp

Ein erster Web-Prototyp mit Hauptmenü, öffentlichem Raum, privaten 6-stelligen Party-Codes, Username, Steve/Alex-Umschaltung, einfacher 2D-Blockwelt, Chat und Challenge-/Duell-Ablauf.

## Lokal starten
1. Node.js installieren (Version 18 oder neuer).
2. Im Projektordner `npm install` ausführen.
3. `npm start` ausführen.
4. Im Browser `http://localhost:3000` öffnen.

Für Multiplayer mit Freunden muss der Server öffentlich gehostet werden (Node.js-WebSocket-Unterstützung, z. B. ein entsprechender Web-Service). Alle Spieler öffnen dieselbe URL.

## Hinweis zum Prototyp
Dies ist ein erster spielbarer Technik-Prototyp, kein fertiges Minecraft-Ersatzspiel. Die Welt ist absichtlich temporär. Der Duell-Ablauf und die Ausrüstung sind als Grundlage enthalten; echte Kampfmechanik, Kollisionen, Inventar-/Hotbar-Steuerung, mobile Touch-Steuerung, Schutz vor Cheat-Manipulationen und produktionsreife Speicherung/Server-Verwaltung müssen noch ergänzt und getestet werden. Die gezeichneten Steve-/Alex-Figuren sind einfache Platzhalter und keine originalen Minecraft-Skins.
