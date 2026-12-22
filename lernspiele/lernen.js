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

  // Gruppen, über die sich Schwächen übertragen: ganze Reihe beim 1×1, Exponent und Basis bei Potenzen.
  const gruppen = (key) => {
    const { art, a, b } = teile(key);
    if (art === 'm') return a === b ? [`r${a}`] : [`r${a}`, `r${b}`];
    return [`h${b}`, `b${a}`, `art-${art}`];
  };

  const kurz = (key) => {
    const { art, a, b } = teile(key);
    if (art === 'm') return `${a} · ${b}`;
    if (art === 's') return produkt(a, b);
    if (art === 'e') return `${a}ˣ = ${zahl(a ** b)}`;
    return a + hoch(b);
  };

  function aufgabe(key, anzahl, rnd = Math.random) {
    const { art, a, b } = teile(key);
    let frage, richtig, wichtig = [], rest = [], erklaerung;

    if (art === 'm') {
      const [x, y] = rnd() < 0.5 ? [a, b] : [b, a];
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

  const TAG = 864e5;
  const MAX = 4;
  const GEWICHT = [10, 6, 3, 1.2, 0.5]; // je unsicherer (Stufe 0), desto häufiger
  const GLEICHZEITIG = 6; // so viele wacklige Aufgaben, bevor neue dazukommen

  const leer = (jetzt = Date.now()) => ({ v: 1, start: jetzt, n: 0, items: {}, gruppen: {} });

  class Trainer {
    constructor(stand, { rnd = Math.random, jetzt = Date.now } = {}) {
      this.stand = stand || leer(jetzt());
      this.rnd = rnd;
      this.jetzt = jetzt;
      this.zug = 0;
      this.wieder = []; // { key, ab }: feste Wiederholungen in den nächsten Zügen
      this.zuletzt = [];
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
      const liste = THEMEN[thema];
      this.zug++;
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

  root.Lernen = { THEMEN, mischeSpieler, umgekehrt, Trainer, aufgabe, kurz, teile, gruppen, leer, neuerer, zahl, hoch };
  if (typeof module !== 'undefined') module.exports = root.Lernen;
})(globalThis);
