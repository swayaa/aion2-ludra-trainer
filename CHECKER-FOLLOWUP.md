# Unabhängige Nachprüfung · Start und Erreichbarkeit

Stand: 30.12.2026. **Ergebnis: Die nachgeprüften Start-, Diagnose- und Retry-Pfade sind bestanden; kein offener Befund in diesem Prüfumfang.** Anlass: Nutzer meldet, dass die Website noch nicht produktiv zu funktionieren scheint. Diese Prüfung untersucht typische Start-/Hostingfehler; sie behauptet nicht, die konkrete Ursache auf dem Gerät des Nutzers bereits bewiesen zu haben.

Geprüft wurde die lokale App auf Port 3000 in Chromium mit 375×812, Touch, mobiler Viewport-Semantik und iPhone-User-Agent. Das ist **keine Prüfung von echtem iOS/Safari**. Es wurden weder neue Hostingdienste verwendet noch zusätzliche Websites veröffentlicht.

## Reproduzierte Ergebnisse vor Korrektur

| Fall | Beobachtung | Urteil |
| --- | --- | --- |
| Socket öffnet, Server sendet kein `welcome` | Nach neun Sekunden steht weiterhin „Verbinde …“. Menü sichtbar, Spiel startet nicht, keine Fehlererklärung oder Wiederholungsaktion. | **Fehler reproduziert:** fehlender Handshake-Timeout. |
| WebSocket von Gateway abgelehnt | Status springt zu „Verbindung unterbrochen“. Startmenü bleibt, aber keine Erklärung, ob Server fehlt, Netzwerk ausfällt oder WebSocket blockiert wird. | **UX-Fehler reproduziert:** zu wenig Diagnose, insbesondere für statisches Hosting. |
| Alte Sitzung nach Serverneustart / abgelaufenem Raum | Veraltetes Token wird gelöscht; Toast erklärt „Raum nicht gefunden oder abgelaufen.“. Ein neuer Solo-Start funktioniert danach. | Bestanden; vorhandenes Fehlerhandling räumt die Sitzung auf. |
| Fünf schnelle physische Doppelstarts | Alle fünf Versuche erreichten das Spiel ohne Page-Error; teils wurden zwei Sockets geöffnet. | Kein Totalausfall reproduziert. Mehrfache Verbindungserstellung bleibt vermeidbar. |
| iPhone-artiger 375-px-Viewport | Menübreite und Dokumentbreite jeweils 375 px; Startaktionen bedienbar, kein horizontales Überlaufen. | Bestanden für diese Chromium-Emulation. Kein Safari-Nachweis. |

Belege: [Prüfskript](tests/checker-startup.mjs), [JSON mit Einzelbeobachtungen](evidence/checker-startup.json), [hängender Start auf 375 px](evidence/checker-startup-silent375.png).

## Ausgeführte Gegenproben der ersten Korrektur

Die Startup-Suite ist inzwischen von einem Reproducer zu einer assertierenden Gegenprobe erweitert worden. Stiller Socket: nach acht Sekunden dauerhafte Diagnose; „Verbindung prüfen“ erkennt den erreichbaren Server, „Erneut versuchen“ führt anschließend ins echte Spiel. Gateway-Ablehnung: Diagnose und Wiederholung funktionieren ebenfalls. Ein künstliches 404 von `core/model.js` wird durch den Bootstrap sichtbar erklärt, Startaktionen bleiben deaktiviert und ein Reload nach Beheben des Modulausfalls startet das Spiel. Ein verzögertes App-Modul lässt den Startknopf deaktiviert, bis dessen Handler tatsächlich registriert sind. Die alte Sitzung erholt sich weiterhin; fünf Doppelstarts erzeugten nun jeweils genau einen Socket. Alle Fälle liefen bei 375 px ohne horizontales Überlaufen. Die aktuellen **38 Node-Tests** wurden unabhängig erfolgreich ausgeführt; [Protokoll](evidence/checker-followup-node.txt). Die Proxy-Regression ist eingeschlossen: explizit konfigurierte öffentliche Origin wird trotz internem Host-Rewrite akzeptiert, eine andere fremde Origin bleibt gesperrt.

## Zusätzlicher ACK-Retry-Fehler · gefunden und korrigiert

Ein weiterer tatsächlicher Test lässt den Socket `welcome` liefern und verwirft danach nur den ersten `start`-Befehl. Die App zeigt nach acht Sekunden korrekt die Diagnose. „Erneut versuchen“ verbindet sich jedoch nur erneut mit dem bereits angelegten Raum. Dessen `welcome` hat noch `game:null`, und die Rundennachricht wird nicht wiederholt. Ergebnis: „Verbunden“, Menü sichtbar, Spiel unsichtbar, Diagnose verschwunden. Damit ist noch ein Fehler beim Wiederholen eines unbestätigten Starts belegt.

Der Builder hält nun die ausstehende Rundennachricht bis zur echten Bestätigung einer passenden `runId` fest. Nach Reconnect mit `game:null` wird dieselbe Anfrage wiederholt; bei bereits vorhandener Runde wird nur fortgesetzt. Der Server behandelt wiederholte `requestId`-Werte idempotent.

Unabhängige Gegenproben sind grün: Der verworfene erste Start wird nach Retry tatsächlich ausgeführt. In der gespiegelten Prüfung lief die Runde bereits, aber sämtliche Spielbestätigungen wurden vor dem Client verborgen. Retry setzte dieselbe `runId` von Tick 793 auf Tick 815 fort; es wurde insgesamt nur **ein** Startbefehl gesendet und die Uhr nicht zurückgesetzt. Ein zusätzlicher eigener Socket-Test prüft wiederholte Start- und Retry-IDs direkt gegen den echten Server. [Startup-Belege](evidence/checker-startup.json), [Netzwerk-Gegenprobe](tests/checker-network.test.js).

Insgesamt bestanden **zwölf assertierende Browserfälle** einschließlich fünf schneller Doppelstarts. Die Bilder [Modulausfall](evidence/checker-startup-module404.png) und [echtes Spiel nach stiller Verbindung und Retry](evidence/checker-startup-silent-recovered375.png) wurden visuell geprüft. Der geprüfte Produkt-Arbeitsstand ist über [SHA-256-Dateihashes](evidence/checker-followup-sha256.txt) festgehalten.

## Ursprünglich angeforderte Korrekturen

1. Verbindungsaufbau und Handshake begrenzen, z. B. auf acht Sekunden. Ein stiller Socket darf nicht unbegrenzt „Verbinde …“ anzeigen.
2. Fehlerzustand dauerhaft und unmittelbar bei den Startaktionen anzeigen: „Keine Verbindung zum Spielserver“ mit „Erneut versuchen“ und „Zurück zum Menü“. Eine Diagnose darf den eigentlichen Grund nicht erfinden: WebSocket blockiert und Server offline sind ohne weitere Informationen nicht sicher unterscheidbar.
3. Eine verständliche Hosting-Erklärung anzeigen: Auch Solo benötigt diesen Node-/WebSocket-Server; eine statisch veröffentlichte HTML-Seite oder ein GitHub-Repository ist noch kein laufender Spielserver.
4. Während des Startens Doppelauslösung verhindern. Ausschließlich der aktuell aktive Socket darf Session und Oberfläche verändern; alte callbacks müssen ignoriert werden.
5. Bei abgelaufenen Räumen weiterhin Sitzung löschen und neuen Start erlauben; diesen bereits funktionierenden Pfad nicht verschlechtern.

## Erreichbarkeitsgrenze

Die existierende Cloud-Vorschau ist eine persönliche, authentifizierte Vorschau für den Environment-Besitzer. Sie ist nicht automatisch ein öffentliches Produktionshosting und kein frei zugänglicher Einladungslink für andere Personen. Ein öffentliches GitHub-Repository stellt den Quellcode bereit, betreibt aber den benötigten Node-/WebSocket-Server nicht. Für externe Duo-Spieler muss ein gemeinsam erreichbarer Server laufen; eine neue Veröffentlichung wurde in dieser Nachprüfung nicht beauftragt oder vorgenommen.

**Nachprüfungsstatus:** Die zwei ursprünglichen Diagnoseprobleme und der zusätzliche ACK-Retry-Fehler sind unabhängig gegengeprüft korrigiert. Die konkrete Ursache des Nutzers ist mangels Gerätetraffic nicht festgestellt. Die frühere Gameplay-Abnahme und diese Nachprüfung sind weiterhin keine öffentliche Hosting- oder echte Safari-Abnahme.
