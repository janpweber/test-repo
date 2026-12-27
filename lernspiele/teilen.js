// Eisturm Teilen: Variante des Turms. Geteilt durch zweistellige Zahlen wie beim schriftlichen Teilen.
// Die Antwortplatten liegen im Kletterweg, die letzte Ziffer steckt im Eis, nach jeder Aufgabe geht es
// im Raketenflug nach oben. Das Rechenblatt oben rechts füllt sich Schritt für Schritt.
(function (root) {
  'use strict';
  const { klemme, form, oval, kasten, schrift, funken, platte } = root.Spiele.kit;
  const Turbo = root.Spiele.turbo;

  const ABSTAND = 95;  // wie im Turm: Höhe zwischen zwei Kletterplatten
  const HOCH = 150;    // Antwortplatten über dem Sims
  const SIMS = 880;    // Absprung vom Sims: reicht sicher auf die Antworten
  const KLETTERN = [4, 3, 3, 5, 4]; // Platten vor jedem Schritt (beim vierten: bis zum Eisblock)
  const FLUG = 5;      // Sekunden Raketenflug
  const TINTE = '#041a20', GRUEN = '#17703f', ROT = '#d9553f', BLASS = '#04191f40';

  // Das Rechenblatt, 250 Einheiten breit. s.stand: welcher Schritt gerade gefragt ist (4 = alles fertig).
  function maleBlatt(c, x, y, b, stand, geholt) {
    const zeilen = [1, 1, 2, 3, 5][stand];
    const hoehe = 18 + zeilen * 28;
    kasten(c, '#eefafaf2', x, y, 250, hoehe, 12);
    const ziffern = String(b.n), L = ziffern.length, spalte = (i) => x + 34 + i * 19, reihe = (i) => y + 23 + i * 28;
    const z = (t, ende, r, farbe = TINTE) => [...String(t)].forEach((q, i, a) => schrift(c, q, spalte(ende - a.length + 1 + i), reihe(r), 30, 27, farbe));
    const strich = (von, bis, r) => kasten(c, TINTE, spalte(von) - 10, reihe(r) + 13, spalte(bis) - spalte(von) + 20, 3, 1);
    const runter = stand >= 4 || geholt;
    [...ziffern].forEach((q, i) => schrift(c, q, spalte(i), reihe(0), 30, 27, i === L - 1 && !runter ? BLASS : TINTE));
    if (!runter) kasten(c, ROT, spalte(0) - 9, reihe(0) + 14, spalte(L - 2) - spalte(0) + 18, 3, 1);
    schrift(c, `: ${b.d} =`, spalte(L - 1) + 46, reihe(0), 70, 21, TINTE);
    const e1 = spalte(L - 1) + 96;
    schrift(c, stand >= 1 ? String(b.zehner) : '_', e1, reihe(0), 30, 27, stand >= 1 ? GRUEN : BLASS);
    schrift(c, stand >= 4 ? String(b.einer) : '_', e1 + 19, reihe(0), 30, 27, stand >= 4 ? GRUEN : BLASS);
    if (stand >= 2) {
      const laenge = String(b.prod).length;
      schrift(c, '−', spalte(L - 1 - laenge) - 19, reihe(1), 24, 24, TINTE);
      z(b.prod, L - 2, 1);
      strich(L - 1 - laenge, L - 2, 1);
      schrift(c, `${b.zehner} · ${b.d}`, spalte(L - 1) + 96, reihe(1), 70, 15, '#4d6a72');
    }
    if (stand >= 3 && geholt || stand >= 4) {
      z(b.rest, L - 2, 2);
      z(b.ziffer, L - 1, 2, stand === 3 ? ROT : TINTE);
    } else if (stand === 3) z(b.rest, L - 2, 2);
    if (stand >= 4) {
      schrift(c, '−', spalte(L - String(b.unten).length) - 19, reihe(3), 24, 24, TINTE);
      z(b.unten, L - 1, 3);
      strich(L - String(b.unten).length, L - 1, 3);
      z(0, L - 1, 4, GRUEN);
    }
    return hoehe;
  }

  class Teilen extends Turbo {
    constructor(api) {
      super(api);
      this.nahTempo = 0.2;   // Kopfrechnen braucht Zeit: an der Aufgabe scrollt es kaum
      this.maxSchneller = 2;
      this.obenFest = 215;   // vorab gezeigte Antworten sitzen unter dem Rechenblatt
      this.ringe = 2;
      this.blatt = null; this.nr = 0; this.karte = null; this.eis = null; this.flug = null; this.geholt = false;
    }

    platten_(anzahl) {
      for (let i = 1; i <= anzahl; i++) {
        const w = 0.24 + Math.random() * 0.14, wurf = Math.random();
        this.platten.push({
          art: 'normal', y: this.oben + i * ABSTAND, w, x: w / 2 + Math.random() * (1 - w), nr: 1,
          ding: wurf < 0.1 ? 'ring' : wurf < 0.2 ? 'feder' : wurf < 0.65 ? 'stern' : null,
        });
      }
      this.oben += anzahl * ABSTAND;
    }

    // Ein breiter Sims und darüber die drei Antworten. Darüber geht es erst nach der richtigen weiter.
    antwortStufe(a) {
      const sims = { art: 'sims', y: this.oben + ABSTAND, x: 0.5, w: 1, nr: 1 };
      this.platten.push(sims, ...a.optionen.map((o, i) => ({ ...o, art: 'antwort', y: sims.y + HOCH, x: (i + 0.5) / 3, w: 0.29, nr: 1 })));
      this.aufgabe = { boden: sims, y: sims.y + HOCH, zeit: 0, offen: true, frage: a.frage };
      this.oben = sims.y + HOCH;
    }

    neu(a) {
      this.blatt = a.blatt; this.nr = a.schritt; this.geholt = false; this.eis = null;
      this.platten_(KLETTERN[a.schritt]);
      if (a.schritt === 3) {
        // Erst die Ziffer aus dem Eis holen, dann kommen die Antworten
        const links = Math.random() < 0.5, p = { art: 'normal', y: this.oben + ABSTAND, x: links ? 0.24 : 0.76, w: 0.42, nr: 1 };
        this.platten.push(p);
        this.oben = p.y;
        this.eis = { x: p.x, y: p.y, platte: p, a };
        this.aufgabe = null;
      } else this.antwortStufe(a);
      // Vor der ersten Frage steht die Aufgabe da, vor der ähnlichen Aufgabe das fertige Blatt
      if (a.schritt === 0 || a.schritt === 4) {
        this.karte = { art: a.schritt ? 'fertig' : 'aufgabe', t: 0, frage: a.frage };
        this.griff = null; this.halten = false;
      }
    }

    // Solange eine Karte gezeigt wird, steht der Turm. Weiter geht es per Tippen oder Taste.
    weiter() { if (this.karte?.t > 1) this.karte = null; }
    zeiger(art, x, y, typ, id) {
      if (this.karte) { if (art === 'runter') this.weiter(); return; }
      super.zeiger(art, x, y, typ, id);
    }
    taste(code, runter) {
      if (this.karte) { if (runter) this.weiter(); return; }
      super.taste(code, runter);
    }

    absprung() {
      const sims = this.auf?.art === 'sims';
      super.absprung();
      if (sims) this.vy = SIMS;
      this.waehlt = sims; // nur ein Sprung vom Sims wählt, beim Klettern landet man nie aus Versehen
    }

    antworten(p) {
      if (!p.ok) return super.antworten(p);
      const auf = this.aufgabe, f = this.feld();
      if (auf.offen) this.api.antwort(true, auf.zeit); else this.api.punkte(30);
      for (const q of this.platten) if (q.art === 'antwort' && q !== p) this.truemmer.push({ ...q, v: 0, t: 1.2 });
      this.platten = this.platten.filter((q) => q.art !== 'antwort');
      // Aus der richtigen Platte wird ein breiter Tritt: Platz zum Anlaufnehmen, weiter ohne Katapult
      const tritt = { art: 'start', y: p.y, x: 0.5, w: 1, nr: 1 };
      this.platten.push(tritt);
      this.auf = tritt; this.vy = 0; this.aufgabe = null; this.letzte = p.y; this.waehlt = false;
      funken(this.funken, f.x0 + p.x * f.b, this.bildY(p.y), ['#ffffff', '#ffe08a', '#c9f3f5'], 24);
      this.meldung('Richtig!');
      if (this.nr === 4) this.abheben(); else this.api.fertig();
    }

    abheben() {
      let x = this.x;
      const sterne = Array.from({ length: 16 }, (_, i) => {
        x = klemme(x + (Math.random() - 0.5) * 0.5, 0.1, 0.9);
        return { x, y: this.y + 250 + i * 120 };
      });
      this.flug = { t: FLUG, sterne };
      this.auf = null; this.vy = 0; this.vx = 0;
      this.api.ton('sprung');
    }

    fliegen(dt, tasten) {
      const f = this.flug, feld = this.feld(), { H } = this.api.groesse();
      const r = (tasten.has('ArrowRight') || tasten.has('KeyD') ? 1 : 0) - (tasten.has('ArrowLeft') || tasten.has('KeyA') ? 1 : 0)
        || (this.gedrueckt('r') ? 1 : 0) - (this.gedrueckt('l') ? 1 : 0);
      this.t += dt; f.t -= dt;
      this.x = klemme(this.x + r * 0.9 * dt, 0.05, 0.95);
      if (r) this.blick = r;
      this.y += 430 * dt;
      this.kamera = Math.max(this.kamera, this.y - H * 0.35);
      f.sterne = f.sterne.filter((s) => {
        if (Math.abs(s.x - this.x) * feld.b > 34 || Math.abs(s.y - this.y - 28) > 40) return true;
        this.api.punkte(25);
        funken(this.funken, feld.x0 + s.x * feld.b, this.bildY(s.y), ['#ffe08a', '#ffffff'], 8);
        return false;
      });
      for (const m of this.texte) { m.t -= dt; m.y -= 30 * dt; }
      this.texte = this.texte.filter((m) => m.t > 0);
      if (f.t > 0) return;
      // Sicher landen; der Turm wartet, bis man wieder springt
      const p = { art: 'start', y: this.y, x: 0.5, w: 1, nr: 1 };
      this.platten = [p]; this.truemmer = [];
      this.oben = this.y; this.auf = p; this.letzte = this.y; this.los = false; this.flug = null;
      this.stufe = Math.max(this.stufe, Math.round(this.y / ABSTAND));
      this.api.fertig();
    }

    schritt(dt, tasten) {
      if (this.karte) {
        this.karte.t += dt;
        if (this.karte.t > 12) this.karte = null;
        return;
      }
      if (this.flug) return this.fliegen(dt, tasten);
      super.schritt(dt, tasten);
      const e = this.eis;
      // Wer auf der Eisplatte landet, hat die Ziffer
      if (e && this.phase === 'klettern' && this.auf === e.platte) {
        this.eis = null; this.geholt = true;
        funken(this.funken, this.feld().x0 + e.x * this.feld().b, this.bildY(e.y + 40), ['#bfeff5', '#ffffff'], 30);
        this.meldung(`Die ${this.blatt.ziffer} ist da!`);
        this.api.ton('richtig');
        this.antwortStufe(e.a);
      }
    }

    // Die Antworten samt Frage darunter. Sind sie noch über dem Bild, kleben sie oben.
    maleAufgabe(c) {
      const a = this.aufgabe;
      if (!a || !this.frageZeigen()) return;
      const { B } = this.api.groesse(), f = this.feld(), y = Math.max(this.bildY(a.y), this.obenFest), w = Math.min(B - 20, 440);
      if (y > this.bildY(a.y)) kasten(c, '#041a20d0', f.x0 - 4, y - 12, f.b + 8, 112, 14);
      kasten(c, a.offen ? '#eefafa' : '#ff7a62', B / 2 - w / 2, y + 52, w, 42, 12);
      schrift(c, a.offen ? a.frage : `Nochmal: ${a.frage}`, B / 2, y + 73, w - 20, 24, TINTE);
      for (const p of this.platten) if (p.art === 'antwort') platte(c, f.x0 + p.x * f.b, y, p.w * f.b, p.text);
    }

    male(c, dt) {
      super.male(c, dt);
      const { B } = this.api.groesse(), f = this.feld(), b = this.blatt;
      if (!b) return;
      if (this.eis) {
        const x = f.x0 + this.eis.x * f.b, y = this.bildY(this.eis.y) - 62;
        if (y > 0) {
          kasten(c, '#bfeff5', x - 30, y, 60, 60, 12);
          kasten(c, '#ffffff90', x - 24, y + 6, 14, 30, 6);
          schrift(c, String(b.ziffer), x, y + 30, 40, 42, ROT);
        }
      }
      if (this.flug) return this.maleFlug(c);
      if (this.karte) return this.maleKarte(c);
      let unten = 8;
      const x0 = Math.max(188, B - 258);
      c.save(); c.translate(x0, 8); c.scale(Math.min(1, (B - x0 - 8) / 250), Math.min(1, (B - x0 - 8) / 250));
      if (this.nr < 4) unten += maleBlatt(c, 0, 0, b, this.nr, this.geholt);
      else {
        kasten(c, '#eefafaf2', 0, 0, 250, 66, 12);
        schrift(c, `✓ ${b.n} : ${b.d} = ${b.q}`, 125, 20, 236, 18, GRUEN);
        schrift(c, `${b.n2} : ${b.d} = ?`, 125, 47, 236, 24, TINTE);
        unten += 66;
      }
      c.restore();
      if (this.eis) {
        const w = Math.min(B - 20, 440);
        kasten(c, '#ffe08a', B / 2 - w / 2, unten + 10, w, 40, 12);
        schrift(c, `Hol die ${b.ziffer} aus dem Eis!`, B / 2, unten + 30, w - 20, 22, TINTE);
      }
    }

    maleFlug(c) {
      const { B } = this.api.groesse(), f = this.feld(), b = this.blatt, w = Math.min(B - 30, 340);
      const px = f.x0 + this.x * f.b, py = this.bildY(this.y);
      for (let i = 0; i < 12; i++) oval(c, i % 2 ? '#ffe08a' : '#ff7a62', px + Math.sin(this.t * 20 + i) * (2 + i), py + 10 + i * 11, Math.max(2, 9 - i * 0.6));
      for (const s of this.flug.sterne) {
        const x = f.x0 + s.x * f.b, y = this.bildY(s.y);
        form(c, '#ffe08a', () => { for (let i = 0; i < 10; i++) { const a = i * 0.628 - 1.571, q = i % 2 ? 7 : 15; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); } });
      }
      kasten(c, '#ffe08a', B / 2 - w / 2, 46, w, 56, 14);
      schrift(c, `✓ ${b.n2} : ${b.d} = ${b.q2}`, B / 2, 74, w - 20, 26, TINTE);
      schrift(c, 'Raketenflug! Sammle die Sterne', B / 2, 122, w, 18, '#eefafa');
    }

    maleKarte(c) {
      const { B, H } = this.api.groesse(), w = Math.min(B - 30, 340), x = B / 2, links = x - w / 2;
      const { art, t, frage } = this.karte, b = this.blatt;
      const y = H * 0.5 - 170;
      c.fillStyle = art === 'aufgabe' ? TINTE : '#041a20d8'; c.fillRect(0, 0, B, H);
      if (art === 'aufgabe') {
        // Aufgabe und erste Frage auf einer Karte: die letzte Ziffer bleibt blass
        kasten(c, '#eefafa', links, y, w, 270, 18);
        const ziffern = String(b.n), teile = [[ziffern.slice(0, -1), TINTE], [ziffern.slice(-1), BLASS], [` : ${b.d}`, TINTE]];
        c.font = '800 58px Rubik, sans-serif'; c.textBaseline = 'middle'; c.textAlign = 'left';
        const breite = teile.map(([s]) => c.measureText(s).width);
        let l = x - breite.reduce((s, n) => s + n, 0) / 2;
        kasten(c, ROT, l, y + 108, breite[0], 6, 3);
        teile.forEach(([s, farbe], i) => { c.fillStyle = farbe; c.fillText(s, l, y + 72); l += breite[i]; });
        schrift(c, frage, x, y + 160, w - 24, 27, TINTE);
        schrift(c, `Die ${b.ziffer} kommt später.`, x, y + 200, w - 24, 17, TINTE);
        if (t > 1) schrift(c, 'Tippen: los', x, y + 244, w - 24, 17, TINTE);
        return;
      }
      kasten(c, '#ffe08a', links, y - 10, w, 330, 18);
      schrift(c, 'Geschafft!', x, y + 20, w - 24, 28, TINTE);
      maleBlatt(c, x - 125, y + 46, b, 4, true);
      schrift(c, `${b.n} : ${b.d} = ${b.q}  ✓`, x, y + 228, w - 24, 30, GRUEN);
      schrift(c, 'Jetzt du allein.', x, y + 264, w - 24, 19, TINTE);
      if (t > 1) schrift(c, 'Tippen: weiter', x, y + 296, w - 24, 15, TINTE);
    }
  }

  root.Spiele.teilen = Teilen;
  root.Spiele.bilder.teilen = (c, B, H) => {
    root.Spiele.bilder.turbo(c, B, H);
    const w = Math.min(B - 40, 220);
    kasten(c, '#eefafa', B / 2 - w / 2, H * 0.72, w, 46, 12);
    schrift(c, '528 : 12 = ?', B / 2, H * 0.72 + 23, w - 20, 26, '#041a20');
  };
})(globalThis);
