# Mathe-Lernspiele (Prototyp, Klasse 5)

Weltraum-Shooter und Eisturm (Icy-Tower-Stil). Themen: Potenzen, Quadratzahlen, 1×1.

- Zeitdruck: Aliens sinken, im Eisturm steigt Wasser. Tempo wählbar.
- Starten: `index.html` im Browser öffnen, kein Build.
- Test: `node --test lernspiele/lernen.test.js`
- `lernen.js`: Aufgaben und Wiederholung, `spiele.js`: Spiele, `app.js`: Oberfläche und Speichern.

## Spieler
Jeder Spieler hat eigenen Fortschritt, eigenes Thema und Tempo.

## Weltraum-Shooter
- 2D: Handy wischen fliegt, Feuerknopf unten rechts schießt (beides gleichzeitig). PC: Maus oder Pfeiltasten/WASD, Maustaste oder Leertaste feuert.
- Zwischen den Aufgaben: neutrale Gegner ohne Aufgabe.
- Antwort-Aliens brauchen 3 Treffer und tun nichts. Richtig: Power-up (Doppel-, Dreifachschuss, Schild). Falsch: Power-down.

## Weltraum-Jagd (Testvariante)
Kleine Raumschiffe mit fertigen Gleichungen, dazwischen neutrale Gegner. Richtige abschießen, falsche ziehen lassen. Entwischt die richtige, zählt das als Fehler. Comic-Look in `neon.js` (selbst gezeichnet): Schiff S1/S2 wählbar je Spieler, vier Gegnertypen, Mischung je Runde anders.
- Start mit Doppelschild. Treffer oder entwischte richtige Rechnung kostet eine Stufe; ohne Schild ist die Runde verloren.
- Skill-Balken oben links: füllt sich durch richtige (viel) und neutrale Abschüsse (wenig), sinkt bei falschen. Voll = Level hoch: 4 s Zeit, eines von drei Extras zu wählen (`extras.js`).
- Richtige abgeschossen: die falschen dazu lösen sich auf.

## Eisturm Turbo (Testvariante, `turbo.js`)
Nach dem Vorbild von Icy Tower: Anlauf gibt Sprunghöhe, Wände werfen zurück, das Wasser steigt immer schneller. Beim Klettern springt der Pinguin selbst.
Alle 5 Platten eine Aufgabe: Frage direkt über drei Antwortplatten. Richtig = Katapult, falsch = Platte bricht. Rettungsringe (max. 3) katapultieren nach einem Absturz wieder hoch; Sterne und Federschuhe zum Einsammeln.

## Endgegner (`boss.js`)
Vor jeder 5. Aufgabe der Jagd: 3 s Ruhe, dann Krake (Aufgabe → Ergebnis) oder Meteor-Koloss (Ergebnis → Rechnung) im Wechsel. Gefragt werden die wackligsten Aufgaben. Richtige Blase öffnet ein Angriffsfenster (2,5 s); nur dann sinkt der Energiebalken (ca. 10 Treffer). Besiegt: Pokal (bleibt beim Spieler), Schilde voll.

## Wiederholung
- Jede Aufgabe hat eine Stufe 0–4; je niedriger, desto häufiger.
- Fehler: kommt nach 3 Aufgaben wieder, danach nochmal.
- Schwäche überträgt sich auf die Gruppe (1×1-Reihe, Exponent, Basis).
- Lange nicht Geübtes wird wieder wahrscheinlicher.
- Jede dritte Aufgabe ist möglichst eine, die schon klappt.
- Richtig, aber langsam, zählt nicht als „sitzt“.
