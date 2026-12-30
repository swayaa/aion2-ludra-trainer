# Unabhängiger Prüfplan

Verantwortung: Checker-Agent, getrennt vom Builder. Status zu Beginn: **keine Abnahme**. Bestehende Dokumentation ist ein früher Plan und ersetzt keine Laufzeitbelege.

## Maßgeblicher Auftrag

Maßgeblich ist die neueste Anforderung: vollständiger Browser-Trainer, eigene Namen/Formen/Texte, zwei Abschnitte, zehn Akteure, 1-Spieler und 2-Spieler mit autoritativer Synchronisation, Reconnect, vier Lernmodi, Replay und vollständig belegte DoD 1–8. Ältere Aussagen „nur Planung“, „kein Multiplayer“ und „44 px Touch-Ziele“ sind überholt; erforderlich sind mindestens 56 px.

## Prüfmatrix

| DoD | Unabhängige Prüfung | Erforderlicher Beleg |
| --- | --- | --- |
| 1 | Normale UI-Pfade für Einzelspieler, Abschnitt I und II; Eingaben ausführen; bis fehlerfreie Auswertung spielen | Browser-Test mit sichtbaren Schritten, keine pageerror/console.error, Ergebniszustand und Screenshots |
| 2 | Beide Varianten und alle Routensätze vollständig enumerieren; zehn Positionen, jede Route höchstens vier Felder; alle sicheren Felder abprüfen | Ausgeführter automatischer Test, exakt 36 unterschiedliche Felder und Fundrunde 1–4 |
| 3 | Simulation unmittelbar vor/nach Lock/Einschlag/Schutzgrenze prüfen, Intervall unabhängig messen | Automatische Assertions für 3,76 s und 0,31 s einschließlich Grenzwerten |
| 4 | Zwei getrennte Browser-Kontexte erstellen, Raum über UI teilen/beitreten; beide bewegen; Zustandsversion und Felder vergleichen; Gast trennen und wieder verbinden | Server und zwei echte Clients, identischer autoritativer Zustand, Reconnect ohne Runde/Identität zu verlieren |
| 5 | 375 px und Desktop testen; Browser-Layout und Screenshots; Joystick, Sprung/Ausweichen, Dialoge und Auswertung | Keine horizontale Überbreite, wesentliche Bedienflächen >=56 px, keine verdeckten Aktionen, sichtbare Screenshots |
| 6 | Menü, Countdown, Suche, Fund, Wechsel, Orb, Abschlussprüfung, Auswertung, Pause, Abbruch gezielt erreichen | Zustandsübergangsbelege in Tests plus normale UI-Prüfung |
| 7 | Runtime-Quellen auf TODO/FIXME/Platzhalter untersuchen; Modi und alle Buttons tatsächlich benutzen | Dateisuche und funktionsbezogene Browser-Assertions; Ausnahme ausschließlich Hard-Profil |
| 8 | Startanleitung auf frischem Prozess ausführen; Regelprofil mit Runtime vergleichen; alle geschätzten Timing-/Schadens-/Bewegungswerte in README finden | README-Prüfung und erfolgreiche Start-/Testbefehle |

## Aktive Edge Cases

- Gleichzeitiger Lock mehrerer Akteure speichert getrennte, unveränderliche Positionen.
- Verlassen des Feldes im Einschlagmoment verändert weder gespeicherten Einschlagort noch Feldaufdeckung; Treffer hängt von tatsächlicher Position beim Einschlag ab.
- Marker außerhalb des Rasters und auf bereits aufgedecktem Feld ergibt verständlichen Fehler statt Crash.
- Schutz muss 0,31 s zusammenhängend sein; kurz herauslaufen setzt ihn zurück.
- Orb erscheint während Wechsel zum sicheren Feld; früher Fund darf Orb-Pflicht nicht stornieren.
- Disconnect während Abschlussprüfung darf weder Zeit/Schutz zurücksetzen noch einen zweiten Gast erzeugen.
- Wiederholt gesendete/reordered Eingaben dürfen keine doppelte Aktion oder teleportierte Position verursachen.
- Pause/Resume, Zeitlupe und Tab-Fokusverlust müssen dieselbe autoritative Zeit respektieren.
- Raum voll, falscher Code, Reload/abgelaufener Raum ergeben verständliche Zustände.
- Resultat-Replay ist als Wiedergabe erkennbar, pausiert/ändert keine laufende Online-Runde und ermöglicht Rückkehr.

## Bekannte Risiken vor Implementierung

1. Bot-Perfektion kaschiert menschliche Fehler; plausible Bots müssen ohne geheimes Wissen suchen und mit benennbaren Abweichungen handeln.
2. „Bots spielen fehlerfrei“ oder ein interner Autopilot beweist keine tatsächlich bedienbare menschliche Runde. Mindestens eine komplette Runde muss mit normalen Steueraktionen durchlaufen werden.
3. Raumcode ist kein Beleg für echtes Multiplayer. Serverzustand, Zustandsversionen und Reconnect müssen unabhängig geprüft werden.
4. Leistung auf einem emulierten 375-px-Viewport ist kein Beweis für alle realen Handys. Ladezeit/FPS nur für die tatsächlich vermessene Umgebung berichten.
5. Normal-Regeln und Zusatzgefahren werden eigenständig angenähert; jede Annahme muss im ausgelieferten Regelprofil und README auffindbar sein.
6. Referenzmarken dürfen in historischen Analysequellen vorkommen, aber keine kopierte Marken-/Textdarstellung in der Produktoberfläche.

## Werkzeuge und Ergebnisprotokoll

Node v24 und Chromium `/usr/bin/chromium` sind vorhanden. Playwright ist unter `/opt/codex/cua_node/lib/node_modules/playwright` verfügbar. Eigene Prüfungen liegen ausschließlich unter `tests/checker-*`; Checker-Berichte unter `CHECKER-*`. Der Checker ändert keine Produktdateien. Abschließende Abnahme erst nach eigener Ausführung; fehlende oder fehlgeschlagene Belege werden ausdrücklich als Ablehnung dokumentiert.
