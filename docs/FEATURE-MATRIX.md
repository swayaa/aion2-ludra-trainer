# Feature-Matrix und Annahmen

Produktname: **Signal Garden**. Eigene geometrische Darstellung, keine externen Assets, keine Marken oder Texte des Referenzprodukts im Spiel.

| Anforderung | Umsetzung | Beleg |
| --- | --- | --- |
| Reines Regelmodell | Deterministische ESM-Funktionen, Eingabe → neuer Zustand | tests/model.test.js |
| Zeitsteuerung | 10-ms-Schritte, Pause, 1×/0,5×/0,25× | Timing- und Integrationstests |
| Steuerung | WASD/Pfeile, Tap-Ziel, Touch-Stick, Sprung/Ausweichen >=56px | Browserprüfung 375px/Desktop |
| Training | Geführt/Üben/Prüfung/Frei, Hinweise abschaltbar, I/II/beide | Browserprüfung |
| Auswertung | Ereignisse mit Simulationszeit, Fehlerklassen, lokales Replay | Browserprüfung |
| Bots | Neun bzw. acht Bots; deterministische Reaktions- und Positionsvarianz | Modell und Integration |
| Online | Autoritativer Server, 2 Plätze, Raumcode/Link, Wiederverbindung | Zwei-Client-Test |
| Regelprofile | Normal-Schätzwerte bearbeitbar; Hard versioniert, nicht verfügbar | Profiltests |

## Offene Angaben als explizite Annahmen

Die Eingabevorgaben geben keine vollständigen Zeiten für Lock, Einschlag, Strahlen, Orbs, Bewegung und Lebenspunkte vor. Diese werden als eigene Trainingsregeln gewählt, sämtlich im Normal-Profil aufgeführt und in der UI als Schätzwerte markiert. Es wird keine Übereinstimmung mit einem Live-Raid behauptet.

Phase I übt zusätzlich einen angekündigten diagonalen Impuls; Phase II zwei auslaufende Ringpaare. Orbs erscheinen während der Suche, sodass die Aufgabe auch bei frühem Fund bleibt. Zwei menschliche Plätze erhalten in beiden Abschnitten eine Orb-Aufgabe. Die übrigen Aufgaben übernehmen Bots. Sprung sammelt einen nahen Orb; Ausweichen schützt kurz vor Impulsen. Ein Fund beendet weitere neue Marker, bereits gesperrte Marker schlagen noch ein.

Eine Runde dauert pro Abschnitt ungefähr 30 Sekunden, zuzüglich Countdown und Pause. Das echte Ende prüft kontinuierlichen Schutz und Orb-Erfüllung. Fehler beenden eine Runde nicht sofort, damit die ganze Mechanik geübt werden kann. Die Auswertung trennt menschliche Fehler von Bot-Aktionen.

Einzel- und Zweispieler nutzen denselben kostenlosen Node-Server. Eine getrennte Backend-Installation auf dem Handy ist nicht erforderlich. Räume leben im Arbeitsspeicher; Serverneustart beendet Räume. Disconnect ersetzt vorübergehend den Platz durch einen Bot und bewahrt die Teilnahme per geheimem Sitzungstoken. Wiederverbinden ist auf demselben Gerät/Browser möglich. Räume werden nach Inaktivität entfernt. Link/Code sind keine Accounts.

Die Cloud-Vorschau ist privat für den Environment-Besitzer. Für zwei Personen ist ein gemeinsam erreichbarer Node-Host mit WebSocket-Unterstützung nötig; ein öffentliches Hosting wird nicht automatisch eingerichtet und es wird kein kostenpflichtiger Dienst eingesetzt.
