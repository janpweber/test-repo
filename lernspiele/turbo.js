// Eisturm Turbo: angelehnt an Icy Tower. Anlauf gibt Sprungkraft, Wände werfen zurück, das Wasser steigt.
// Im Wechsel: ein Stück klettern, dann eine Aufgabe (Boden mit drei Antwortplatten direkt unter der Frage).
(function (root) {
  'use strict';
  const { klemme, form, oval, kasten, schrift, funken, funkenZug, schild, SCHILD, eishoehle, turm, platte, pinguin, ruhigeAnsicht } = root.Spiele.kit;

  const FALL = 2100;
  const TEMPO_LAUF = 440;   // Höchstgeschwindigkeit
  const ABSTAND = 95;       // Höhe zwischen zwei Kletterplatten
  const STUFEN = 5;         // Kletterplatten vor jeder Aufgabe
  const ANTWORT_HOCH = 140; // Antwortplatten über dem Aufgabenboden
  const WASSER = { ruhig: 24, normal: 36, flott: 52 }; // Anfangstempo, wird alle 30 s schneller

  class Turbo {
    static anleitung(touch) {
      return touch ? 'Links oder rechts halten zum Rennen. Bei der Aufgabe die Platte antippen.' : 'Pfeiltasten zum Rennen. Bei der Aufgabe mit Leertaste springen oder Platte anklicken.';
    }
    constructor(api) {
      this.api = api;
      this.x = 0.5; this.y = 0; this.vx = 0; this.vy = 0; this.blick = 1; this.auf = null;
      this.platten = [{ art: 'start', y: 0, x: 0.5, w: 1, nr: 0 }];
      this.truemmer = []; this.funken = []; this.texte = [];
      this.t = 0; this.kamera = -110; this.wasser = -200;
      this.stufe = 0; this.ringe = 1; this.feder = 0; this.serie = 0;
      this.oben = 0; this.aufgabe = null; this.finger = 0; this.ziel = null; this.phase = 'klettern';
    }
    optionen() { return 3; }
    feld() { const { B } = this.api.groesse(), b = Math.min(B - 28, 540); return { b, x0: (B - b) / 2 }; }
    bildY(y) { return this.api.groesse().H - (y - this.kamera); }

    // Nächstes Stück Turm: Kletterplatten, Aufgabenboden, Antwortplatten.
    neu(a) {
      for (let i = 1; i <= STUFEN; i++) {
        const w = 0.3 + Math.random() * 0.16, wurf = Math.random();
        this.platten.push({
          art: 'normal', y: this.oben + i * ABSTAND, w, x: w / 2 + Math.random() * (1 - w), nr: 1,
          ding: wurf < 0.14 ? 'ring' : wurf < 0.24 ? 'feder' : wurf < 0.6 ? 'stern' : null,
        });
      }
      const boden = { art: 'boden', y: this.oben + (STUFEN + 1) * ABSTAND, x: 0.5, w: 1, nr: 1 };
      const antworten = a.optionen.map((o, i) => ({ ...o, art: 'antwort', y: boden.y + ANTWORT_HOCH, x: (i + 0.5) / 3, w: 0.29, nr: 1 }));
      this.platten.push(boden, ...antworten);
      this.aufgabe = { boden, y: boden.y + ANTWORT_HOCH, zeit: 0, offen: true, tafel: this.api.tafel(), loesung: a.erklaerung };
      this.oben = boden.y + ANTWORT_HOCH;
    }

    meldung(text, farbe = '#ffe08a') {
      const f = this.feld();
      this.texte.push({ text, farbe, t: 1.3, x: f.x0 + this.x * f.b, y: this.bildY(this.y) - 80 });
    }

    zeiger(art, x, y) {
      const f = this.feld(), zx = klemme((x - f.x0) / f.b, 0.03, 0.97);
      if (art === 'runter') {
        // Auf dem Aufgabenboden: eine Platte antippen heißt hinlaufen und springen.
        if (this.auf?.art === 'boden' && y < this.bildY(this.y) - 50) {
          this.ziel = (Math.min(2, Math.floor(zx * 3)) + 0.5) / 3;
          this.finger = 0;
          return;
        }
        this.ziel = null;
        this.finger = x < this.api.groesse().B / 2 ? -1 : 1;
      } else if (art === 'zieh') { if (this.finger) this.finger = x < this.api.groesse().B / 2 ? -1 : 1; } else this.finger = 0;
    }
    taste(code, runter) {
      if (runter && ['Space', 'ArrowUp', 'KeyW'].includes(code) && this.auf?.art === 'boden') { this.ziel = null; this.absprung(true); }
    }

    absprung(zurAntwort) {
      const kraft = zurAntwort ? 880 : 730 + Math.abs(this.vx) * 0.95;
      this.vy = kraft * (this.feder > 0 && !zurAntwort ? 1.18 : 1);
      this.waehlt = zurAntwort; // nur ein Sprung vom Aufgabenboden kann auf einer Antwort landen
      this.auf = null;
      this.api.ton('sprung');
    }

    landen(p) {
      this.y = p.y; this.vy = 0;
      if (p.art === 'antwort') return this.antworten(p);
      this.auf = p; this.waehlt = false;
      const hoch = p.y - (this.letzte ?? 0);
      this.letzte = p.y;
      this.stufe = Math.max(this.stufe, Math.round(p.y / ABSTAND));
      if (hoch > ABSTAND * 1.6) {
        this.serie++;
        this.api.punkte(10 * this.serie);
        if (this.serie > 1) this.meldung(`Combo ×${this.serie}!`);
      } else this.serie = 0;
      if (p.art === 'normal') this.absprung(false);
    }

    antworten(p) {
      const auf = this.aufgabe, f = this.feld();
      const bruch = (q) => this.truemmer.push({ ...q, v: 0, t: 1.2 });
      if (p.ok) {
        if (auf.offen) {
          this.api.antwort(true, auf.zeit);
          this.richtigeInFolge = (this.richtigeInFolge || 0) + 1;
          if (this.richtigeInFolge % 3 === 0 && this.ringe < 3) { this.ringe++; this.meldung('Rettungsring!'); }
        } else this.api.punkte(30);
        if (!auf.offen) this.meldung(auf.loesung, '#eefafa');
        this.platten.filter((q) => q.art === 'antwort' && q !== p).forEach(bruch);
        this.platten = this.platten.filter((q) => q.art !== 'antwort');
        this.platten.push({ art: 'start', y: p.y, x: 0.5, w: 1, nr: 1 });
        funken(this.funken, f.x0 + p.x * f.b, this.bildY(p.y), ['#ffffff', '#ffe08a', '#c9f3f5'], 40);
        this.aufgabe = null; this.letzte = p.y; this.waehlt = false;
        this.vy = 1380; // Katapult als Belohnung
        this.meldung('Katapult!');
        this.api.ton('sprung');
        this.api.fertig();
      } else {
        bruch(p);
        this.platten = this.platten.filter((q) => q !== p);
        this.waehlt = false; this.richtigeInFolge = 0; this.vy = -100;
        // Lösung noch nicht zeigen: die Frage bleibt stehen, bis man selbst richtig gesprungen ist
        if (auf.offen) { auf.offen = false; this.api.antwort(false, auf.zeit); }
      }
    }

    schritt(dt, tasten) {
      if (this.phase === 'aus') {
        this.t += dt;
        if ((this.rest -= dt) <= 0) { this.phase = 'vorbei'; this.api.verloren(); }
        return;
      }
      if (this.phase === 'vorbei') return;
      const f = this.feld(), { H } = this.api.groesse();
      this.t += dt; this.feder -= dt;
      let r = (tasten.has('ArrowRight') || tasten.has('KeyD') ? 1 : 0) - (tasten.has('ArrowLeft') || tasten.has('KeyA') ? 1 : 0) || this.finger;
      if (r) this.ziel = null;

      if (this.ziel !== null) {
        const d = (this.ziel - this.x) * f.b;
        this.vx = klemme(d * 10, -TEMPO_LAUF, TEMPO_LAUF);
        if (Math.abs(d) < 8 && this.auf) { this.vx = 0; this.x = this.ziel; this.ziel = null; this.absprung(true); }
      } else if (r) {
        // Anlauf: Tempo baut sich auf, Richtungswechsel bremst kräftiger
        this.vx = klemme(this.vx + r * (r * this.vx < 0 ? 2400 : this.auf ? 1100 : 900) * dt, -TEMPO_LAUF, TEMPO_LAUF);
      } else {
        const brems = (this.auf ? 1800 : 250) * dt;
        this.vx = Math.abs(this.vx) <= brems ? 0 : this.vx - Math.sign(this.vx) * brems;
      }
      if (this.waehlt) this.vx *= Math.pow(0.02, dt); // beim Antwortsprung möglichst senkrecht
      this.x += this.vx * dt / f.b;
      const rand = 18 / f.b;
      if (this.x < rand || this.x > 1 - rand) {
        // Wandsprung: in der Luft behält man das Tempo und bekommt etwas Höhe dazu
        this.x = klemme(this.x, rand, 1 - rand);
        if (!this.auf && Math.abs(this.vx) > 200) { this.vy = Math.max(this.vy, 0) + 160; this.meldung('Wandsprung!', '#eefafa'); }
        this.vx = -this.vx * (this.auf ? 0.3 : 0.95);
      }
      if (Math.abs(this.vx) > 20) this.blick = Math.sign(this.vx);

      if (this.auf && (this.x - this.auf.x) * f.b > this.auf.w * f.b / 2 + 10) this.auf = null;
      if (this.auf && (this.auf.x - this.x) * f.b > this.auf.w * f.b / 2 + 10) this.auf = null;
      if (!this.auf) {
        const vor = this.y;
        this.vy -= FALL * dt; this.y += this.vy * dt;
        if (this.vy <= 0) {
          // höchste Platte, die in diesem Schritt von oben getroffen wurde
          const p = this.platten
            .filter((q) => (q.art !== 'antwort' || this.waehlt) && vor >= q.y && this.y <= q.y && Math.abs(q.x - this.x) * f.b <= q.w * f.b / 2 + 10)
            .sort((a, b) => b.y - a.y)[0];
          if (p) this.landen(p);
          if (this.phase !== 'klettern') return;
        }
      }
      // Einsammeln
      for (const p of this.platten) {
        if (!p.ding || Math.abs(p.x - this.x) * f.b > 26 || Math.abs(p.y + 30 - (this.y + 28)) > 34) continue;
        if (p.ding === 'ring') { if (this.ringe < 3) this.ringe++; this.meldung('Rettungsring!'); }
        else if (p.ding === 'feder') { this.feder = 7; this.meldung('Federschuhe!'); }
        else this.api.punkte(25);
        funken(this.funken, f.x0 + p.x * f.b, this.bildY(p.y + 30), ['#ffe08a', '#ffffff'], 8);
        p.ding = null;
      }

      const a = this.aufgabe;
      const beiAufgabe = a && this.y > a.boden.y - 60;
      if (beiAufgabe && a.offen) a.zeit += dt;
      // Wasser: steigt stetig und immer schneller, bei der Aufgabe etwas gemächlicher
      const tempo = WASSER[this.api.tempo()] + Math.min(5, Math.floor(this.t / 30)) * 7;
      this.wasser += tempo * (beiAufgabe ? 0.7 : 1) * (this.t < 4 ? 0 : 1) * dt;
      this.wasser = Math.max(this.wasser, this.y - H * 0.8);
      if (this.y < this.wasser - 16) this.abtauchen();

      const soll = Math.max(this.y - H * 0.3, this.wasser - 46);
      this.kamera += (soll - this.kamera) * Math.min(1, dt * 7);
      for (const p of this.truemmer) { p.v += 1500 * dt; p.y -= p.v * dt; p.t -= dt; }
      this.truemmer = this.truemmer.filter((p) => p.t > 0);
      for (const m of this.texte) { m.t -= dt; m.y -= 30 * dt; }
      this.texte = this.texte.filter((m) => m.t > 0);
      // Was tief unter Wasser liegt, wird nicht mehr gebraucht
      this.platten = this.platten.filter((p) => p.y > this.wasser - 80 || p.art === 'antwort' || p.art === 'boden');
    }

    abtauchen() {
      this.auf = null; this.waehlt = false; this.ziel = null;
      if (this.ringe > 0) {
        this.ringe--;
        this.y = this.wasser; this.vy = 1450; this.wasser -= 170; this.letzte = this.y;
        this.meldung('Gerettet!'); this.api.ton('richtig');
      } else {
        this.phase = 'aus'; this.rest = 1.2; this.finger = 0; this.api.ton('falsch');
        funken(this.funken, this.api.groesse().B / 2, this.bildY(this.wasser), ['#a8ecf0', '#ffffff'], 50);
      }
    }

    male(c, dt) {
      const { B, H } = this.api.groesse(), f = this.feld();
      const px = (x) => f.x0 + x * f.b;
      eishoehle(c, B, H, this.kamera);
      turm(c, f.x0, f.b, H, this.kamera);
      for (const p of this.platten) {
        const y = this.bildY(p.y);
        if (y < -60 || y > H + 20) continue;
        platte(c, px(p.x), y, p.w * f.b, p.text, p.an);
        if (p.ding) this.ding(c, px(p.x), y - 26, p.ding);
      }
      for (const p of this.truemmer) { c.globalAlpha = Math.min(1, p.t); platte(c, px(p.x), this.bildY(p.y), p.w * f.b, p.text); }
      c.globalAlpha = 1;
      if (this.phase === 'klettern') pinguin(c, px(this.x), this.bildY(this.y), this.blick, this.t, !this.auf ? 'luft' : Math.abs(this.vx) > 30 ? 'lauf' : '');
      funkenZug(c, this.funken, dt);
      // Wasser
      const wy = this.bildY(this.wasser), t = ruhigeAnsicht() ? 0 : this.t;
      for (const [farbe, hub, v] of [['#1f8fd0b0', 0, 2.4], ['#0b5f9ac0', 14, -3.1]]) {
        form(c, farbe, () => {
          c.moveTo(0, H);
          for (let x = 0; x <= B + 20; x += 20) c.lineTo(x, wy + hub + Math.sin(x / 34 + t * v) * 6);
          c.lineTo(B, H);
        });
      }
      // Frage direkt über den Antwortplatten
      const a = this.aufgabe;
      if (a) {
        const y = this.bildY(a.y) - 24 - SCHILD / 2;
        if (y > -SCHILD / 2) schild(c, B / 2, y, B - 20, a.offen ? { ...a.tafel, hinweis: 'Platte antippen' } : { frage: a.tafel.frage, hinweis: 'Falsch. Rechne nochmal!', falsch: true }, null);
      }
      if (this.t < 5) schild(c, B / 2, H * 0.3, B - 20, { frage: 'Renn los!', hinweis: Turbo.anleitung(this.api.touch) }, null);
      // Anzeige oben links
      kasten(c, '#041a20cc', 8, 8, 176, 30, 10);
      for (let i = 0; i < 3; i++) this.ding(c, 26 + i * 24, 23, 'ring', i >= this.ringe);
      schrift(c, `Etage ${this.stufe}`, 135, 23, 84, 15, '#eefafa');
      for (const m of this.texte) { c.globalAlpha = Math.min(1, m.t * 2); schrift(c, m.text, klemme(m.x, 90, B - 90), m.y, 220, 22, m.farbe); }
      c.globalAlpha = 1;
    }

    ding(c, x, y, art, leer) {
      if (art === 'ring') {
        c.lineWidth = 6;
        c.strokeStyle = leer ? '#ffffff30' : '#ff7a62'; c.beginPath(); c.arc(x, y, 8, 0, 7); c.stroke();
        if (!leer) { c.strokeStyle = '#eefafa'; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(x, y, 8, i * 1.571 - 0.25, i * 1.571 + 0.25); c.stroke(); } }
      } else if (art === 'stern') {
        form(c, '#ffe08a', () => { for (let i = 0; i < 10; i++) { const w = i * 0.628 - 1.571, q = i % 2 ? 5 : 11; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(w) * q, y + Math.sin(w) * q); } });
      } else {
        kasten(c, '#ff7a62', x - 11, y + 2, 22, 8, 4);
        oval(c, '#ffe08a', x, y - 2, 9, 3); oval(c, '#ffe08a', x, y - 8, 9, 3);
      }
    }
  }

  root.Spiele.turbo = Turbo;
  root.Spiele.bilder.turbo = (c, B, H) => {
    eishoehle(c, B, H, 0);
    const b = Math.min(B - 28, 460), x0 = (B - b) / 2;
    turm(c, x0, b, H, 40);
    platte(c, x0 + b * 0.24, H * 0.7, b * 0.34);
    platte(c, x0 + b * 0.72, H * 0.45, b * 0.34);
    platte(c, x0 + b * 0.3, H * 0.2, b * 0.34);
    pinguin(c, x0 + b * 0.55, H * 0.4, 1, 0, 'luft');
    form(c, '#1f8fd0c0', () => { c.moveTo(0, H); for (let x = 0; x <= B + 20; x += 20) c.lineTo(x, H - 30 + Math.sin(x / 34) * 6); c.lineTo(B, H); });
  };
})(globalThis);
