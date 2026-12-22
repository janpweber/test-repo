# Mathe-Lernspiele (Prototyp, Klasse 5)

Weltraum-Shooter und Eisturm (Icy-Tower-Stil). Themen: Potenzen, Quadratzahlen, 1×1.

- Zeitdruck: Aliens sinken, im Eisturm steigt Wasser. Tempo wählbar.
- Starten: `index.html` im Browser öffnen, kein Build.
- Test: `node --test lernspiele/lernen.test.js`
- `lernen.js`: Aufgaben und Wiederholung, `spiele.js`: Spiele, `app.js`: Oberfläche und Speichern.

## Spieler
Jeder Spieler hat eigenen Fortschritt, eigenes Thema und Tempo.

## Weltraum-Shooter
- 2D: Handy Joystick links fliegt, Feuerknopf unten rechts schießt (beides gleichzeitig). PC: Maus oder Pfeiltasten/WASD, Maustaste oder Leertaste feuert.
- Zwischen den Aufgaben: neutrale Gegner ohne Aufgabe.
- Antwort-Aliens brauchen 3 Treffer und tun nichts. Richtig: Power-up (Doppel-, Dreifachschuss, Schild). Falsch: Power-down.

## Weltraum-Jagd (Testvariante)
Kleine Raumschiffe mit fertigen Gleichungen, dazwischen neutrale Gegner. Richtige abschießen, falsche ziehen lassen. Entwischt die richtige, zählt das als Fehler. Comic-Look, selbst gezeichnet (`grafik.js`): Schiff S1/S2 wählbar je Spieler, drei Gegner (Jäger, Untertasse, Drohne).
- Health-Leiste (100). Brocken 32, Asteroiden 15–18, Boss-Schuss 10, entwischte richtige Rechnung 20, Splitter 3 (nicht abschießbar, nur ausweichen). Bei 0 ist die Runde verloren.
- Skill-Balken oben links: füllt sich durch richtige (viel) und neutrale Abschüsse (wenig), sinkt bei falschen. Voll = Boss kommt; wer ihn besiegt, steigt ein Level auf und wählt eines von drei Extras (`extras.js`).
- Richtige abgeschossen: die falschen dazu lösen sich auf.

## Eisturm Turbo (Testvariante, `turbo.js`)
Nach dem Vorbild von Icy Tower: Anlauf gibt Sprunghöhe, Wände werfen zurück, der Turm scrollt von selbst und immer schneller (kein Wasser). Handy: links Joystick, rechts Sprungknopf; PC: Pfeile und Leertaste.
Alle 4 Platten eine Aufgabe: Frage direkt über drei Antwortplatten (beim Klettern oben angeheftet), man springt selbst drauf. Richtig = Katapult, falsch = Platte bricht. Rettungsringe (max. 3) katapultieren nach einem Absturz wieder hoch; Sterne und Federschuhe zum Einsammeln.

## Endgegner (`boss.js`)
Am Rundenende: alle gerechneten Aufgaben in Reihenfolge, grün richtig, rot die eigene falsche Wahl. Rote muss man antippen und richtig lösen, sonst geht es nicht weiter.

Ist der Skill-Balken voll, kommt vor der nächsten Aufgabe ein Boss: Krake (Aufgabe → Ergebnis) oder Meteor-Koloss (Ergebnis → Rechnung) im Wechsel. Gefragt werden die wackligsten Aufgaben. Richtige Blase öffnet ein Angriffsfenster (2 s, Boss schießt dann nicht); nur dann sinkt der Energiebalken (ca. 10 Treffer). Besiegt: Pokal (bleibt beim Spieler), Leben voll.

## Wiederholung
- Jede Aufgabe hat eine Stufe 0–4; je niedriger, desto häufiger.
- Fehler: kommt nach 3 Aufgaben wieder, danach nochmal.
- Schwäche überträgt sich auf die Gruppe (1×1-Reihe, Exponent, Basis).
- Lange nicht Geübtes wird wieder wahrscheinlicher.
- Jede dritte Aufgabe ist möglichst eine, die schon klappt.
- Richtig, aber langsam, zählt nicht als „sitzt“.
