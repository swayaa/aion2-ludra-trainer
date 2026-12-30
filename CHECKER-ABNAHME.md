# Unabhängige Abnahme · Signal Garden

**Ergebnis: Die funktionale Definition of Done 1–8 ist abgenommen.** Es gibt nach den unten dokumentierten Korrekturen keine offenen funktionalen Ablehnungen. Die Abnahme gilt für die eigenständige Trainingssimulation und die tatsächlich getestete Umgebung; sie ist keine Bestätigung der Übereinstimmung mit einem Live-Raid oder jeder Mobilhardware.

Prüfer: unabhängiger Checker-Agent. Datum: 30.12.2026. Geprüfter eingefrorener Produktstand: **`aefa38e`**; die Prüfdateien und Belege werden separat hinzugefügt. Der Checker hat keine Produktdateien geändert; eigene Prüfungen liegen unter `tests/checker-*`. Tests liefen gegen den autoritativen Server und normale Browseroberflächen, ohne Debug-Hooks oder direktes Setzen von Spielpositionen im Browser.

## DoD mit Belegen

| Punkt | Urteil | Tatsächlich ausgeführte Gegenprobe und Beleg |
| --- | --- | --- |
| **1 · Vollständiger Lauf I und II** | Bestanden | Eigene Browserprüfung: 375×812 mit Touch-Eingaben, neun Bots, beide Abschnitte und fehlerfreie Auswertung. Zusätzlich zwei Desktop-Browserkontexte mit beiden menschlichen Spielern jeweils ohne Fehler. Keine Page-/Console-Errors. [Ergebnisdaten](evidence/checker-browser.json), [Solo-Auswertung](evidence/checker-mobile375-result.png), [Duo Gastgeber](evidence/checker-duo-host-result.png), [Duo Gast](evidence/checker-duo-guest-result.png). |
| **2 · Routen** | Bestanden | Eigener Enumerations-Test über beide Abschnitte und Rotationen einschließlich Seed 0 und maximalem 32-Bit-Seed: genau zehn Positionen, höchstens vier Ablagen, 36 unterschiedliche Felder, jedes mögliche sichere Feld in Runde 1–4. Ergänzend Builder-Test mit 36 Seeds pro Abschnitt. [Eigene Edge-Tests](tests/checker-edge.test.js), [Testprotokoll](evidence/checker-node.txt). |
| **3 · Zeitwerte als Tests** | Bestanden | Echte Lock-Ereignisse liegen genau 376 feste 10-ms-Ticks auseinander. Schutz bleibt nach 30 ununterbrochenen Ticks aus und steht nach 31; Herauslaufen setzt den Zähler zurück. Pause verändert den Zustand nicht, Zeitlupe ändert keine Regelwerte. [Edge-Tests](tests/checker-edge.test.js), [Zeit-Tests](tests/time.test.js). |
| **4 · Zwei Clients und Reconnect** | Bestanden | Zwei getrennte Browserkontexte, Raumöffnung und Einladungs-URL über die echte UI, normale Bewegungs-/Aktionseingaben. Vollständiges Game-Objekt bei gemeinsamer Revision 5281 identisch. Gast wurde in der Abschlussprüfung bei Tick 2701 offline geschaltet und neu geladen; gleicher Platz 1, kein Abbruch, beide Abschnitte abgeschlossen. Zusätzlicher eigener Socket-Test prüft Abschluss-Reconnect und finale Zustellung; Autoritätstest verwirft Gast-Steuerung, doppelte/veraltete Sequenzen und gefälschte Client-Feld-/Positionswerte. [Browserdaten](evidence/checker-browser.json), [Netzwerktests](tests/checker-network.test.js). |
| **5 · Handy und Desktop** | Bestanden | 375 px und 1440 px, kein horizontales Überlaufen. Alle sichtbaren Menüaktionen mindestens 56×56 px; Steuerflächen einschließlich Checkbox-Label ebenfalls >=56 px und ohne Überschneidung. Echter Joystick-Pfad, Touch-Sprung/Ausweichen und Desktop-WASD benutzt. Aktuelle Screenshots visuell gesichtet. [Messdaten](evidence/checker-performance.json), [375 px](evidence/checker-playing-375.png), [Desktop](evidence/checker-playing-1440.png), [UI-Prüfungen](evidence/checker-ui.json). |
| **6 · Alle Zustände** | Bestanden | Countdown, Suche, Fund, Wechsel, Orb-Phase, Abschlussprüfung, Abschnittswechsel und Auswertung im vollständigen Lauf erreicht; Pause mit unverändertem Tick verifiziert. Menü, Abbruch, Wiederholung, Einladungs-Lobby und Rückkehr ins Menü separat durch echte UI-Aktionen erreicht. Alle vier Lernmodi und direkte Abschnittsauswahl geprüft. [Phasenlisten](evidence/checker-browser.json), [UI-Fälle](evidence/checker-ui.json). |
| **7 · Keine unvollständigen Platzhalter** | Bestanden | Laufzeitdateien geprüft: keine unfertigen TODO/FIXME-Implementierungen; einzig das bewusst nicht verfügbare, versionierte Hard-Profil enthält einen TODO-Hinweis. Alle vier Modi, Buttons für Replay/Pause/Tempo/Abbruch/Wiederholung, Profilvalidierung und Menü-Rückkehr tatsächlich bedient. HTML-Eingabehinweise sind normale Formularhilfen, keine fehlenden Funktionen. |
| **8 · README und Schätzwerte** | Bestanden | Startbefehl unabhängig in einem frischen Prozess mit `PORT=3002 npm start` ausgeführt: HTTP 200 und richtige App. README enthält Node-/npm-Start, Regelprofil, alle numerischen Normalwerte, weitere Designannahmen, Token-Reconnect, Hostingvoraussetzungen und Grenzen. Hard-Werte bleiben offen. [README](README.md), [Feature-Matrix](docs/FEATURE-MATRIX.md). |

## Zusätzliche aktive Edge Cases

- Simultan gesperrte Marker behalten je Akteur ihre eigene Position und werden alle ausgewertet, auch wenn derselbe Tick das Schutzfeld entdeckt.
- Weggehen im Einschlagmoment verändert den gespeicherten Trefferort nicht; der Schaden richtet sich nach der dann aktuellen Position.
- Gefährlicher Boden verursacht periodisch Schaden; Verlassen setzt die Aufenthaltsperiode zurück.
- Früher Fund hebt die Orb-Pflicht nicht auf. Sammlung während des Wechsels funktioniert; ein verpasster Orb bleibt trotz aufgebautem Schutz ein Fehler.
- Schutz setzt nach einem kurzen Austritt vollständig zurück. Verlassen im letzten Prüftick wird abgelehnt.
- Marker außerhalb des Rasters führen zu verständlichen Fehlern und keinem Absturz.
- Reconnect im Abschluss verliert weder Platz noch Ergebnis. Die finale Zustandsnachricht wird zuverlässig an beide Clients gesendet.
- Zeitlupen-Replays behalten frühe Momente auch bei zwei maximal langen Abschnitten. Die Wiedergaberate verwendet Simulationszeit statt Netzwerk-Framedichte. [Eigene Replay-Tests](tests/checker-replay.test.js), [Browser-Messung](evidence/checker-replay-browser.json).

Die Gesamtsuite wurde zuletzt mit **34 bestandenen Node-Tests, null fehlgeschlagenen Tests** ausgeführt. Die ergänzenden Checker-Browserskripte sind separat reproduzierbar:

```sh
npm test
node tests/checker-browser.mjs
node tests/checker-ui.mjs
node tests/checker-performance.mjs
```

Die erfolgreichen Vollrunden verwenden Szenario 1. Der technisch gesteuerte Touch-Spieler tippt normale Ziele an, springt für die Orb-Aufgabe und benutzt bei einem überlappenden Ringkontakt das verfügbare Ausweichen. Es wurden weder Regeln erleichtert noch Figuren teleportiert oder Treffer ausgeschaltet. Dies belegt die Spielbarkeit über legale Eingaben, nicht den Lernerfolg einer ungeschulten Person und nicht jeden zufälligen Ablauf.

## Gefundene und korrigierte Probleme

Die Prüfung hat einen fehlenden finalen Snapshot, einen zu kleinen Header-Touchbereich und den Verlust früher Replays bei Zeitlupe aufgedeckt. Alle wurden korrigiert und gezielt gegengeprüft. Ein früher Testpilot sprang beim zweiten Ring ungünstig früh; die erfolgreiche Wiederholung benutzte eine erlaubte zusätzliche Abwehraktion. Details und Gegenproben: [CHECKER-FINDINGS.md](CHECKER-FINDINGS.md).

Nach den vollständigen Gameplay-Läufen wurden nur Oberflächen-/Renderoptimierungen und die Replay-Korrektur vorgenommen. Die abschließende UI-Suite prüfte diese erneut. Die vollständigen Lauf-Screenshots dokumentieren daher einen etwas früheren Headerstand; die aktuellen Layout-Screenshots und Zielgrößenmessungen belegen die korrigierte Oberfläche.

## Gemessene Leistung und praktische Grenzen

Zuletzt gemessen in lokalem headless Chromium mit aktivem Spiel: **375 px: 426 ms bis bedienbar, 58,5 FPS im 2-s-Fenster; 1440 px: 570 ms, 60,0 FPS.** Der p95-Frameabstand lag bei beiden Größen bei rund 16,8 ms. Eine frühere Messung vor Renderoptimierung ergab bei 375 px etwa 50 FPS. Das 60-FPS-Ziel wird damit annähernd, aber nicht pauschal auf jedem Gerät erreicht. Es wurde kein physisches Handy und kein langsames Mobilfunknetz vermessen.

Online-Räume wurden auf einem gemeinsam erreichbaren lokalen Server geprüft. Die persönliche Cloud-Vorschau ist nicht automatisch ein frei zugänglicher Einladungslink für andere Nutzer. Für echte externe Mitspieler muss derselbe kostenlose selbst betriebene Node-Server mit WebSocket-Unterstützung erreichbar sein. Räume überleben keinen Serverneustart; ein Reload verliert die lokale Replay-Aufzeichnung, aber nicht die autoritative Teilnahme. Diese Grenzen sind in der README beschrieben und werden durch diese Abnahme nicht aufgehoben.
