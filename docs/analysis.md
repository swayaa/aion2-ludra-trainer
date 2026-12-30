# Analyse und Beleglage

Untersuchungsstand: 30.12.2026.

## Untersuchtes Ziel

Die Beschreibung des [Shorts](https://www.youtube.com/shorts/OGXircCmPSM) verweist auf [Virelais Simulator](https://ludra.virelai.online/). Untersucht wurde das öffentlich ausgelieferte HTML/JavaScript dieser Website. Der Clip wurde nicht abgespielt; eine Untertitelspur war nicht verfügbar. Die heutige Website kann vom Stand des Clips abweichen.

Die aktuelle Website bezeichnet ihr Angebot als Normal-Raid-Trainer für zehn Spieler mit Bots, Lernmodi und Touch-Eingaben. Ein Hardmode wurde im untersuchten Stand nicht belegt. Bingo I und II sind Kampfabschnitte, keine Schwierigkeitsgrade.

## Rekonstruierter Kern

Ein zufälliges sicheres Feld liegt auf einem 6×6-Raster. Zehn Positionen erhalten Suchrouten mit bis zu vier Ablagen. Ein Marker folgt dem Spieler, speichert beim Lock dessen Position und trifft zeitversetzt. Der Einschlag deckt das Feld auf. Gefährliche Felder verursachen danach periodisch Schaden. Nach dem Fund müssen Schutz und verbleibende Orb-Aufgaben rechtzeitig erledigt werden.

Im untersuchten aktiven Bingo-Modul beträgt das Ablageintervall 3,76 s; die Schutzprüfung verlangt mindestens 0,31 s Aufenthalt im sicheren Feld. Der ausgelieferte Code enthält auch einen anderen Konstantensatz. Werte dürfen deshalb nicht allein anhand einer Textsuche übernommen werden.

**Diese Werte beschreiben den Simulator, keine offiziell bestätigten Raid-Regeln.** Der Autor kennzeichnet manche Zeiten, Abstände und Kampfwerte als Schätzungen.

## Ausgeführte Prüfung

Die Routenfunktionen wurden isoliert ausgeführt. Beide Routensätze wurden für beide Bingo-Varianten geprüft: Alle vier Kombinationen decken mit zehn Positionen jeweils genau 36 unterschiedliche Felder ab. Für jedes mögliche sichere Feld lag die zugeordnete Fundrunde zwischen eins und vier.

Das belegt die interne Routenabdeckung, nicht die Vollständigkeit des Kampfmodells. Ein interaktiver Spieltest, ein echter Handytest und ein Multiplayer-Test wurden nicht durchgeführt. Der Scraper konnte die 3D-Arena wegen fehlendem WebGL2 nicht rendern; die Cloud-Browsersteuerung startete nicht.

## Offene Fragen

- Welche zusätzlichen Mechaniken und Zeitfenster unterscheiden Normal und Hard im gewünschten regionalen Patchstand?
- Welche Bingo-I-/Bingo-II-Gefahren müssen für ein brauchbares Training zwingend enthalten sein?
- Welche Bewegungs-, Sprung- und Ausweichparameter entsprechen dem gewünschten Spieler-Setup?
- Reicht die vorgeschlagene 2D-Draufsicht, oder soll bereits die erste Version eine 3D-Kamera erhalten?

## Konsequenz für den Nachbau

Beobachtete Simulatorwerte, echte Raid-Belege und eigene Designentscheidungen getrennt führen. Hardmode erst als raidnah anbieten, wenn seine Regeln belegt sind. Eine bloße Beschleunigung kann als Reaktionstraining dienen, aber nicht als bestätigter Hardmode.
