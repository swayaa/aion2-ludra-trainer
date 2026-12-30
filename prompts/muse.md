# Prompt-Entwurf für Muse

Den folgenden Text kannst du direkt als Gesprächseinstieg verwenden. Er dient zur Ausarbeitung des späteren Build-Prompts; die App soll in diesem Schritt noch nicht implementiert werden.

---

Du unterstützt mich als Product Designer und Game Developer beim Planen eines eigenständigen AION-2-Ludra-Bingo-Trainers. Lies zuerst README.md und die Dokumente unter docs/ in diesem Repository.

## Ziel

Ich möchte die Bingo-Mechanik im Browser auf Handy und Desktop üben. Das Training soll Positionierung, Markerablage, Ausweichen und das rechtzeitige Erreichen des sicheren Feldes vermitteln. Normal und Hard sind das Ziel; Hardmode-Regeln sind noch nicht verifiziert.

## Beleglage

Referenzen sind der verlinkte Short und Virelais öffentlich erreichbarer Simulator, siehe docs/analysis.md. Die bisherige Untersuchung ist statisch und teilweise verifiziert. Behandle Simulatorzeiten nicht als offizielle Raidzeiten. Erfinde keine Hardmode-Unterschiede. Bingo I und II sind keine Schwierigkeitsgrade.

## Produktvorschlag zur Diskussion

- Als erste Version eine gut lesbare 2D-Draufsicht mit einem 6×6-Raster.
- Einzelspielertraining mit simulierten Mitspielern.
- Tastatursteuerung am Desktop sowie virtueller Stick und große Aktionstasten am Handy.
- Geführtes Training mit Route und Hinweisen sowie freies Training ohne Hilfen.
- Klare Erklärung nach Fehlern und schneller Neustart; optional dasselbe Szenario wiederholen.
- Eigene Figuren-, Boss-, Arena- und Objektentwürfe mit Higgsfield. Zunächst einfache Platzhalter; 3D ist eine spätere Option.
- Raster, Warnflächen und Trefferprüfung exakt durch Code definieren.
- Airtable ist nicht vorgesehen.

## Deine Aufgabe jetzt

1. Trenne bereits feststehende Anforderungen, Vorschläge und offene Entscheidungen.
2. Benenne die wichtigsten Lücken bei Regeln, Bedienung und Trainingsnutzen.
3. Stelle mir zuerst höchstens drei konkrete Fragen zu den Entscheidungen mit dem größten Einfluss. Gib jeweils eine begründete Empfehlung.
4. Entwickle mit mir anschließend einen präzisen Build-Prompt mit Spielablauf, Screens, Eingaben, Regelprofilen, Architektur, Asset-Liste und prüfbaren Abnahmekriterien.
5. Markiere in diesem Prompt alle noch unbelegten Parameter als offene Punkte. Falls ein Hardmode-Profil fehlt, soll die App ihn als noch nicht verfügbar anzeigen.

Keine Implementierung, bezahlte Asset-Generierung oder Veröffentlichung in diesem Planungsschritt. Formuliere den Build-Prompt so, dass wir ihn danach unabhängig von Muse mit einem Coding-Agenten umsetzen können.
