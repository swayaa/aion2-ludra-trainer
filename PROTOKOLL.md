# Entwicklungsprotokoll

| Schritt | Test | Ergebnis |
| --- | --- | --- |
| 1 · Anforderungen | Feature-Matrix und Annahmen aus Nutzerauftrag | Erstellt; keine Hardmode-Werte erfunden |
| 2 · Modell vor Implementierung | node --test tests/model.test.js | Erwartet rot: Modellmodul existiert noch nicht |
| 3 · Regelmodell | 8 Modelltests inkl. aller 36 möglichen Fundfelder | Grün; erste Testfehler wegen Float-Vergleich/gleichzeitigem Bot-Fund im Testaufbau korrigiert, tatsächliche Ticks geprüft |
| 4 · Zeitsteuerung | 1×/0,5×/0,25× und Pause | 2 Tests grün; stets identische 100 Simulationsschritte je Simulationssekunde |
| 5 · Eingabe/Canvas | Erster Browser-Smoke 1440/375, Console/Page Errors | Keine Fehler, Körperbreite 375px; Screenshots erstellt. Kompakten mobilen Kompass ergänzt |
| 6 · Netzwerk | Zwei echte WebSockets, identische Revisionen, Pause, Disconnect/Token-Reconnect | 2 Tests grün; Sequenzreset beim Reconnect explizit geprüft |
| 7 · Ablauf/Edgecases | Gleichzeitiger Lock, Bewegung im Einschlag, Orb beim Wechsel, Austritt im Abschluss, beide Abschnitte | 6 Tests grün; vollständiger modellierter Lauf mit legalen Eingaben ohne eigene Fehler |
| 8 · Wegfindung | Mehrere Seeds simuliert | Gefährliche direkte Wege erkannt; eigene Umwegplanung für Tap-Ziele/Echos ergänzt. Seed 1 für beide Abschnitte fehlerfrei; Ringüberschneidungen bleiben bewusst aktive Sprungaufgabe |
| 9 · Dokumentation | README mit Start, Schätzwerten, Grenzen und Netzwerk | Vollständig überarbeitet; Hard-Profil getrennt und nicht verfügbar |
| 10 · Normale Browserläufe | Desktop vollständig, danach 375px | Desktop fehlerfrei; 375px erhielt finale Zustandsnachricht nicht. Finalen Broadcast unabhängig vom 50-ms-Fenster korrigiert; erneuter Test auf separatem Server folgt |
| 11 · Leistung | Headless Chromium 156, lokales HTTP, 375×812 | 733 ms Load, 59 FPS im 2-s-Fenster. Keine Messung realer Mobilhardware; siehe evidence/performance.json |
| 12 · Browser-Wiederholungsprüfung | Normale UI-Zielbewegung plus Tastaturaktionen, 1440px und 375px | Beide Abschnitte in beiden Größen ohne eigene Fehler und ohne Console/Page Errors; 454/557 ms bis bedienbar, siehe evidence/builder-browser.json |
| 13 · Checker-Touchscan | Header-Link unterschritt 56px Höhe | .brand auf mindestens 56px Zielhöhe vergrößert; erneute Checker-Prüfung angefordert |
| 14 · Checker-Hauptsuite | Echte Touch-Eingaben 375×812 und zwei getrennte Browser mit Gast-Reconnect während Abschluss | Beide Abschnitte fehlerfrei, beide menschlichen Duo-Plätze fehlerfrei, keine Konsolenfehler. Siehe evidence/checker-browser.json |
| 15 · Renderoptimierung | Unnötige DOM-Textmutation bei jedem Snapshot entfernt | Checker-Nachmessung: 375px 58,5 FPS / 426 ms Load; Desktop 60 FPS / 570 ms. 60 FPS mobil bleibt Ziel statt Garantie |
| 16 · Checker-Randfall Replay | 0,25× konnte frühe Fehler aus einem Wandzeit-Puffer verdrängen; Replaytempo hing von Snapshotdichte ab | F4 als Abnahmeblocker anerkannt. Reines Modul recordFrame/playbackStep eingeführt: Sampling und Tempo jetzt Simulationszeit-basiert |
| 17 · Replay-Regressionsprüfungen | 2×90 s bei dichtem 0,25×-Transport, verschiedene Snapshot-Abstände, Ende und Seek | Drei neue Tests grün; nun 30 Node-Tests grün. Unabhängige Nachprüfung angefordert |
| 18 · Unabhängige Replay-Nachprüfung | Eigene Checker-Langlauftests und echte Browserwiedergabe | Fehler F4 geschlossen; gemessen 0,51 Simulationssekunden Fortschritt je Wandsekunde bei 0,5× Wiedergabe |
| 19 · Abnahme DoD 1–8 | Unabhängiger Checker auf Produkt-Commit aefa38e | Abgenommen. 34/34 Node-Tests, fehlerfreie Solo-/Duo-Läufe und Reconnect; CHECKER-ABNAHME.md mit Belegen |
| 20 · Saubere Installation | npm ci, danach gesamte Node-Suite, Linkprüfung | Erfolgreich, 34/34 grün. Siehe evidence/final-tests.txt. Produktdateien seit Abnahme unverändert |

Unabhängige Abnahme: CHECKER-Dateien. Die Protokollzeilen dokumentieren tatsächlich ausgeführte Prüfungen einschließlich gefundener Fehler.
