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
| 21 · Nutzer meldet Index sichtbar, Start ohne Reaktion | Unabhängige Fehlersimulation bei stiller bzw. abgelehnter Echtzeitverbindung | Fehlende Startdiagnose und fehlendes Zeitlimit reproduziert; tatsächlicher Gerätefehler noch nicht eindeutig bekannt |
| 22 · Start-Härtung | Bootstrap, anfänglich deaktivierte Startaktionen, Acht-Sekunden-Zeitlimit, sichtbare Diagnose und Wiederholung | Implementiert; einfacher 375px-Spielstart ohne Page-Error. Unabhängige Gegenprobe angefordert |
| 23 · Reverse-Proxy-Origin | Öffentliche Origin bei intern umgeschriebenem Host (zuerst roter Test), fremde Origin als Gegenprobe | Explizite PUBLIC_ORIGIN/CODEX_PREVIEW_HOST-Freigabe; beide Tests grün. Live-Vorschau akzeptiert ihre konfigurierte Origin. Keine beliebige Origin freigegeben |
| 24 · Regressionen nach Start-Härtung | npm test | 36/36 grün; Spielregeln unverändert. Vier-Modi-Browserprüfung und unabhängige Startprüfung laufen |
| 25 · Gegenprobe Startbestätigung fehlt | Serververbindung vorhanden, erster Startbefehl verloren | Checker fand fehlerhaften Wiederholungsweg. Ausstehende Rundenanfrage wird bis passender runId bestätigt aufbewahrt und bei Bedarf erneut gesendet |
| 26 · Idempotente Startanfragen | Gleiche Anfrage erneut senden, dann echte neue Anfrage | Gleiche Anfrage setzt laufende Runde nicht zurück; neue Anfrage startet korrekt. Zusätzlicher automatischer Netzwerktest |
| 27 · Unabhängige Start-Nachprüfung | Zwölf Browserfälle mit stiller/blockierter Verbindung, Modulausfall, verzögertem Modul, alten Sitzungen, Doppelstarts und fehlenden Bestätigungen | Abgenommen. Verlorener Start wird wiederholt, laufende Runde bei verlorener Bestätigung unverändert fortgesetzt; CHECKER-FOLLOWUP.md |
| 28 · Gesamte Node-Suite nach Startkorrektur | npm test, inkl. unabhängiger Idempotenz-Gegenprobe | 38/38 grün. Produktdateihashes stimmen mit Checker-Nachprüfung überein |
| 29 · Echter Reverse-Proxy-Browserlauf | Hostname wird zwischen Browser und Backend umgeschrieben | 375px-Spielstart erfolgreich, keine Page-Errors; evidence/proxy-start.json. Kein Nachweis des Verkehrs auf dem tatsächlichen Nutzergerät |
| 30 · Browser-Regressionspilot | Erneuter Vollrundenlauf traf bekannte Ringlücke durch zu frühes Springen | Nur Teststrategie ergänzt: verfügbares normales Ausweichen bei Ringüberlappung. Keine Spielregeln geändert; vorher in CHECKER-FINDINGS.md als F3 beschrieben |
| 31 · Vollständige Browserregression nach Startpatch | 1440px und 375px, jeweils beide Abschnitte mit normalen Eingaben | Beide fehlerfrei, keine Console-/Page-Errors, 415/298 ms bis bedienbar; evidence/builder-browser.json |

Unabhängige Abnahme: CHECKER-Dateien. Die Protokollzeilen dokumentieren tatsächlich ausgeführte Prüfungen einschließlich gefundener Fehler.

## Himmelszitadelle · Spieltest und Erweiterung

- Ausgangslauf mit `npm run test:browser`. Bei 375 px wurde Spieler 1 in Bingo II bei 9,51 s getroffen. Das Testprogramm löste Sprung und Ausweichen im selben Moment aus. Die zweite Fähigkeit wird nun für die Zeit reserviert, in der kein neuer Sprung möglich ist. Im Wiederholungslauf blieben beide Bildschirmgrößen in I und II fehlerfrei. Siehe [Bingo-Protokoll](evidence/builder-browser.json).
- Erst drei rote Regeltests für die fehlende Mechanik. Dann vier Wellen, Farbwechsel, Treffer, freie Laserlücken und Orb-Fenster umgesetzt. Der erste direkte Weg zum seitlichen Orb führte durch einen Strahl. Die beiden menschlichen Ziele liegen jetzt in der mittleren Lücke. Die Tests für die Folge I → Zikel → II und drei Zikel-Szenarien sind grün.
- Unabhängige Sichtprüfung fand eine gespiegelte horizontale Bahn. Der korrigierte Renderer wird mit vier Pixelvergleichen je Auflösung getestet. Der Blaukanal auf der violetten Bahn lag in allen Fällen bei 215 und auf der gegenüberliegenden Seite bei 100. [Spieltest mit Touch und Maus](evidence/raid-browser.json) ohne Treffer oder Konsolenfehler.
- Geführt → Üben beim gleichen Szenario übernahm Hilfen. Neue Runden werden per runId initialisiert. `node tests/raid-replay.mjs` prüft absichtlichen Zikel-Fehler, Abbruch, [Replay](evidence/raid-replay.png), Neustart und Moduswechsel. [Vier Lernmodi](evidence/checker-ui.json) und [Startfehler](evidence/checker-startup.json) erneut geprüft.
- [Erster Duo-Test mit Szenario 377](evidence/progression-first-run.json) erreichte die Auswertung mit einem Ringtreffer des Gastes bei 7,75 s in Bingo II. Der Browserpilot steuert beide Kontexte parallel und berücksichtigt die höhere Annäherungsgeschwindigkeit. Die Spielhilfe berechnet sie separat aus zwei Serverständen. Die Trefferprüfung wurde nicht gelockert. Die unabhängige Prüfung verwendete zusätzlich ein anderes Szenario.
- Hardmode bleibt mangels verifizierter Werte gesperrt. Progression ist eine eigene Reihenfolge der drei Übungen. Alle Browsertests liefen in Chromium mit emulierten Viewports.
- [Duo-Wiederholung bei 1×](evidence/progression.json) mit Seed 377, Desktop und 375-px-Touch-Gast. Beide durchliefen I, Zikel und II fehlerfrei. Wiederverbindung nach Tick 2703, deckungsgleicher Serverstand bei Revision 7924.
- Ein separater älterer Testserver lieferte noch kein Feld für die Dauer der Wellenphase. Nach seiner Aktualisierung wurde auch das ältere Format im Client abgefangen. `node tests/raid-compat.mjs` entfernte die Dauer in 77 echten Servernachrichten. Der Touchbefehl bewegte die Figur von x = 3 auf x = 4,55 ohne Seitenfehler.
- [47 Node-Tests](evidence/raid-node.txt) bestanden. [Leistungsmessung](evidence/checker-performance.json) in lokalem Chromium bei 375 und 1440 Pixeln ergab 59,5 und 60,0 Bilder/s über je zwei Sekunden. Das Menü war nach 1235 und 503 ms sichtbar.

## 3D · HM-Orbs

- Quelle ist das CAHOS-GAMING-Transkript. Wellenfolge, Winkel, Zeitfenster, Radien und Schadenswerte sind eigene Trainingsannahmen. Die festen Regeln und reproduzierbaren Variationen sind im README getrennt beschrieben.
- Regeltest zunächst rot, anschließend Modell und acht unabhängige Gegenproben mit sechs Seeds. [57 bestandene Tests](evidence/temple-node.txt) einschließlich der Prüfung, dass Rot und Blau genau beim Aufprall die richtige Eingabe verlangen.
- Im ersten Browserlauf fehlten dem Gast beim letzten blauen Orb zwei Ticks bis zur nächsten Sprungfreigabe. Die letzte Welle lässt nun 0,7 s mehr Zeit zwischen Ringen und Orb. Ein Test prüft die verbleibende Zeit beim frühesten Aufprall.
- [Duo in zwei Chromium-Kontexten](evidence/temple.json) mit Desktop-Tastatur und 375-px-Touch. Bei Seed 42 fingen beide alle drei Orbs fehlerfrei. [Touch-Ansicht](evidence/temple-375-1.png) und [Desktop](evidence/temple-1440-1.png).
- [Vorschau-Smoke-Test](evidence/temple-smoke.json) bei 375 × 812 Pixeln mit Wechsel von 3D über Bingo I zu Zikel, ohne horizontalen Überlauf oder Browserfehler. Kurze Messung über 70 Frames pro Modus in lokalem Chromium. Kein Test auf physischer iPhone-Hardware.
- [Unabhängiger Solo-Test](evidence/checker-hm-ui.json) mit Seed 8 und 375 × 812 Pixeln. 3/3 Orbs, keine Fehler, Pause hielt Tick 413 an. Block und Sprung je 67,5 × 96 Pixel.
