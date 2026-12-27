# Mathe-Lernspiele (Prototyp, Klasse 5)

Weltraum-Jagd und Eisturm Turbo (Icy-Tower-Stil). Themen: Potenzen, Quadratzahlen, 1×1.

- Zeitdruck: Raumschiffe fliegen durch, der Turm scrollt. Tempo wählbar.
- Starten: `index.html` im Browser öffnen, kein Build.
- Test: `node --test lernspiele/lernen.test.js`
- `lernen.js`: Aufgaben und Wiederholung, `spiele.js`: Jagd-Regeln, `turbo.js`: Turbo, `app.js`: Oberfläche und Speichern.

Am Rundenende: alle gerechneten Aufgaben in Reihenfolge, grün richtig, rot die eigene falsche Wahl. Rote muss man antippen und richtig lösen (erst eintippen mit Ziffernblock, bei Fehler Auswahlknöpfe), sonst geht es nicht weiter.

## Spieler
Jeder Spieler hat eigenen Fortschritt, eigenes Thema und Tempo.

## Weltraum-Jagd
Kleine Raumschiffe mit fertigen Gleichungen, dazwischen neutrale Gegner. Richtige abschießen, falsche ziehen lassen. Entwischt die richtige, zählt das als Fehler. Comic-Look, selbst gezeichnet (`grafik.js`): Schiff S1/S2 wählbar je Spieler, drei Gegner (Jäger, Untertasse, Drohne).
- Health-Leiste (100). Brocken 32, Asteroiden 15–18, Boss-Schuss 10, entwischte richtige Rechnung 20, Splitter 3 (nicht abschießbar, nur ausweichen). Bei 0 ist die Runde verloren.
- Skill-Balken oben links: füllt sich durch richtige (viel) und neutrale Abschüsse (wenig), sinkt bei falschen. Voll = Boss kommt; wer ihn besiegt, steigt ein Level auf und wählt eines von drei Extras (`extras.js`).
- Richtige abgeschossen: die falschen dazu lösen sich auf.

## Eisturm Turbo (`turbo.js`)
Nach dem Vorbild von Icy Tower: Anlauf gibt Sprunghöhe, Wände werfen zurück, der Turm scrollt von selbst und immer schneller (kein Wasser). Handy: Taste links, Sprung in der Mitte, Taste rechts; PC: Pfeile und Leertaste.
Alle 12 Platten eine Aufgabe: erst die Frage, kurz danach darüber drei Antwortplatten (beides kurz vorher schon oben angeheftet), man springt selbst drauf. Richtig = Katapult, falsch = Platte bricht. Rettungsringe (max. 3) katapultieren nach einem Absturz wieder hoch; Sterne und Federschuhe zum Einsammeln.

## Endgegner (`boss.js`)
Ist der Skill-Balken voll, kommt vor der nächsten Aufgabe ein Boss: Krake (Aufgabe → Ergebnis) oder Meteor-Koloss (Ergebnis → Rechnung) im Wechsel. Gefragt werden die wackligsten Aufgaben. Richtige Blase öffnet ein Angriffsfenster (2 s, Boss schießt dann nicht); nur dann sinkt der Energiebalken (ca. 10 Treffer). Besiegt: Pokal (bleibt beim Spieler), Leben voll.

## Eisturm Teilen
Geteilt durch zweistellige Zahlen (11 bis 25), 3 Aufgaben je Runde, wie beim schriftlichen Teilen: Die Aufgabe steht im Turm, die 8 ist eingefroren. 12 in 52, 4 · 12, 52 − 48, die 8 durch dreimal Draufspringen befreien, am Ergebnis-Tor beide Ziffern selbst holen, 48 : 12, dann eine ähnliche Aufgabe ohne Hilfe und ein Raketenflug. Die Antworten liegen im Kletterweg. Teiler mit Fehlern kommen öfter.

## Reihen-Rallye
1×1-Reihe 2 bis 20 (1· bis 20·) auf Zeit. Tasten: links/rechts wechseln die Spur, TURBO rast durch das Ergebnis (ohne Turbo rollt das Auto langsam weiter). Oder direkt ein Schild antippen. Die Aufgabe (z. B. „3 · 7“) steht fest über der Straße, jede 5. (5·, 10·, 15·, 20·) ist hervorgehoben. Falsch: Crash, Öl oder Matsch, immer 1,5 s, danach dieselbe Aufgabe noch einmal. Der Rekord fährt als Rivale mit. Bestenliste (Top 5) je Reihe über alle Spieler dieses Geräts/Kontos.

Welten nach Schwierigkeit (Sterne in der Reihenwahl):

| Stufe | Reihen | Welt |
|---|---|---|
| ★ | 2, 5, 10, 11, 20 | Blumenwiese |
| ★★ | 3, 4, 15 | Wüstenschlucht |
| ★★★ | 6, 9, 12 | Dschungel-Tempel |
| ★★★★ | 7, 8, 14, 16 | Eisgipfel bei Nacht |
| ★★★★★ | 13, 17, 18, 19 | Vulkanland |

Bis 12 angelehnt an Fehlerquoten aus Schulstudien (6 bis 9 und 12 am schwersten), ab 13 geschätzt.

## Wiederholung
- 1×1: Nach je 3 gemischten Aufgaben kommt eine ganze Reihe am Stück (2·n bis 10·n). 7er und 8er bevorzugt, Reihen mit Fehlern noch stärker.
- Jede Aufgabe hat eine Stufe 0–4; je niedriger, desto häufiger.
- Fehler: kommt nach 3 Aufgaben wieder, danach nochmal.
- Schwäche überträgt sich auf die Gruppe (1×1-Reihe, Exponent, Basis).
- Lange nicht Geübtes wird wieder wahrscheinlicher.
- Jede dritte Aufgabe ist möglichst eine, die schon klappt.
- Richtig, aber langsam, zählt nicht als „sitzt“.
