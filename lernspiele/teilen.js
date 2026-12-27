// Eisturm Teilen: Variante des Turms. Geteilt durch zweistellige Zahlen wie beim schriftlichen Teilen.
// Die Aufgabe steht im Turm, die letzte Ziffer ist eingefroren und wird durch Draufspringen befreit.
// Die Antwortplatten liegen im Kletterweg, nach jeder Aufgabe geht es im Raketenflug nach oben. Das Rechenblatt oben rechts füllt sich Schritt für Schritt.
(function (root) {
  'use strict';
  const { klemme, form, oval, kasten, schrift, funken, platte } = root.Spiele.kit;
  const Turbo = root.Spiele.turbo;

  const ABSTAND = 95;  // wie im Turm: Höhe zwischen zwei Kletterplatten
  const HOCH = 150;    // Antwortplatten über dem Sims
  const SIMS = 880;    // Absprung vom Sims: reicht sicher auf die Antworten
  const KLETTERN = [2, 3, 3, 5, 2, 4]; // Platten vor jedem Schritt (am Anfang kurz, damit Aufgabe und Antworten ins Bild passen)
  const STAMPFEN = 3;  // so oft muss man auf den Eisblock springen
  const FALLZEIT = 0.9;
  const FLUG = 5;      // Sekunden Raketenflug
  const TINTE = '#041a20', GRUEN = '#17703f', ROT = '#d9553f', BLASS = '#04191f40';

  const eisblock = (c, x, y, w, h) => {
    kasten(c, '#7fd3e0', x - w / 2, y - h / 2, w, h, w / 5);
    kasten(c, '#bfeff5', x - w / 2 + 3, y - h / 2 + 3, w - 6, h - 6, w / 6);
  };

  // Das Rechenblatt, 250 Einheiten breit. stand: welcher Schritt gefragt ist (4 = Ergebnis-Tor, 5 = fertig).
  // Das Ergebnis oben bleibt leer, bis man die Ziffern am Tor selbst geholt hat (ergebnis).
  function maleBlatt(c, x, y, b, stand, geholt, faellt, ergebnis = '') {
    const zeilen = [1, 1, 2, 3, 5, 5][stand];
    const hoehe = 18 + zeilen * 28;
    kasten(c, '#eefafaf2', x, y, 250, hoehe, 12);
    const ziffern = String(b.n), L = ziffern.length, spalte = (i) => x + 34 + i * 19, reihe = (i) => y + 23 + i * 28;
    const z = (t, ende, r, farbe = TINTE) => [...String(t)].forEach((q, i, a) => schrift(c, q, spalte(ende - a.length + 1 + i), reihe(r), 30, 27, farbe));
    const strich = (von, bis, r) => kasten(c, TINTE, spalte(von) - 10, reihe(r) + 13, spalte(bis) - spalte(von) + 20, 3, 1);
    const runter = stand >= 4 || geholt;
    if (!runter) eisblock(c, spalte(L - 1), reihe(0), 19, 27);
    [...ziffern].forEach((q, i) => schrift(c, q, spalte(i), reihe(0), 30, 27, i === L - 1 && !runter ? '#3c7480' : TINTE));
    if (!runter) kasten(c, ROT, spalte(0) - 9, reihe(0) + 14, spalte(L - 2) - spalte(0) + 18, 3, 1);
    schrift(c, `: ${b.d} =`, spalte(L - 1) + 46, reihe(0), 70, 21, TINTE);
    const e1 = spalte(L - 1) + 96;
    const oben = stand >= 5 ? String(b.q) : ergebnis;
    for (let i = 0; i < 2; i++) schrift(c, oben[i] ?? '_', e1 + i * 19, reihe(0), 30, 27, oben[i] ? GRUEN : BLASS);
    if (stand >= 2) {
      const laenge = String(b.prod).length;
      schrift(c, '−', spalte(L - 1 - laenge) - 19, reihe(1), 24, 24, TINTE);
      z(b.prod, L - 2, 1);
      strich(L - 1 - laenge, L - 2, 1);
      schrift(c, `${b.zehner} · ${b.d}`, spalte(L - 1) + 96, reihe(1), 70, 15, '#4d6a72');
    }
    if (stand >= 3 && geholt || stand >= 4) {
      z(b.rest, L - 2, 2);
      if (!faellt) z(b.ziffer, L - 1, 2, stand === 3 ? ROT : TINTE);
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
      this.fall = null; this.tor = null; this.angefasst = true; // kein „Renn los!“-Schild, die Aufgabe steht sofort da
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
      this.blatt = a.blatt; this.nr = a.schritt; this.geholt = false; this.eis = null; this.fall = null; this.tor = null;
      this.obenFest = a.schritt ? 215 : 285;
      this.platten_(KLETTERN[a.schritt]);
      if (a.schritt === 3) {
        // Erst die Ziffer aus der Aufgabe befreien, dann kommen die Antworten
        const p = { art: 'tafel', y: this.oben + ABSTAND, x: 0.5, w: 1, nr: 1 };
        this.platten.push(p);
        this.oben = p.y;
        const m = this.masse(), f = this.feld();
        this.eis = { x: (m.links + m.letzte - f.x0) / f.b, y: p.y, platte: p, risse: 0, a };
        p.risse = 0;
        this.aufgabe = null;
      } else if (a.schritt === 4) this.torStufe(a);
      else this.antwortStufe(a);
      // Vor der ähnlichen Aufgabe steht das fertige Blatt da
      if (a.schritt === 5) {
        this.karte = { t: 0 };
        this.griff = null; this.halten = false;
      }
    }

    // Das Ergebnis-Tor: drei Ziffernplatten über dem Sims, in der richtigen Reihenfolge anspringen
    torStufe(a) {
      this.antwortStufe({ frage: '', optionen: a.ziffern.map((z) => ({ text: String(z) })) });
      this.tor = { y: this.oben, soll: String(this.blatt.q), eingabe: '', fehler: null, offen: false, t: 0 };
    }

    ziffer_(p) {
      const t = this.tor;
      if (p.text === t.soll[t.eingabe.length]) {
        t.eingabe += p.text;
        this.meldung(`${p.text} passt!`);
        this.api.ton('sprung');
      } else {
        t.fehler ??= (t.eingabe + p.text).padEnd(2, '…');
        this.meldung(`Nicht die ${p.text}!`, '#ff9b8f');
        this.api.ton('falsch');
      }
      funken(this.funken, this.feld().x0 + p.x * this.feld().b, this.bildY(p.y), ['#ffffff', '#ffe08a'], 12);
      if (t.eingabe === t.soll) return this.torAuf();
      // Zurück auf den Sims: jede Ziffer ist ein eigener Sprung (auch zweimal dieselbe)
      this.auf = null; this.waehlt = false; this.y = p.y - 1; this.vy = -60;
    }

    torAuf() {
      const t = this.tor, sims = this.aufgabe.boden;
      t.offen = true;
      this.api.antwort(!t.fehler, this.aufgabe.zeit, '', t.fehler);
      for (const q of this.platten) if (q.art === 'antwort') this.truemmer.push({ ...q, v: 0, t: 1.2 });
      this.platten = this.platten.filter((q) => q.art !== 'antwort');
      this.platten.push({ art: 'start', y: t.y, x: 0.5, w: 1, nr: 1 });
      this.aufgabe = null; this.auf = null; this.waehlt = false; this.letzte = t.y;
      // Durchs offene Tor nach oben
      this.y = sims.y; this.vy = 1300;
      this.meldung('Tor offen!');
    }

    maleTor(c) {
      const t = this.tor, { B } = this.api.groesse(), b = this.blatt, oben = this.bildY(t.y + 175), x = B / 2;
      kasten(c, '#7fd3e0', x - 120, oben, 240, 120, 22);
      schrift(c, `${b.n} : ${b.d} =`, x, oben + 17, 210, 19, TINTE);
      if (t.offen) {
        kasten(c, '#ffe9a8', x - 100, oben + 32, 200, 88, 14);
        kasten(c, '#bfeff5', x - 140, oben + 32, 40, 88, 8); kasten(c, '#bfeff5', x + 100, oben + 32, 40, 88, 8);
        schrift(c, String(b.q), x, oben + 74, 180, 54, GRUEN);
        return;
      }
      kasten(c, TINTE, x - 100, oben + 32, 200, 88, 14);
      for (let i = 0; i < 2; i++) {
        const fx = x - 40 + i * 80;
        kasten(c, '#bfeff5', fx - 28, oben + 40, 56, 72, 10);
        if (t.eingabe[i]) schrift(c, t.eingabe[i], fx, oben + 77, 46, 48, GRUEN);
        else { c.setLineDash([5, 5]); c.lineWidth = 3; c.strokeStyle = '#04191f80'; c.strokeRect(fx - 19, oben + 50, 38, 52); c.setLineDash([]); }
      }
    }

    // Wo die Ziffern auf der großen Aufgabentafel stehen
    masse() {
      const { B } = this.api.groesse(), w = Math.min(B - 20, 340), L = String(this.blatt.n).length;
      const erste = L > 3 ? 40 : 58, abstand = L > 3 ? 52 : 60, letzte = erste + (L - 1) * abstand;
      return { w, links: B / 2 - w / 2, erste, abstand, letzte, L };
    }

    // Die ganze Aufgabe; die letzte Ziffer steckt im Eisblock, bis sie befreit ist.
    maleTafel(c, oben, { frei = false, risse = 0, strich = false } = {}) {
      const m = this.masse(), b = this.blatt, y = oben + 44, x = (i) => m.links + m.erste + i * m.abstand, xl = x(m.L - 1);
      kasten(c, '#041a2050', m.links + 2, oben + 6, m.w, 88, 16);
      kasten(c, '#eefafa', m.links, oben, m.w, 88, 16);
      [...String(b.n)].slice(0, -1).forEach((q, i) => schrift(c, q, x(i), y, 50, 56, TINTE));
      if (frei) {
        c.setLineDash([6, 6]); c.lineWidth = 3; c.strokeStyle = '#04191f50'; c.strokeRect(xl - 24, y - 32, 48, 64); c.setLineDash([]);
      } else {
        eisblock(c, xl, y, 54, 76);
        schrift(c, String(b.ziffer), xl, y, 46, 56, '#3c7480');
        kasten(c, '#ffffff60', xl - 23, y - 33, 46, 66, 10);
        kasten(c, '#ffffffd0', xl - 19, y - 29, 7, 24, 3);
        c.lineWidth = 3; c.lineCap = 'round'; c.strokeStyle = '#ffffff';
        for (const linie of [[[4, -38], [-6, -14], [8, 4], [-2, 30]], [[-27, 8], [-6, -2], [8, 4], [27, -8]]].slice(0, risse)) {
          c.beginPath(); linie.forEach(([dx, dy], i) => c[i ? 'lineTo' : 'moveTo'](xl + dx, y + dy)); c.stroke();
        }
      }
      schrift(c, ':', xl + 42, y, 20, 46, TINTE);
      schrift(c, String(b.d), xl + 98, y, 70, 48, TINTE);
      if (strich) kasten(c, ROT, x(0) - 22, oben + 76, x(m.L - 2) - x(0) + 44, 6, 3);
    }

    maleWelt(c) {
      if (this.tor) this.maleTor(c);
      for (const p of this.platten) {
        if (p.art !== 'tafel') continue;
        const y = this.bildY(p.y);
        if (y > -100 && y < this.api.groesse().H + 20) this.maleTafel(c, y, { frei: p.frei, risse: p.risse });
      }
    }

    // Stampfen: jede Landung auf dem Eisblock bringt einen Riss, beim dritten ist die Ziffer frei.
    landen(p) {
      super.landen(p);
      const e = this.eis;
      if (!e || p !== e.platte || Math.abs(e.x - this.x) * this.feld().b > 44) return;
      const x = this.feld().x0 + e.x * this.feld().b, y = this.bildY(e.y);
      e.risse = ++p.risse;
      funken(this.funken, x, y + 30, ['#ffffff', '#bfeff5'], e.risse < STAMPFEN ? 10 : 36);
      this.api.ton('sprung');
      if (e.risse < STAMPFEN) return this.meldung('Knack!', '#ffffff');
      // Befreit: die Ziffer fliegt an ihren Platz im Rechenblatt, dann kommen die Antworten
      this.eis = null; this.geholt = true; p.frei = true;
      this.fall = { t: 0, x, y: y + 44 };
      this.texte = [];
      this.meldung(`Die ${this.blatt.ziffer} ist frei!`);
      this.api.ton('richtig');
      this.antwortStufe(e.a);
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
      if (this.tor) return this.ziffer_(p);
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
      if (this.nr === 5) this.abheben(); else this.api.fertig();
    }

    abheben() {
      let x = this.x;
      const sterne = Array.from({ length: 16 }, (_, i) => {
        x = klemme(x + (Math.random() - 0.5) * 0.5, 0.1, 0.9);
        return { x, y: this.y + 250 + i * 120 };
      });
      this.flug = { t: FLUG, sterne };
      this.platten = this.platten.filter((p) => p.art !== 'tafel');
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
      // Kurz vor der Landung rückt das Bild in die Startansicht der nächsten Aufgabe
      if (f.t > 1.2) this.kamera = Math.max(this.kamera, this.y - H * 0.35);
      else this.kamera += (this.y + 3 * ABSTAND + HOCH - (H - 300) - this.kamera) * Math.min(1, dt * 5);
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
      if (this.fall && (this.fall.t += dt) >= FALLZEIT) this.fall = null;
      if (this.tor?.offen && (this.tor.t += dt) > 1.6) { this.tor = null; return this.api.fertig(); }
      // Auf der Aufgabentafel wartet der Turm, solange man stampft
      if (this.eis && this.auf === this.eis.platte) this.los = false;
      super.schritt(dt, tasten);
    }

    // Die Antworten samt Frage darunter. Sind sie noch über dem Bild, kleben sie oben.
    maleAufgabe(c) {
      const a = this.aufgabe;
      if (!a || !this.frageZeigen()) return;
      if (this.tor) a.frage = `Hol die ${this.tor.eingabe ? 'zweite' : 'erste'} Ziffer!`;
      const { B } = this.api.groesse(), f = this.feld(), y = Math.max(this.bildY(a.y), this.obenFest), w = Math.min(B - 20, 440);
      // Am Anfang steht die Frage direkt unter der Aufgabe, sonst unter den Antworten
      const erste = this.nr === 0, oben = erste ? y - 70 : y + 52;
      if (y > this.bildY(a.y)) kasten(c, '#041a20d0', f.x0 - 4, erste ? oben - 8 : y - 12, f.b + 8, erste ? 126 : 112, 14);
      kasten(c, a.offen ? '#ffe08a' : '#ff7a62', B / 2 - w / 2, oben, w, erste ? 56 : 42, 12);
      schrift(c, a.offen ? a.frage : `Nochmal: ${a.frage}`, B / 2, oben + 21, w - 20, 24, TINTE);
      if (erste) schrift(c, `Die ${this.blatt.ziffer} ist noch eingefroren`, B / 2, oben + 43, w - 20, 14, TINTE);
      for (const p of this.platten) if (p.art === 'antwort') platte(c, f.x0 + p.x * f.b, y, p.w * f.b, p.text);
    }

    male(c, dt) {
      super.male(c, dt);
      const { B } = this.api.groesse(), f = this.feld(), b = this.blatt;
      if (!b) return;
      if (this.flug) return this.maleFlug(c);
      if (this.karte) return this.maleKarte(c);
      // Erster Schritt: die große Aufgabe hängt oben im Turm, noch ohne Rechenblatt
      if (this.nr === 0) return this.maleTafel(c, 46, { strich: true });
      let unten = 8;
      const x0 = Math.max(188, B - 258), mass = Math.min(1, (B - x0 - 8) / 250);
      c.save(); c.translate(x0, 8); c.scale(mass, mass);
      if (this.nr < 5) unten += maleBlatt(c, 0, 0, b, this.nr, this.geholt, !!this.fall, this.tor?.eingabe);
      else {
        kasten(c, '#eefafaf2', 0, 0, 250, 66, 12);
        schrift(c, `✓ ${b.n} : ${b.d} = ${b.q}`, 125, 20, 236, 18, GRUEN);
        schrift(c, `${b.n2} : ${b.d} = ?`, 125, 47, 236, 24, TINTE);
        unten += 66;
      }
      c.restore();
      if (this.eis) {
        const w = Math.min(B - 20, 440), noch = STAMPFEN - this.eis.risse;
        kasten(c, '#ffe08a', B / 2 - w / 2, unten + 10, w, 56, 12);
        schrift(c, `Befrei die ${b.ziffer}!`, B / 2, unten + 30, w - 20, 24, TINTE);
        schrift(c, `Noch ${noch}-mal auf den Eisblock springen`, B / 2, unten + 53, w - 20, 14, TINTE);
      }
      if (this.fall) {
        // Die befreite Ziffer fällt in Bogen an ihren Platz unter der Aufgabe
        const q = this.fall.t / FALLZEIT, L = String(b.n).length;
        const zx = x0 + mass * (34 + (L - 1) * 19), zy = 8 + mass * (23 + 2 * 28);
        schrift(c, String(b.ziffer), this.fall.x + (zx - this.fall.x) * q, this.fall.y + (zy - this.fall.y) * q - Math.sin(q * 3.14) * 60, 60, 56 - 29 * q, ROT);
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
      const { t } = this.karte, b = this.blatt;
      const y = H * 0.5 - 170;
      c.fillStyle = '#041a20d8'; c.fillRect(0, 0, B, H);
      kasten(c, '#ffe08a', links, y - 10, w, 330, 18);
      schrift(c, 'Geschafft!', x, y + 20, w - 24, 28, TINTE);
      maleBlatt(c, x - 125, y + 46, b, 5, true);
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
