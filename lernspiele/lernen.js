// Aufgaben und Wiederholungslogik. Kein DOM, damit beide Spiele (und Tests) dieselbe Logik nutzen.
(function (root) {
  'use strict';

  const HOCH = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  const hoch = (n) => String(n).split('').map((z) => HOCH[z]).join('');
  const zahl = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f');
  const produkt = (b, e) => Array(e).fill(b).join(' · ');
  const mischen = (a, rnd) => {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  // Schlüssel: p:Basis:Exponent (Wert), s:… (als Potenz schreiben), e:… (Exponent finden), m:a:b (1×1, a ≤ b).
  // Die Reihenfolge in einem Thema ist die Reihenfolge, in der neue Aufgaben dazukommen.
  const THEMEN = {
    potenzen: [
      's:3:2', 'p:3:2', 'p:2:2', 's:5:3', 'p:5:2', 'p:10:2', 'p:2:3', 'p:4:2', 's:2:4', 'p:10:3',
      'p:6:2', 's:7:2', 'p:7:2', 'p:3:3', 'e:10:2', 'p:8:2', 'p:9:2', 'e:2:3', 'p:2:4', 's:4:3',
      'p:10:4', 'p:4:3', 'p:5:3', 'p:2:5', 'e:10:4', 'p:11:2', 'p:12:2', 'e:3:3', 's:6:5', 'p:3:4',
      'p:10:5', 'e:2:5', 'p:2:6', 'e:5:3', 'p:10:6', 'p:6:3', 'e:3:4', 'p:2:7', 'p:2:8', 'e:2:6', 'p:2:10',
    ],
    quadrat: [2, 3, 5, 10, 4, 6, 7, 8, 9, 11, 12, 20, 15, 13, 14, 16, 17, 18, 19].map((n) => `p:${n}:2`),
    einmaleins: (() => {
      const leicht = [2, 10, 5, 3, 4, 9, 6, 8, 7];
      const alle = [];
      leicht.forEach((a, i) => leicht.slice(0, i + 1).forEach((b) => alle.push(`m:${Math.min(a, b)}:${Math.max(a, b)}`)));
      return alle;
    })(),
  };

  const teile = (key) => {
    const [art, a, b] = key.split(':');
    return { art, a: +a, b: +b };
  };

  // Teilen durch zweistellige Zahlen: je Teiler ein Lernstand (d:12), die Zahl wird jedes Mal neu gewürfelt.
  const TEILER = [11, 12, 15, 20, 25, 13, 14, 16, 18, 17, 19].map((d) => `d:${d}`);

  // Gruppen, über die sich Schwächen übertragen: ganze Reihe beim 1×1, Exponent und Basis bei Potenzen.
  const gruppen = (key) => {
    const { art, a, b } = teile(key);
    if (art === 'd') return [`d${a}`];
    if (art === 'm') return a === b ? [`r${a}`] : [`r${a}`, `r${b}`];
    return [`h${b}`, `b${a}`, `art-${art}`];
  };

  const kurz = (key) => {
    const { art, a, b } = teile(key);
    if (art === 'd') return `: ${a}`;
    if (art === 'm') return `${a} · ${b}`;
    if (art === 's') return produkt(a, b);
    if (art === 'e') return `${a}ˣ = ${zahl(a ** b)}`;
    return a + hoch(b);
  };

  // reihe: beim Reihentraining steht die Reihenzahl immer hinten (3 · 7, 4 · 7, …)
  function aufgabe(key, anzahl, rnd = Math.random, reihe = null) {
    const { art, a, b } = teile(key);
    let frage, richtig, wichtig = [], rest = [], erklaerung;

    if (art === 'm') {
      const [x, y] = reihe === b ? [a, b] : reihe === a ? [b, a] : rnd() < 0.5 ? [a, b] : [b, a];
      const w = x * y;
      frage = `${x} · ${y} = ?`;
      richtig = w;
      wichtig = [x * (y + 1), x * (y - 1), (x + 1) * y, (x - 1) * y];
      rest = [w + 10, w - 10, w + 2, w - 1];
      erklaerung = `${x} · ${y} = ${w}`;
      if (x > 5 && x < 10) erklaerung += `. Trick: 5 · ${y} + ${x - 5} · ${y} = ${5 * y} + ${(x - 5) * y}`;
      wichtig = mischen(wichtig, rnd);
    } else if (art === 'p') {
      const w = a ** b;
      frage = `${a}${hoch(b)} = ?`;
      richtig = w;
      if (a * b !== w) wichtig = [a * b]; // der typische Fehler: 5³ = 15
      rest = a === 10
        ? [w * 10, w / 10, w * 100, w * 2, w + 10]
        : [(a + 1) ** b, (a - 1) ** b, b > 2 ? a ** (b - 1) : w + a, w + a, w - a, w + 10, w - 10, w + 2];
      // Plausibel bleiben: eine zweistellige Zahl hoch irgendwas ist nie zweistellig (12² = 24 sieht niemand als möglich an)
      if (a >= 10) { wichtig = wichtig.filter((x) => x >= 100); rest = rest.filter((x) => x >= 100); }
      erklaerung = b > 7 ? `${a}${hoch(b)} = ${zahl(w)}, also ${b}-mal die ${a} malnehmen` : `${a}${hoch(b)} = ${produkt(a, b)} = ${zahl(w)}`;
    } else if (art === 's') {
      frage = `${produkt(a, b)} = ?`;
      const w = a ** b;
      const formen = [[`${b}${hoch(a)}`, b ** a], [`${a} · ${b}`, a * b], [`${a}${hoch(b + 1)}`, a ** (b + 1)], [`${a + 1}${hoch(b)}`, (a + 1) ** b]];
      // Wertgleiche Formen (2⁴ und 4²) wären ebenfalls richtig und fallen deshalb raus.
      rest = formen.filter((f) => f[1] !== w).map((f) => f[0]);
      richtig = `${a}${hoch(b)}`;
      erklaerung = `${b}-mal die ${a}: ${produkt(a, b)} = ${a}${hoch(b)}`;
    } else {
      const w = a ** b;
      frage = `${a} hoch ? = ${zahl(w)}`;
      richtig = b;
      rest = [b + 1, b - 1, b + 2, b + 3].filter((n) => n > 0);
      if (w / a !== b && w / a < 100) wichtig = [w / a];
      erklaerung = `${a}${hoch(b)} = ${produkt(a, b)} = ${zahl(w)}`;
    }

    const text = (x) => (typeof x === 'number' ? zahl(x) : x);
    const loesung = text(richtig);
    const falsch = [...new Set([...wichtig, ...mischen(rest, rnd)]
      .filter((x) => typeof x === 'string' || (x > 0 && Number.isInteger(x))).map(text))]
      .filter((x) => x !== loesung).slice(0, anzahl - 1);
    const optionen = mischen([{ text: loesung, ok: true }, ...falsch.map((t) => ({ text: t, ok: false }))], rnd);
    return { key, frage, loesung, optionen, erklaerung };
  }

  // Umgedreht: das Ergebnis steht fest, gesucht ist die passende Rechnung.
  const term = (key) => { const { art, a, b } = teile(key); return art === 'm' ? `${a} · ${b}` : a + hoch(b); };
  const wert = (key) => { const { art, a, b } = teile(key); return art === 'm' ? a * b : a ** b; };
  function umgekehrt(key, liste, anzahl, rnd = Math.random) {
    const w = wert(key), werte = new Set([w]), falsch = [];
    // Nah liegende Ergebnisse zuerst, sonst wäre die Lösung schon am Schätzen erkennbar.
    for (const k of mischen(liste, rnd).sort((x, y) => Math.abs(wert(x) - w) - Math.abs(wert(y) - w))) {
      if (falsch.length >= anzahl - 1) break;
      if (!werte.has(wert(k))) { werte.add(wert(k)); falsch.push(term(k)); }
    }
    const optionen = mischen([{ text: term(key), ok: true }, ...falsch.map((t) => ({ text: t, ok: false }))], rnd);
    return { key, kopf: zahl(w), loesung: `${term(key)} = ${zahl(w)}`, optionen };
  }

  // Schritte zu z. B. 528 : 12: Was aus der 12er-Reihe passt in 52 (48, also 480)? Rest 528 − 480 = 48.
  // Dann beide Teile teilen, Rechenweg als Belohnung, zum Schluss eine ähnliche Aufgabe ohne Hilfe.
  function teilAufgabe(key, rnd = Math.random) {
    const d = teile(key).a;
    const zehner = 1 + Math.floor(rnd() * (d > 15 ? 3 : 4)), einer = 2 + Math.floor(rnd() * 8);
    const q = 10 * zehner + einer, gross = 10 * zehner * d, klein = einer * d, n = d * q;
    const vorne = Math.floor(n / 10), passt = zehner * d;
    // Zwilling: gleiche Zehner, andere Einer
    const andere = [2, 3, 4, 5, 6, 7, 8, 9].filter((e) => e !== einer);
    const q2 = 10 * zehner + andere[Math.floor(rnd() * andere.length)], n2 = d * q2;

    const rechnen = (frage, wert, falsch, erklaerung, hinweis) => ({
      frage, loesung: zahl(wert), erklaerung, hinweis,
      optionen: mischen([{ text: zahl(wert), ok: true },
        ...mischen([...new Set(falsch.filter((x) => x > 0 && x !== wert))], rnd).slice(0, 2).map((x) => ({ text: zahl(x), ok: false }))], rnd),
    });
    const schritte = [
      {
        ...rechnen(`Was passt in ${vorne}?`, passt, [passt - d, passt + d, passt + 2 * d].slice(0, zehner > 1 ? 2 : 3),
          `${zehner} · ${d} = ${passt} passt noch in ${vorne}`, `Größte Zahl der ${d}er-Reihe, die nicht drüber ist`),
        protokoll: `Größte Zahl der ${d}er-Reihe bis ${vorne} → ?`,
      },
      rechnen(`${zahl(n)} − ${zahl(gross)} = ?`, klein, [klein + 10, klein - 10, klein + 100],
        `${zahl(n)} = ${zahl(gross)} + ${klein}`, 'Was bleibt übrig?'),
      rechnen(`${zahl(gross)} : ${d} = ?`, 10 * zehner, [zehner, 10 * zehner + 10, 10 * zehner - 10, 100 * zehner],
        `${zahl(gross)} : ${d} = ${10 * zehner}, weil ${10 * zehner} · ${d} = ${zahl(gross)}`, 'Erster Teil'),
      rechnen(`${klein} : ${d} = ?`, einer, [einer + 1, einer - 1, einer + 2, 10 * einer],
        `${klein} : ${d} = ${einer}, weil ${einer} · ${d} = ${klein}`, 'Zweiter Teil'),
      rechnen(`${zahl(n2)} : ${d} = ?`, q2, [q2 + 10, q2 - 10, q2 + 1, q2 - 1],
        `${zahl(n2)} : ${d} = ${q2}`, 'Jetzt du: ganz ohne Hilfe'),
    ];
    // Rechenzettel: was vor dem jeweiligen Schritt schon feststeht
    const kopf = `${zahl(n)} : ${d} = ?`;
    const zettel = [
      [kopf, `${vorne} Zehner: wie oft ${d}?`],
      [kopf, `${passt} passt → ${zahl(gross)}`, `${zahl(n)} = ${zahl(gross)} + …`],
      [kopf, `${zahl(n)} = ${zahl(gross)} + ${klein}`, `${zahl(gross)} : ${d} = …`],
      [kopf, `${zahl(n)} = ${zahl(gross)} + ${klein}`, `${zahl(gross)} : ${d} = ${10 * zehner}`, `${klein} : ${d} = …`],
      [`✓ ${zahl(n)} : ${d} = ${q}`, `${zahl(n2)} : ${d} = ?`],
    ];
    schritte.forEach((s, i) => Object.assign(s, { key, schritt: i, zettel: zettel[i] }));
    // Rechenweg als Belohnung, bevor es mit dem Zwilling weitergeht
    schritte[4].belohnung = [`${zahl(n)} : ${d}`, `= ${zahl(gross)} : ${d} + ${klein} : ${d}`, `= ${10 * zehner} + ${einer}`, `= ${q}`];
    return { key, n, d, q, n2, q2, ergebnis: `${zahl(n2)} : ${d} = ${q2}`, schritte };
  }

  const TAG = 864e5;
  const MAX = 4;
  const GEWICHT = [10, 6, 3, 1.2, 0.5]; // je unsicherer (Stufe 0), desto häufiger
  const GLEICHZEITIG = 6; // so viele wacklige Aufgaben, bevor neue dazukommen

  // 1×1: zwischen einzelnen Aufgaben kommt immer wieder eine ganze Reihe am Stück, der Reihe nach.
  const REIHEN = [2, 3, 4, 5, 6, 7, 8, 9, 10];
  const REIHEN_LOS = { 7: 3, 8: 3, 6: 1.5, 9: 1.5 }; // 7er und 8er sitzen oft schlecht (übrige: 0,4)
  const EINZELN = 3; // so viele gemischte Aufgaben vor der nächsten Reihe

  const leer = (jetzt = Date.now()) => ({ v: 1, start: jetzt, n: 0, items: {}, gruppen: {} });

  class Trainer {
    constructor(stand, { rnd = Math.random, jetzt = Date.now } = {}) {
      this.stand = stand || leer(jetzt());
      this.rnd = rnd;
      this.jetzt = jetzt;
      this.zug = 0;
      this.wieder = []; // { key, ab }: feste Wiederholungen in den nächsten Zügen
      this.zuletzt = [];
      this.neueRunde();
    }

    neueRunde() { this.reihe = null; this.folge = []; this.einzeln = 0; }

    // Welche Reihe als nächste drankommt: 7er und 8er bevorzugt, eigene Fehler noch stärker.
    waehleReihe() {
      const lose = REIHEN.map((r) => [r, r === this.letzteReihe ? 0 : (REIHEN_LOS[r] || 0.4) * (1 + 8 * (this.stand.gruppen[`r${r}`] || 0))]);
      let z = this.rnd() * lose.reduce((s, [, n]) => s + n, 0);
      return (lose.find(([, n]) => (z -= n) < 0) || lose[lose.length - 1])[0];
    }

    schwaeche(key) {
      return Math.max(...gruppen(key).map((g) => this.stand.gruppen[g] || 0));
    }

    // Die Aufgabe, die am schlechtesten sitzt (für den Endgegner). Ohne Geübtes: eine der schwereren.
    schwerste(thema, ausser = []) {
      const liste = THEMEN[thema];
      const note = (k, i) => {
        const it = this.stand.items[k];
        return (it ? (MAX - it.s) * 10 + Math.min(it.f, 5) : 5 + (10 * i) / liste.length) + this.schwaeche(k) * 20 + this.rnd();
      };
      return liste.map((k, i) => [k, note(k, i)]).filter(([k]) => !ausser.includes(k)).sort((a, b) => b[1] - a[1])[0][0];
    }

    // Zufallszug, bei dem unsichere Aufgaben mehr Lose haben.
    ziehe(wahl) {
      let r = this.rnd() * wahl.reduce((s, k) => s + this.gewicht(k), 0);
      return wahl.find((k) => (r -= this.gewicht(k)) < 0) || wahl[wahl.length - 1];
    }

    gewicht(key) {
      const it = this.stand.items[key];
      const schwach = this.schwaeche(key);
      if (!it) return 4 * (1 + 2 * schwach);
      const tage = Math.max(0, (this.jetzt() - it.z) / TAG);
      return GEWICHT[it.s] * (1 + 2 * schwach) * (1 + Math.min(3, tage / 3));
    }

    naechste(thema) {
      const liste = thema === 'teilen' ? TEILER : THEMEN[thema];
      this.zug++;
      this.inReihe = null;
      if (thema === 'einmaleins') {
        // Eine fällige Fehleraufgabe geht vor, erst dann beginnt die nächste Reihe
        const offen = this.wieder.some((w) => w.ab <= this.zug && liste.includes(w.key) && w.key !== this.zuletzt[0]);
        if (!this.folge.length && this.einzeln >= EINZELN && !offen) {
          this.reihe = this.letzteReihe = this.waehleReihe();
          this.folge = REIHEN.map((n) => `m:${Math.min(n, this.reihe)}:${Math.max(n, this.reihe)}`);
          this.einzeln = 0;
        }
        if (this.folge.length) {
          const k = this.folge.shift();
          this.inReihe = this.reihe;
          this.wieder = this.wieder.filter((w) => w.key !== k);
          this.zuletzt = [k, ...this.zuletzt].slice(0, 2);
          return k;
        }
        this.einzeln++;
      }
      const faellig = this.wieder.filter((w) => w.ab <= this.zug && liste.includes(w.key) && w.key !== this.zuletzt[0])
        .sort((a, b) => a.ab - b.ab)[0];
      const bekannt = liste.filter((k) => this.stand.items[k]);
      // Jede dritte Aufgabe klappt wahrscheinlich: Erfolgserlebnis statt nur Problemfälle.
      const sicher = this.zug % 3 ? [] : bekannt.filter((k) => this.stand.items[k].s >= 2
        && !this.zuletzt.includes(k) && this.schwaeche(k) < 0.25);
      let key;
      if (sicher.length) {
        key = this.ziehe(sicher);
      } else if (faellig) {
        key = faellig.key;
      } else {
        const wacklig = bekannt.filter((k) => this.stand.items[k].s < 2).length;
        const neu = wacklig < GLEICHZEITIG ? liste.filter((k) => !this.stand.items[k]).slice(0, 3) : [];
        let wahl = [...bekannt, ...neu].filter((k) => !this.zuletzt.includes(k));
        if (!wahl.length) wahl = liste.filter((k) => k !== this.zuletzt[0]);
        key = this.ziehe(wahl);
      }
      this.wieder = this.wieder.filter((w) => w.key !== key);
      this.zuletzt = [key, ...this.zuletzt].slice(0, 2);
      return key;
    }

    // langsam: richtig, aber noch nicht flüssig. Zählt als richtig, steigt aber nicht auf „sitzt“.
    antwort(key, ok, langsam = false) {
      const st = this.stand;
      const alt = st.items[key];
      const it = alt || { s: 0, r: 0, f: 0, z: 0 };
      if (ok) {
        it.r++;
        it.s = langsam ? Math.max(1, it.s) : alt ? Math.min(MAX, it.s + 1) : 2;
        if (it.s < 2) this.wieder.push({ key, ab: this.zug + 6 });
      } else {
        it.f++;
        it.s = 0;
        this.wieder.push({ key, ab: this.zug + 3 });
      }
      it.z = this.jetzt();
      st.items[key] = it;
      gruppen(key).forEach((g) => { st.gruppen[g] = 0.8 * (st.gruppen[g] || 0) + (ok ? 0 : 0.2); });
      st.n++;
      return it;
    }
  }

  // Welcher von zwei gespeicherten Ständen gilt: der nach dem letzten Zurücksetzen, dann der mit mehr Antworten.
  const neuerer = (a, b) => {
    if (!a || a.v !== 1) return b && b.v === 1 ? b : null;
    if (!b || b.v !== 1) return a;
    if (a.start !== b.start && (!a.n || !b.n)) return a.start > b.start ? a : b;
    return a.n >= b.n ? a : b;
  };

  // Ein Spielerprofil von zwei Geräten zusammenführen. Gelöscht bleibt gelöscht.
  const mischeSpieler = (a, b) => {
    if (!a || !b) return a || b || null;
    if (a.geloescht || b.geloescht) return a.geloescht ? a : b;
    const stand = neuerer(a.stand, b.stand);
    return stand === b.stand ? b : a;
  };

  root.Lernen = { teilAufgabe, TEILER, THEMEN, mischeSpieler, umgekehrt, Trainer, aufgabe, kurz, teile, gruppen, leer, neuerer, zahl, hoch };
  if (typeof module !== 'undefined') module.exports = root.Lernen;
})(globalThis);
