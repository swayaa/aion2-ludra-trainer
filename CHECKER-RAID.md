# Unabhängige Nachprüfung · Zikel und Progression

**Ergebnis: Der Spielablauf der Erweiterung ist abgenommen.** Stand: 30.12.2026. Geprüft sind die direkte Auswahl `zikel` (Abschnitt 3), die Folge `progression` (I → Zikel → II), Solo/Duo, Wiederverbindung und die Initialisierung bei gleichem Szenario. Das ist eine Funktionsprüfung der eigenständigen Trainingsregeln, keine Bestätigung der Übereinstimmung mit einem Live-Raid. Die abschließende Gestaltung und eine neue FPS-Garantie sind nicht Gegenstand dieses Berichts.

## Tatsächlich ausgeführte Prüfungen

| Prüfung | Ergebnis |
| --- | --- |
| Direkter Zikel-Lauf, 375 px, echte Touch-Ziele und Sprung | Vollständig bis Auswertung, Abschnittsliste `[3]`, null Spielerfehler, null Console-/Page-Errors. Szenario 42. |
| Eigener vollständiger Duo-Lauf, Desktop + 375 px Touch | Endet in `[1, 3, 2]`, beide menschlichen Spieler null Fehler und keine Console-/Page-Errors. Szenario 377. I und Zikel in Echtzeit, Bingo II mit erlaubtem 0,5×-Training; keine Profiländerung oder Trefferabschaltung. |
| Reconnect während Zikel | Gast wurde in der dritten violetten Welle neu geladen. Derselbe Platz kam wieder; die vollständigen Zustände stimmten bei gemeinsamer Revision **8470** überein. |
| Zusätzlicher Builder-Beleg unabhängig geprüft | `evidence/progression.json`: Szenario 377, beide Spieler null Fehler, Folge `[1,3,2]`, Wiederverbindung und identische Autorität bestätigt. Dies ergänzt die eigene Browserprüfung. |
| Exakte Zikel-Grenzen | Eigene Tests prüfen Orange → Erinnerung → Violett → Lücke auf den Grenzticks, die Reihenfolge S/W/O/N, tödliches vorzeitiges Eintreten, falsche Position beim Puls trotz Ausweichen, korrekte Position und tatsächlich notwendigen Orb-Sprung. |
| Cast-Metadaten | Jeder Tick des gesamten Zikel-Abschnitts liefert eine endliche, positive Cast-Dauer; keine nicht endlichen Werte für den Fortschrittsbalken. |
| Gleicher Seed, geänderter Modus | Geführt → Üben → Prüfung → Geführt bei Szenario 42 und Abschnitt I: Hilfen beginnen jeweils korrekt mit an/aus/aus/an. Der jeweilige neue `runId` wird berücksichtigt. |
| Gesamte Node-Suite | **47 Tests bestanden, null fehlgeschlagen.** Eigene Ergänzungen: [tests/checker-raid.test.js](tests/checker-raid.test.js). |

Die Eingabeplanung der Browserprüfungen las echte Server-Snapshots; umgesetzt wurden normale Canvas-Taps, Tastatur-/Touch-Aktionen und ein echter Seitenreload. Es gab keine Debug-Hooks, Positions-Teleports oder Änderungen an der Simulation. Ein erster Echtzeit-Duo-Pilot machte im alten Bingo II Ringfehler. Diese wurden nicht verborgen oder als Produktfehler ausgegeben; die erfolgreiche Wiederholung verwendete späteren Sprung, erlaubtes Ausweichen und die vorhandene Zeitlupe.

## Gefundene und korrigierte Probleme

### R1 · Neue Runde mit gleichem Seed übernimmt falsche Lernhilfen

In der Baseline initialisierte der Client die Hilfen anhand von Seed und Mechanikauswahl. Nach einem geführten Lauf mit Szenario 42 startete Üben deshalb weiterhin mit eingeschalteten Hilfen und vier Routenbuttons. Die Initialisierung nutzt nun den neuen `runId`. Derselbe Wechsel wurde erneut über die Oberfläche geprüft und ist korrigiert.

### R2 · Horizontale violette Bahn war gespiegelt

Bei horizontalen Wellen verwendete der Renderer zunächst eine Rotation um `-π/2`. Damit wurde die Bahn bei `y = 6 − lane` gezeichnet, während das Regelmodell `y = lane` verlangte. Die Darstellung konnte den Spieler somit in den falschen Bereich führen. Nach Korrektur auf `+π/2` wurden beide Orientierungen und beide Bahnlagen 2/4 mit Pixelproben des tatsächlich verwendeten Canvas-Renderers geprüft: Violett liegt jetzt immer auf der geprüften Bahn, nicht auf der gespiegelten Position. Ein zusätzlicher Screenshot aus einem echten horizontalen Wellenzustand wurde gesichtet.

### R3 · Versionsmix unterbrach die komplette Spielsteuerung

Während der laufenden Entwicklung erwartete ein neuer Client bereits `wall.duration`, während der noch nicht neu gestartete Testserver diesen Wert nicht sendete. Das erzeugte wiederholt `HTMLProgressElement max … non-finite`; `renderState` brach vor der Eingabefreigabe ab. Dieser Durchlauf wurde ausdrücklich nicht abgenommen. Nach Serverneustart und einem kompatiblen Client-Fallback wurde der vollständige Duo-Lauf erneut erfolgreich geprüft. Die neuen Dauertests sichern die numerischen Metadaten ab.

Bei weiteren Änderungen müssen die serverseitig importierten Modellmodule und die ausgelieferten Clientdateien denselben Stand bilden. Ein noch laufender Node-Prozess übernimmt geänderte Modellmodule nicht allein dadurch, dass der Browser neu lädt.

## Belege und Reproduktion

Die eigenen Rohbelege wurden entsprechend Arbeitsauftrag unter `evidence/checker-raid/` abgelegt:

- `raid-results.json`: direkter Solo-Zikel-Lauf und erster Duo-Funktionslauf.
- `raid-results-second.json`: bewusst verworfener Lauf mit Versionsmix und dokumentierten Fehlern.
- `raid-results-final.json`: erfolgreicher eigener Duo-Lauf, beide Spieler fehlerfrei.
- `raid-progression-host-final.png`, `raid-progression-guest375-final.png`: eigene vollständige Auswertungen; visuell geprüft.
- `raid-mode-findings.json`: korrekte Initialisierung nach Moduswechsel mit gleichem Seed.
- `horizontal-lane.json`, `horizontal-lane.png`, `rail-render-cases.json`: Ausrichtung und Pixelprüfung der korrigierten Bahnen.
- `raid-all-tests.txt`: tatsächlich ausgeführte Gesamtsuite mit 47 bestandenen Tests.
- `raid-final-sha256.txt`: Dateihashes des geprüften Modell-/Client-/Serverstands.

Eigene Browser-Reproducer: `/tmp/signal-garden-checker-baseline/raid-check-final.mjs` und `raid-mode-check.mjs`. Das eingefrorene alte Baseline-Spiel lief separat auf Port 3007; die Erweiterung wurde auf Port 3011 geprüft. Der eigene Baseline-Prozess wurde nach Abschluss beendet. Die Rohbelege sind im Repository archiviert.

Die bereits im Repository liegende Progression-Prüfung lässt sich zusätzlich mit laufendem Server reproduzieren:

```sh
npm test
PROGRESSION=1 TEST_URL=http://127.0.0.1:3011 node tests/checker-browser.mjs
```

## Grenzen

375 px wurde mit Chromium und Touch-Emulation getestet, nicht auf einem physischen iPhone/Safari. Die Runden auf einem gemeinsam erreichbaren Testserver bestätigen keine öffentliche Hosting-Verfügbarkeit. Zikel-Zeiten, Positionen und Schaden sind eigene Trainingsannahmen. Ein Hardmode wird durch diesen Abschnitt nicht behauptet. Für die spätere endgültige Grafikfreigabe sind die dann fertigen Styles und Hintergrundassets separat zu kontrollieren.
