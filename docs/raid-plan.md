# Raid-Training · Entwurf und Prüfplan

1. Ausgangszustand mit tests/browser.mjs auf 375 und 1440 Pixeln spielen. Start, Wegwechsel, Lesbarkeit und Abschluss prüfen.
2. In tests/zikel.test.js Zeitgrenzen, unvermeidbare Treffer bei falscher Bahn, freie Lücken, letzte Orb-Aufgabe und die Folge I → Zikel → II prüfen. Die Rekonstruktion des normalen Simulators belegt den Farbwechsel und vier Richtungen. Exakte Positionen, Zeitfenster und Konsequenzen sind eigene Übungen. Hard bleibt gesperrt.
3. In src/model.js und server.js beide Auswahlen deterministisch auf dem Server rechnen. Normale Wiederholung, Bots, Wiedereinstieg und Zeitlupe weiterverwenden.
4. Eine eigene, illustrierte Tempelarena mit Gold, Nachtblau und Violett entwickeln. Unterscheidbare Konturen für Warnung und sichere Bahn, Positionshilfe nur auf Wunsch. Countdown, Treffer und persönliche Ziele im Blickfeld halten.
5. Mit echten Browser-Eingaben, mehreren Szenarien und unabhängiger Nachprüfung testen. Ergebnisse in PROTOKOLL.md dokumentieren.
