# Signal Garden

Ein eigenständiger Raid-Trainer für Handy und Desktop. Zehn Suchende decken ein 6×6-Raster auf, erledigen Orb-Aufgaben und erreichen gemeinsam das Schutzfeld. Eigene Formen, eigene Texte, keine externen Assets, keine Accounts und keine kostenpflichtigen Dienste. Die Mechanik ist von der im Projektauftrag rekonstruierten Bingo-Mechanik inspiriert; es wird kein vollständiger Raid nachgebildet.

## 3D · HM-Orbs

Über `/?training=orbs` direkt im Menü auswählen. Desktop nutzt F zum Blocken, auf dem Handy die Taste **Block** gedrückt halten. Der goldene Pfeil zeigt vom Boss zum Kopf. Ziel ist jeweils der doppelt umrandete Kreis am Boden. Rot beim Aufprall am Boden blocken, Blau im Sprung fangen. Während eines Sprungs oder Ausweichens setzt der Block aus. Ein gehaltenes F aktiviert ihn nach der Landung wieder.

![Orbtraining](evidence/temple-1440-1.png)

| Welle | Verteilung | Aufgabe |
|---|---|---|
| 1 | Rot an Kopf und Schwanz, vier blaue Orbs | Blickrichtung lesen und Block halten |
| 2 | Erneut zwei rote und vier blaue Orbs | Auf dem Weg zum neuen Ziel den Wirbeln ausweichen |
| 3 | Ein roter Orb vorn, vier blaue Orbs | Beide Ringe überspringen, dann Rot blocken oder als Gast Blau fangen |

Grundlage ist das [Transkript von CAHOS GAMING ab etwa 32:30](https://www.youtube.com/watch?v=tl_2YQr8zYo&t=1950s). Es beschreibt die roten Orbs relativ zum Boss, die Kombination mit Wirbeln und die Orbanzahl in der zweiten Phase. Eine bildgenaue Vermessung liegt nicht vor. Die Dreierfolge verdichtet die Mechaniken zu einer Übung. Gewertet wird die persönliche Aufgabe. Der Raid kann nach Fehlern weitertrainieren.

**Annahmen** in `src/encounter.js` und `src/model.js` sind acht mögliche Blickrichtungen, Rollenverteilung, Platzierung und Abstand der blauen Orbs (2,92), rote Radien (2,15 bis 2,59), Arenagrenze (3,74), zwei rotierende Wirbel (Bahnradius 1,26, Trefferradius 0,4, je 18 Schaden, 1,2 rad/s) und sämtliche Zeiten. Wellen dauern 7,2 s, der Orb landet nach 5,3–5,9 s bzw. 6,0–6,6 s. Ringstarts bei 1,95 und 3,40 s mit Geschwindigkeit 2,4. Einheiten sind Feldbreiten und Sekunden. Die Szenarionummer reproduziert den gesamten Ablauf, ein leeres Feld erzeugt ein neues Szenario. Bewegungswerte, Orb-Radius, Orb-Schaden, Ringbreite und Ringschaden stammen aus dem editierbaren Trainingsprofil.

Die feste orthografische Kamera projiziert selbst erstellte 3D-Meshes auf Canvas. Der Renderer sortiert Flächen nach Tiefe und zeichnet die eigene Figur zuletzt. Bingo und Zikel behalten ihre Draufsicht. Es gibt keine importierten Assets. Für die UI-Tests bei laufendem Server `node tests/temple-browser.mjs` und `node tests/temple-smoke.mjs` ausführen.

## Himmelszitadelle

![Startmenü](evidence/raid-menu-1440.png)

Wähle unter **Mechanik** entweder **Zikel · Laserwände** oder **Progression · I → Zikel → II**. Geführt zeigt Zielkreise und Restzeit. In der Prüfung bleiben nur die eigentlichen Telegraphen. Für den ersten Versuch empfiehlt sich die halbe Geschwindigkeit unter „Trainingszeit“. Die Kombination ist eine eigene Übungsfolge. Der vollständige Live-Hardmode ist weiterhin unbelegt.

1. Neben der orange markierten Bahn stehen bleiben. Sie verschwindet kurz. Der Blitz trifft alle, die bereits in der Bahn stehen.
2. Nach dem Blitz ins violette Band mit den Rauten treten und bis zum Puls darin bleiben. Weder ein Sprung noch Ausweichen verhindert einen falschen Bahnwechsel.
3. Eine Lücke zwischen den roten Laserstrahlen finden. Die Reihen kommen aus Süden, Westen, Osten und Norden. Die mittlere Lücke ist frei.
4. Bei der letzten Wand durch die Lücke zum persönlichen Himmelsorb laufen und springen. Spieler 1 geht nach unten, Spieler 2 nach oben. Tödliche Treffer werden gewertet, die Übung läuft weiter.

Die Mechanik folgt der Beschreibung im untersuchten [Normal-Trainer](https://ludra.virelai.online/). Eigene Grafik und Geometrie, kein importiertes Spielmaterial. Die Himmelszitadelle entsteht lokal mit `node scripts/sky.mjs`.

### Zikel-Schätzwerte

Das separate Trainingsmodul in `src/zikel.js` enthält die Konfiguration `walls` in Hundertstelsekunden. Diese Werte werden im Quelltext geändert. Das JSON im Menü steuert die gemeinsamen Bewegungs-, Sprung- und Orb-Radien sowie Bingo. Alle Zikel-Zahlen sind Näherungen für das Training.

| Vorgang | Wert |
|---|---|
| Vorbereitung, Abstand der vier Wellen | 4,70 s, 4,00 s |
| Sichtbares Orange, Blitz, violetter Puls ab Wellenstart | 0,55 s, 1,00 s, 2,65 s |
| Start der Laserreihe, Dauer der Querung | 3,25 s, 1,45 s |
| Breite der Bahn, Breite und Tiefe der Laser | 0,98, 0,64 und 0,36 Feldbreiten |
| Laserabstand, Bahnversatz zur Mitte | 2 und 1 Feldbreiten |
| Strafe je Wand, falsche Bahn | 30 Energie, vollständiger Energieverlust |
| Orb-Fenster ab letzter Laserreihe | 3,40 s |

Die beiden Achsen wechseln sich ab. Die Szenarionummer legt die Seite fest. Eine Bewegung per Antippen führt in Zikel direkt zum Ziel. Im Bingo weicht die Wegsuche bekannten Gefahrenfeldern aus.

## Starten

Node.js 22 oder neuer und npm werden benötigt **auf dem Server**, nicht auf dem Handy.

```sh
npm ci
npm start
```

Die App hört auf `0.0.0.0:3000`. Lokal: `http://localhost:3000`. Ein anderer Port ist mit `PORT=3001 npm start` möglich. Keine Build-Schritte oder Zugangsdaten erforderlich. Das Handy benötigt nur einen modernen Browser mit Canvas 2D und WebSocket.

**Die Datei `public/index.html` allein startet keine Simulation.** Öffne die Adresse des laufenden Servers bzw. den vollständigen Vorschau-Link. Auch der Solo-Modus verwendet derzeit den Spielserver. Im GitHub-Dateibetrachter oder als heruntergeladene HTML-Datei läuft die App nicht.

Für zwei Spieler muss derselbe Server für beide erreichbar sein. Im lokalen Netz die IP des Servers verwenden, z. B. `http://192.168.1.20:3000`, **nicht localhost**. Über das Internet einen eigenen Node-Host hinter HTTPS mit WebSocket-Weiterleitung `/socket` einsetzen. Der Hostname wird nicht fest codiert. Die persönliche Cloud-Vorschau ist nur für den Environment-Besitzer zugänglich und daher kein öffentlicher Einladungslink für andere Personen. Dieses Repo veröffentlicht keinen Server und benötigt keinen kostenpflichtigen Hostingdienst.

Wenn ein Reverse Proxy den internen Hostnamen ersetzt, die öffentliche Origin ausdrücklich konfigurieren:

```sh
PUBLIC_ORIGIN=https://dein-spiel.example npm start
```

`PUBLIC_ORIGIN` enthält nur Schema und Host, keinen Pfad. Die Cloud-Vorschau kann alternativ den vom Preview-Launcher gesetzten `CODEX_PREVIEW_HOST` verwenden. Nur diese ausdrücklich konfigurierte Origin und der direkte eigene Host werden akzeptiert; beliebige `X-Forwarded-Host`-Angaben werden nicht als Freigabe übernommen.

## Wenn der Startknopf scheinbar nichts tut

- Während die Spielsteuerung lädt, sind Startaktionen deaktiviert und eine Lademeldung sichtbar. Scheitert ein Modul, bleibt eine verständliche Meldung mit Neuladen-Link stehen.
- Aufbau und Startbestätigung haben ein Acht-Sekunden-Zeitlimit. Bei einem Fehler erscheinen „Erneut versuchen“, „Zum Start“ und „Verbindung prüfen“ statt unbegrenztem Warten.
- „Verbindung prüfen“ unterscheidet einen erreichbaren Spielserver von einer bloßen HTML-Seite oder fehlender Vorschau-Anmeldung. Eine erfolgreiche HTTP-Antwort allein beweist noch keine funktionierende Echtzeitverbindung.
- Ein aktueller Browser-Tab darf die Sitzung steuern; verspätete Nachrichten älterer Verbindungsversuche werden ignoriert. Verbindungsabbrüche werden bis zu dreimal automatisch erneut versucht; danach ist die Wiederholung manuell möglich.
- Ein Startauftrag bleibt bis zur passenden Spielbestätigung erhalten. Nach einer Wiederverbindung wird er bei Bedarf erneut gesendet. Dieselbe Anfrage startet serverseitig höchstens eine Runde; eine verlorene Bestätigung setzt ein bereits laufendes Spiel daher nicht zurück.
- Die private Vorschau verlangt eine passende Anmeldung. Ohne diese liefert das vorgeschaltete Gateway HTTP 401, bevor die App erreichbar ist. Öffne den vollständigen Vorschau-Link im angemeldeten Browser und lade nach einem Update neu.

## Spielen

1. Geführt, Üben, Prüfung oder Frei wählen; Bingo, Zikel oder Progression starten. Eine optionale Szenario-Nummer macht denselben Ablauf wiederholbar.
2. Solo startet mit neun Echos. Für Duo einen Raum öffnen, Link oder sechsstelligen Code teilen, dann gemeinsam starten. Acht Echos füllen die übrigen Positionen.
3. Auf dem Suchfeld bis zur Sperre warten, danach aus dem Marker gehen. Nach dem Fund die Orb-Aufgabe erledigen und ins Rautenfeld wechseln.
4. Beim eigenen Orb außerhalb des Rasters springen. In Abschnitt I diagonale Impulse meiden oder ausweichen; in II wachsende Ringpaare überspringen. Bei Ringüberlappung kann verfügbares Ausweichen den zweiten Kontakt abfangen. Aktiver Schutz hält diese Zusatzgefahren ab.
5. Bis zur Abschlussprüfung auf dem sicheren Feld bleiben. Die Auswertung nennt jeden Lernmoment, Zeitpunkt, Erklärung und Replay.

Steuerung: WASD/Pfeile, Leertaste für Sprung, Umschalt für Ausweichen, P für Pause. Auf dem Handy virtuellen Stick und Aktionstasten verwenden oder ein Ziel antippen. Tap-Bewegung und Echos suchen Umwege um bereits bekannte gefährliche Felder. Direkte Tastatur-/Stick-Bewegung bleibt frei. Alle eigentlichen Bedienelemente sind mindestens 56 CSS-Pixel groß; Canvas ist eine zusammenhängende Zielfläche. Farben werden durch Muster, Kreise, Kreuze und Rauten ergänzt.

Der Gastgeber steuert Pause und Tempo (1×, 0,5×, 0,25×). Das Profil bleibt dabei gleich. Prüfung blendet die Route während des Spiels aus, zeigt ihre Abfolge als Text zur Vorbereitung und behält die Gefahrenanzeige. Üben beginnt ohne Hilfe; Hilfe ist einschaltbar. Frei erlaubt eigene Profile; die Profilbearbeitung steht auch zur transparenten Einsicht in anderen Modi bereit.

## Regelprofil und ehrliche Schätzwerte

**Alle Zahlen des Normal-Profils sind Schätzungen bzw. eigene Trainingsannahmen.** Sie sind keine offizielle Spiel-Spezifikation und garantieren keine Übereinstimmung mit einem Live-Raid. Die UI kennzeichnet das ausdrücklich. Unter „Profil“ lässt sich das vollständige JSON bearbeiten und validiert übernehmen. Es gilt ab der nächsten neuen Runde. Eine Wiederholung nutzt bewusst das Profil der vorigen Runde.

Die vorgegebenen Werte **3,76 s Ablageintervall** und **0,31 s Schutzaufbau** stammen aus der Aufgaben-Rekonstruktion. Alle weiteren Werte sind eigene Annahmen für ein vollständig spielbares Training:

| Parameter in `src/model.js` | Standard | Bedeutung / Einheit |
| --- | --- | --- |
| `interval`, `protect` | 3,76 / 0,31 | Sekunden zwischen Ablagen / ununterbrochener Schutzaufbau |
| `countdown`, `intermission`, `judgement` | 3 / 3 / 1 | Sekunden für Start, Abschnittswechsel und Abschlussanzeige |
| `lock`, `impact` | 1,75 / 2,60 | Sekunden nach Rundenbeginn bis Sperre / Einschlag |
| `stageDuration` | 24 | Such- und Aufgabenzeit pro Abschnitt, Sekunden |
| `speed`, `dodgeSpeed` | 3,2 / 5,5 | Feldbreiten pro Sekunde |
| `markerRadius` | 0,38 | Radius des Einschlags in Feldbreiten |
| `health` | 100 | Anfangsenergie pro Abschnitt |
| `dangerPeriod`, `dangerDamage` | 0,5 / 5 | Sekunden auf gefährlichem Boden je Schaden / Energiepunkte |
| `impactDamage` | 20 | Schaden eines Einschlags |
| `jumpDuration`, `jumpCooldown` | 0,9 / 1,05 | Sprungdauer / Erholungszeit in Sekunden |
| `dodgeDuration`, `dodgeCooldown` | 0,45 / 1,4 | Schutzdauer beim Ausweichen / Erholungszeit in Sekunden |
| `orbSpawnI`, `orbSpawnII`, `orbDeadline` | 4 / 1,5 / 21,5 | Erscheinen / Frist der Orbs, Sekunden pro Abschnitt |
| `orbRadius`, `orbDamage` | 0,58 / 20 | Sammelradius in Feldbreiten / Schaden bei Versäumnis |
| `beamTimes` | 8,5 / 17 | Impulszeitpunkte in Abschnitt I, Sekunden |
| `beamWarning`, `beamDuration`, `beamWidth`, `beamDamage` | 1,5 / 0,55 / 0,32 / 25 | Vorwarnung, Dauer, halbe Linienbreite, Schaden |
| `ringTimes` | 7 / 7,95 / 13 / 13,95 | Ringstarts in Abschnitt II, Sekunden |
| `ringSpeed`, `ringWidth`, `ringDamage` | 1,8 / 0,12 / 20 | Feldbreiten/s, halbe Ringbreite, Schaden |

Weitere bewusste Designentscheidungen: eigene Schlangenrouten mit Rotation; Orb-Positionen am Rand; zwei menschliche Orb-Aufgaben, in II zwei weitere Bot-Orbs; Fundanzeige 0,6 s und Wechselanzeige 1 s; deterministische Bot-Positionierungsvarianz bis 0,081 Felder; Echos planen bekannte sichere Wege, sind aber kein Nachweis perfekter Raid-KI. Lernfehler verhindern das Weiterspielen nicht, auch bei 0 Energie. Sie bleiben im Ergebnis sichtbar; so kann jede Mechanik bis zur Abschlussprüfung geübt werden. Ein fehlerfreies Ergebnis verlangt null eigene Lernfehler.

Das separate versionierte `hardProfile` hat `available: false`, `values: null` und ausdrücklich offene Werte. Es erscheint nicht als spielbarer Hardmode. Eine Beschleunigung wird nicht als Hardmode ausgegeben.

## Architektur und Netzwerk

- `src/model.js`: reines deterministisches Regelmodell, `advance(alterZustand, Eingaben) → neuerZustand`; kein DOM, keine Netzwerkanfragen, kein Zufall außerhalb des Seeds.
- `src/time.js`: Akkumulator mit festen 10-ms-Schritten. Langsames Training ändert nur den Verbrauch von Wandzeit.
- `public/input.js`: vereinheitlichte Tastatur-, Touch- und Ziel-Eingaben; Stoppen bei Fokusverlust.
- `public/render.js` und `public/app.js`: Canvas 2D, Trainingshilfen, Oberflächenzustände, lokale Replay-Aufzeichnung.
- `src/replay.js`: Aufzeichnung in 0,05-s-Simulationsabschnitten und Wiedergabe nach gespeicherten Tick-Abständen. Der Puffer reicht auch bei 0,25× für beide maximal 90 Sekunden langen Abschnitte; die Anzeige 0,5× bezieht sich auf Simulationszeit.
- `server.js`: autoritativer Node-/WebSocket-Server. Clients senden Eingaben, keine Treffer oder Feldzustände. Simulationszustand mit fortlaufender Revision alle ca. 50 ms; serverseitig begrenzte Geschwindigkeit und Eingaben.

Fernbewegung wird zwischen Snapshots interpoliert; lokale Richtungsbewegung bis maximal 120 ms vorausgesagt und mit dem Server korrigiert. Das kaschiert Transportlatenz, ändert aber keine Trefferregel. Es gibt kein unbeschränktes Zurückrollen von Treffern bei sehr hoher Latenz. Zielbewegung wird serverseitig ausgeführt.

Ein pro Platz erzeugtes zufälliges Sitzungstoken bleibt ausschließlich im `sessionStorage` desselben Tabs; Einladungslinks enthalten nur den Raumcode. Der gleiche Browser-Tab kann nach Disconnect oder Reload wieder einsteigen. Währenddessen übernimmt ein Echo; sind beide weg, ruht der Raum. Gegen doppelte Eingaben werden Sequenznummern geprüft. Ein Reload beendet die lokale Replay-Aufzeichnung, nicht die Serversitzung.

Grenzen: Räume liegen im Arbeitsspeicher, verfallen nach einer Stunde Inaktivität und überleben keinen Serverneustart. Zwei menschliche Plätze pro Raum, keine Ranglisten/Accounts, keine Spielclient-Anbindung. Die App hat keinen WebGL-Zwang und lädt weder Fonts noch fremde Assets nach.

## Tests und Belege

```sh
npm test
# Browserprüfungen benötigen Chromium; laufenden Server mit npm start öffnen:
npm run test:browser
# Unabhängige vollständige Touch-/Duo-Prüfung sowie Modi-/Replay-Prüfung:
npm run test:checker-browser
npm run test:checker-ui
# Verbindungsfehler und Start durch einen echten Host-umschreibenden Proxy:
npm run test:startup
npm run test:proxy-browser
```

Die Browserprüfung verwendet standardmäßig `/usr/bin/chromium`. Alternativ `CHROMIUM_PATH=/pfad/zu/chromium` setzen. `TEST_URL` ändert die Zieladresse. Node-Tests decken Routen, echte Lock-Abstände, Schutzgrenze, Gleichzeitigkeit, Orb beim Wechsel, vollständigen Ablauf sowie zwei echte WebSockets mit Reconnect ab. Browserprüfungen steuern echte UI-Eingaben und sammeln Screenshots/Ergebnisse unter `evidence/`.

Die [unabhängige Start-Nachprüfung](CHECKER-FOLLOWUP.md) dokumentiert zusätzlich stillen oder blockierten Verbindungsaufbau, fehlende Module, verlorene Startbefehle und verlorene Spielbestätigungen. Diese reproduzierbaren Fehlerfälle sind von der noch nicht auf dem konkreten Nutzergerät bestätigten Ursache zu unterscheiden.

60 FPS und weniger als zwei Sekunden bis zur bedienbaren Seite sind **Ziele für gemessene Testbedingungen**, keine Garantie für alle Handys und Netze. Es gibt keine Aussage über echte Mobilhardware, solange ausschließlich ein emulierter 375-Pixel-Browser geprüft wurde. Aktuelle Messergebnisse und verbleibende Grenzen stehen im [Entwicklungsprotokoll](PROTOKOLL.md) und in der [unabhängigen Checker-Abnahme](CHECKER-ABNAHME.md).

## Projektdokumente

[Feature-Matrix und Annahmen](docs/FEATURE-MATRIX.md) · [Analyse als historische Beleglage](docs/analysis.md) · [früher Muse-Planungsprompt](prompts/muse.md). Die älteren Planungsunterlagen beschreiben die Vorgeschichte; für den ausgelieferten Umfang gelten diese README und die Feature-Matrix. Im Produkt werden weder Texte, Marken, Code noch Assets des Referenz-Simulators verwendet.


## Zusätzliche Spieltests

- `npm run test:raid` prüft alle vier sichtbaren Bahnen per Canvas-Farbwert und spielt Zikel bei 375 und 1440 Pixeln bis zum Orb und zur Auswertung.
- `PROGRESSION=1 npm run test:checker-browser` spielt die Dreierfolge mit zwei Browserkontexten und einem Wiederverbindungsversuch. Szenario 377 enthält zwei frühe Funde. Für späte Funde und Ringpaare bleibt der separate Bingo-Test mit Szenario 1 bestehen.
- `node tests/raid-compat.mjs` prüft die Touch-Steuerung auch bei älteren Serverständen ohne Dauerangabe.
- `node tests/raid-replay.mjs` prüft Fehler, Replay und Moduswechsel beim selben Szenario.

[Protokoll der Spieltests](PROTOKOLL.md) · [Duo-Durchlauf](evidence/progression.json) · [Zikel auf 375 Pixeln](evidence/raid-375-violet.png)
