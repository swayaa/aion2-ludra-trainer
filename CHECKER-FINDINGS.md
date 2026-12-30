# Gefundene Probleme und Gegenproben

## F1 · Fehlender finaler Netzwerkzustand · korrigiert

Der erste unabhängige 375-px-Browserlauf erreichte beim Client keinen finalen Zustand innerhalb von 85 Sekunden. Ursache im Server: Der normale 50-ms-Broadcast konnte den Abschluss verpassen; anschließend wurden fertige Räume übersprungen. Der Builder erzwingt nun den finalen Broadcast. Gegenprobe: `tests/checker-network.test.js` verbindet den Gast während der Abschlussprüfung wieder und verlangt die Ergebnisse bei beiden Clients. Zusätzlich endete der vollständige Browserlauf danach korrekt.

## F2 · Header-Link kleiner als 56 px · korrigiert

Der Scan aller sichtbaren Menüaktionen fand die Marken-Startseitenverknüpfung bei 375 px mit 162×36 px, auf Desktop mit 211×43 px. Nach `min-height:56px` ist der vollständige Menüscan in `tests/checker-performance.mjs` grün. Die Logozeichnung selbst muss dafür nicht größer werden.

## F3 · Früher Sprung beim zweiten Ring · Teststrategie korrigiert

Ein erster technisch gesteuerter Touch-Lauf löste den Sprung schon ungefähr 0,28 Sekunden vor dem Wellenkontakt aus und traf bei Bewegung Richtung Ringzentrum in eine Lücke zwischen Sprungdauer und Cooldown. Dies wurde nicht durch geänderte Produktregeln umgangen. Der erfolgreiche Lauf benutzt bei überlappendem Kontakt das verfügbare Ausweichen als legale zusätzliche Eingabe. Beide Abschnitte endeten anschließend ohne Lernfehler. Der Befund beweist eine notwendige aktive Gefahrenreaktion, keinen fehlenden Endzustand.

## F4 · Replay-Puffer und Wiedergabegeschwindigkeit bei Zeitlupe · korrigiert

Die ursprüngliche Oberfläche behielt höchstens 2500 Netzwerk-Snapshots, also bei 20 Hz etwa 125 Sekunden Wandzeit. Ein vollständiger Standardlauf bei 0,25× dauert ungefähr 236 Sekunden. Frühe Fehler aus Abschnitt I würden damit beim Endergebnis aus dem Replay-Puffer fallen. Gleichzeitig wurde die Wiedergabe durch einen festen Framewechsel alle 100 ms gesteuert: Die behauptete 0,5×-Wiedergabe hing tatsächlich vom Zeitlupenfaktor während der Aufnahme ab.

Der Builder hat die Aufnahme auf Simulationszeit-Sampling umgestellt und die Wiedergabe anhand gespeicherter Ticks implementiert (`src/replay.js`). Unabhängige Gegenprobe in `tests/checker-replay.test.js`: zwei Abschnitte mit maximal je 90 s, vierfache langsame Transport-Snapshots, frühe Fehler bleiben vorhanden; 0,5×-Wiedergabe schreitet unabhängig vom Snapshot-Abstand um exakt 100 Ticks in zwei Wandsekunden voran. Zusätzliche echte Browserprobe ergab 0,51 Simulationssekunden Fortschritt in einer Wandsekunde bei angezeigten 0,5×. Alle vier Modi und Replay wurden nach der Korrektur erneut über die Oberfläche geprüft. Der Abnahmeblocker ist geschlossen.
