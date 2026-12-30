# Nachbauplan

## Vorgaben und Vorschläge

Vorgaben: Browser, Handy und Desktop, Bingo-Training, Normal und Hard als Ziel. Aktuell sind Analyse und Planung beauftragt.

Vorschlag für den Einstieg: Einzelspieler mit simulierten Mitspielern, 2D-Draufsicht, eigene einfache Grafiken und lokal gespeicherte Einstellungen. Airtable gehört nicht zum Projekt. Online-Multiplayer, Accounts und Ranglisten sind nicht Teil des ersten Vorschlags.

## Umsetzungsschritte

1. **Regelprofil dokumentieren:** Patch/Region, Quellenstatus, Feldzustände, Markerphasen und zusätzliche Gefahren erfassen. Unbelegte Parameter sichtbar als Annahmen markieren.
2. **Simulation bauen:** Raster, reproduzierbarer Zufall, Akteure, Timer, Lock und Einschlag, Schutzprüfung und Ergebnis. Die Simulation soll ohne Renderer prüfbar sein.
3. **Bedienung ergänzen:** WASD/Pfeiltasten am Desktop; virtueller Stick und große Aktionstasten auf Touch-Geräten. Pause bei Fokusverlust; kein hängender Bewegungseingang.
4. **Trainingsablauf gestalten:** Moduswahl, kurze Anleitung, Countdown, Übung, verständliche Fehlerauswertung und sofortiger Wiederholungsversuch.
5. **Lernhilfen ergänzen:** sichtbare Route, aktuelle Ablage und nächste Aktion; Hilfen abschaltbar. Optional verlangsamte Simulation und Wiederholung desselben Szenarios.
6. **Hardmode belegen:** eigenes Regelprofil anhand passender Primärbelege erstellen. Bis dahin im UI als noch nicht verfügbar kennzeichnen.
7. **Grafiken einsetzen:** freigegebene eigene Assets einbauen und auf echten Mobilgeräten prüfen. Dekoration darf Gefahren nicht verdecken.

## Technischer Vorschlag

TypeScript mit einer kompakten Web-Oberfläche und Canvas-Renderer. Simulation mit festen Zeitschritten; Darstellung getrennt über requestAnimationFrame. Eingaben werden in gemeinsame Aktionen übersetzt, damit Tastatur und Touch dieselben Regeln verwenden. Ein späterer 3D-Renderer darf weder Trefferprüfung noch Raid-Zeiten verändern.

Ein Backend ist für das erste lokale Einzelspielertraining nicht erforderlich. Einstellungen und Ergebnisse können im Browser gespeichert werden; keine Zugangsdaten im Client.

## Abnahmekriterien

- Eine Runde lässt sich auf Desktop und Handy starten, pausieren und erneut spielen.
- Dieselbe Szenariokennung und dieselben zeitlich erfassten Eingaben ergeben bei gleicher Regelversion dasselbe Resultat.
- Markerposition wird beim Lock gespeichert; spätere Bewegung ändert den Einschlagsort nicht.
- Sicheres Feld, gefährliches Feld und Schutzstatus sind zusätzlich durch Form oder Symbol erkennbar.
- Die Auswertung nennt den konkreten Fehler und eine verständliche Korrektur.
- Kein horizontales Überlaufen bei schmalen Viewports; Touch-Ziele mindestens 44×44 CSS-Pixel.
- Als Ziel 60 FPS auf vereinbarten Testgeräten; gemessene Leistung dokumentieren, keine pauschale Garantie für alle Handys.
- Ungeprüfte Hardmode-Regeln werden nicht als raidgenau ausgegeben.

## Sinnvolle Prüfungen

Grenzfälle bei Lock und Einschlag, Schutzverzögerung, Feldgrenzen, Abdeckung der Suchrouten sowie Wiederholbarkeit prüfen. Zusätzlich Tastatur-/Touch-Verhalten, Fokusverlust, Größenänderung und sichtbare Gefahren im Browser testen.
