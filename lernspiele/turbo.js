// Eisturm Turbo: angelehnt an Icy Tower. Anlauf gibt Sprungkraft, Wände werfen zurück, der Turm scrollt.
// Im Wechsel: ein Stück klettern, dann eine Aufgabe (Boden mit drei Antwortplatten direkt unter der Frage).
(function (root) {
  'use strict';
  const { klemme, form, oval, kasten, schrift, funken, funkenZug, schild, SCHILD, eishoehle, turm, platte, pinguin, ruhigeAnsicht } = root.Spiele.kit;

  const FALL = 2100;
  const TEMPO_LAUF = 440;   // Höchstgeschwindigkeit
  const ABSTAND = 95;       // Höhe zwischen zwei Kletterplatten
  const STUFEN = 12;        // Kletterplatten vor jeder Aufgabe
  const ANTWORT_HOCH = 215; // die Frage hängt zwischen Aufgabenboden und Antwortplatten
  const BODENSPRUNG = 1020; // vom Aufgabenboden springt man höher, bis auf die Antworten
  const SPAETER = 1.2;      // Sekunden: erst die Frage, dann die Antworten // Antwortplatten über dem Aufgabenboden
  const SCROLL = { ruhig: 36, normal: 52, flott: 70 }; // Anfangstempo, wird alle 20 s schneller

  class Turbo {
    // Weiter herausgezoomt: der Turm ist breiter und man sieht mehr Stufen
    static ZOOM = 0.74;
    static anleitung(touch) {
      return touch ? 'Pfeile laufen, Mitte springt. Anlauf = höher.' : 'Pfeile laufen, Leertaste springt. Anlauf = höher.';
    }
    constructor(api) {
      this.api = api;
      this.x = 0.5; this.y = 0; this.vx = 0; this.vy = 0; this.blick = 1; this.auf = null;
      this.platten = [{ art: 'start', y: 0, x: 0.5, w: 1, nr: 0 }];
      this.truemmer = []; this.funken = []; this.texte = [];
      this.t = 0; this.kamera = -110; this.los = false; this.wunsch = 0; this.kante = 0; this.griff = null; this.halten = false;
      this.stufe = 0; this.ringe = 1; this.feder = 0; this.serie = 0;
      this.oben = 0; this.aufgabe = null; this.phase = 'klettern';
      this.nahTempo = 0.5; this.maxSchneller = 6; this.obenFest = 58;
    }
    optionen() { return 3; }
    stufenVor() { return STUFEN; }
    feld() { const { B } = this.api.groesse(), b = Math.min(B - 28, 540); return { b, x0: (B - b) / 2 }; }
    bildY(y) { return this.api.groesse().H - (y - this.kamera); }

    // Nächstes Stück Turm: Kletterplatten, Aufgabenboden, Antwortplatten.
    neu(a) {
      const stufen = this.stufenVor(a);
      for (let i = 1; i <= stufen; i++) {
        const w = 0.22 + Math.random() * 0.14, wurf = Math.random();
        this.platten.push({
          art: 'normal', y: this.oben + i * ABSTAND, w, x: w / 2 + Math.random() * (1 - w), nr: 1,
          ding: wurf < 0.14 ? 'ring' : wurf < 0.24 ? 'feder' : wurf < 0.6 ? 'stern' : null,
        });
      }
      const boden = { art: 'boden', y: this.oben + (stufen + 1) * ABSTAND, x: 0.5, w: 1, nr: 1 };
      const antworten = a.optionen.map((o, i) => ({ ...o, art: 'antwort', y: boden.y + ANTWORT_HOCH, x: (i + 0.5) / 3, w: 0.29, nr: 1 }));
      this.platten.push(boden, ...antworten);
      this.aufgabe = { boden, y: boden.y + ANTWORT_HOCH, zeit: 0, offen: true, tafel: this.api.tafel(), loesung: a.erklaerung, hinweis: a.hinweis };
      this.oben = boden.y + ANTWORT_HOCH;
    }

    meldung(text, farbe = '#ffe08a') {
      const f = this.feld();
      this.texte.push({ text, farbe, t: 1.3, x: f.x0 + this.x * f.b, y: this.bildY(this.y) - 80 });
    }

    // Handy: drei Tasten unten (links, Sprung, rechts) mit Lücken dazwischen; zwei gleichzeitig gehen.
    tasten_() {
      const { B, H } = this.api.groesse(), g = 1 / Turbo.ZOOM, y = H - 68 * g;
      return { l: { x: 52 * g, y }, s: { x: B / 2, y }, r: { x: B - 52 * g, y } };
    }
    zeiger(art, x, y, typ, id) {
      const treffer = () => Object.entries(this.tasten_()).find(([, k]) => Math.hypot(x - k.x, y - k.y) < 62 / Turbo.ZOOM)?.[0];
      this.griff ??= new Map(); // Finger → Taste (null nach einer Pause)
      if (art === 'runter') {
        this.angefasst = true;
        const k = treffer();
        if (k) this.griff.set(id, k);
        if (k === 's') this.wunsch = 0.15;
      } else if (art === 'zieh') {
        // Der Daumen darf auf eine andere Richtung rutschen
        const k = this.griff.has(id) && treffer();
        if (k) this.griff.set(id, k);
      } else this.griff.delete(id);
      this.halten = [...this.griff.values()].includes('s');
    }
    gedrueckt(k) { return !!this.griff && [...this.griff.values()].includes(k); }
    taste(code, runter) {
      if (runter && ['Space', 'ArrowUp', 'KeyW'].includes(code)) this.wunsch = 0.15;
    }

    absprung() {
      this.vy = this.auf?.art === 'boden' ? BODENSPRUNG : (730 + Math.abs(this.vx) * 0.95) * (this.feder > 0 ? 1.18 : 1);
      // Nur ein Sprung vom Aufgabenboden kann auf einer Antwort landen
      this.waehlt = this.auf?.art === 'boden';
      this.auf = null; this.wunsch = 0; this.kante = 0; this.los = true;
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
        this.waehlt = false; this.richtigeInFolge = 0; this.vy = -100; this.auf = null;
        // Lösung noch nicht zeigen: die Frage bleibt stehen, bis man selbst richtig gesprungen ist
        if (auf.offen) { auf.offen = false; this.api.antwort(false, auf.zeit, '', p.text); }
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
      this.t += dt; this.feder -= dt; this.wunsch -= dt; this.kante -= dt;
      const knopf = (this.gedrueckt('r') ? 1 : 0) - (this.gedrueckt('l') ? 1 : 0);
      const r = (tasten.has('ArrowRight') || tasten.has('KeyD') ? 1 : 0) - (tasten.has('ArrowLeft') || tasten.has('KeyA') ? 1 : 0) || knopf;

      // Springen: Knopf gedrückt halten springt bei jeder Landung; kurz nach der Kante geht es auch noch
      const will = this.wunsch > 0 || this.halten || tasten.has('Space') || tasten.has('ArrowUp') || tasten.has('KeyW');
      if (will && (this.auf || this.kante > 0)) this.absprung();

      if (r) {
        // Anlauf: Tempo baut sich auf, Richtungswechsel bremst kräftiger
        const max = TEMPO_LAUF * Math.max(0.35, Math.abs(r));
        if (r * this.vx < max) this.vx += Math.sign(r) * (r * this.vx < 0 ? 2400 : this.auf ? 1100 : 900) * dt;
        else if (this.auf) this.vx -= Math.sign(this.vx) * 900 * dt;
        this.vx = klemme(this.vx, -TEMPO_LAUF, TEMPO_LAUF);
      } else {
        const brems = (this.auf ? 1800 : 250) * dt;
        this.vx = Math.abs(this.vx) <= brems ? 0 : this.vx - Math.sign(this.vx) * brems;
      }
      this.x += this.vx * dt / f.b;
      const rand = 18 / f.b;
      if (this.x < rand || this.x > 1 - rand) {
        // Wandsprung: in der Luft behält man das Tempo und bekommt etwas Höhe dazu
        this.x = klemme(this.x, rand, 1 - rand);
        if (!this.auf && Math.abs(this.vx) > 200) { this.vy = Math.max(this.vy, 0) + 160; this.meldung('Wandsprung!', '#eefafa'); }
        this.vx = -this.vx * (this.auf ? 0.3 : 0.95);
      }
      if (Math.abs(this.vx) > 20) this.blick = Math.sign(this.vx);

      if (this.auf && Math.abs(this.x - this.auf.x) * f.b > this.auf.w * f.b / 2 + 10) { this.auf = null; this.kante = 0.1; }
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
      if (a && this.frageZeigen()) a.seit = (a.seit || 0) + dt;
      if (beiAufgabe && a.offen) a.zeit += dt;
      // Der Turm scrollt von selbst, immer schneller. Wer unten aus dem Bild fällt, stürzt ab.
      if (this.los) this.kamera += (SCROLL[this.api.tempo()] + Math.min(this.maxSchneller, Math.floor(this.t / 20)) * 8) * (beiAufgabe ? this.nahTempo : 1) * dt;
      const soll = this.y - H * 0.45;
      if (soll > this.kamera) this.kamera += (soll - this.kamera) * Math.min(1, dt * 7);
      if (this.y < this.kamera - 40) this.abstuerzen();

      for (const p of this.truemmer) { p.v += 1500 * dt; p.y -= p.v * dt; p.t -= dt; }
      this.truemmer = this.truemmer.filter((p) => p.t > 0);
      for (const m of this.texte) { m.t -= dt; m.y -= 30 * dt; }
      this.texte = this.texte.filter((m) => m.t > 0);
      // Was weit unter dem Bild liegt, wird nicht mehr gebraucht
      this.platten = this.platten.filter((p) => p.y > this.kamera - 200 || p.art === 'antwort' || p.art === 'boden');
    }

    abstuerzen() {
      this.auf = null; this.waehlt = false;
      if (this.ringe > 0) {
        this.ringe--;
        // Bild etwas zurück (mindestens bis zum Aufgabenboden), dann knapp darüber schleudern
        const boden = this.aufgabe?.boden.y, nah = boden !== undefined && this.kamera > boden - 220;
        this.kamera = Math.min(this.kamera - 120, nah ? boden - 200 : Infinity);
        this.y = this.kamera;
        const ziel = nah ? boden + 60 : this.kamera + this.api.groesse().H * 0.55;
        this.vy = Math.sqrt(2 * FALL * (ziel - this.y)); this.letzte = this.y;
        this.meldung('Gerettet!'); this.api.ton('richtig');
      } else {
        this.phase = 'aus'; this.rest = 1.2; this.griff = null; this.halten = false; this.api.ton('falsch');
        funken(this.funken, this.api.groesse().B / 2, this.api.groesse().H - 10, ['#a8ecf0', '#ffffff'], 50);
      }
    }

    frageZeigen() {
      const a = this.aufgabe, { H } = this.api.groesse();
      return !!a && this.bildY(a.y) > -H * 0.8 && (this.t >= 2.5 || this.los || !!this.angefasst);
    }

    // Frage und (kurz danach) darüber die Antwortplatten. Ist beides noch über dem Bild, klebt es oben.
    maleAufgabe(c) {
      const a = this.aufgabe;
      if (!a || !this.frageZeigen()) return;
      const { B } = this.api.groesse(), f = this.feld(), oben = this.obenFest;
      const y = Math.max(this.bildY(a.y), oben), mitte = y + 92, w = Math.min(B - 20, 440), x = B / 2;
      const falsch = !a.offen;
      kasten(c, '#041a2066', x - w / 2, mitte - 31, w, 70, 14);
      kasten(c, falsch ? '#ff7a62' : '#eefafa', x - w / 2, mitte - 35, w, 70, 14);
      schrift(c, a.tafel.frage, x, mitte - 9, w - 24, 32, '#041a20');
      schrift(c, falsch ? 'Falsch. Rechne nochmal!' : a.hinweis || 'Spring auf die Lösung', x, mitte + 20, w - 24, 14, '#041a20');
      const auf = klemme(((a.seit || 0) - SPAETER) / 0.25, 0, 1);
      if (!auf && this.auf !== a.boden) return;
      c.globalAlpha = this.auf === a.boden ? 1 : auf;
      if (y > this.bildY(a.y)) kasten(c, '#041a20d0', f.x0 - 4, y - 12, f.b + 8, 58, 14);
      for (const p of this.platten) if (p.art === 'antwort') platte(c, f.x0 + p.x * f.b, y, p.w * f.b, p.text);
      c.globalAlpha = 1;
    }

    male(c, dt) {
      const { B, H } = this.api.groesse(), f = this.feld();
      const px = (x) => f.x0 + x * f.b;
      eishoehle(c, B, H, this.kamera);
      turm(c, f.x0, f.b, H, this.kamera);
      for (const p of this.platten) {
        const y = this.bildY(p.y);
        if (y < -60 || y > H + 20 || p.art === 'antwort' || p.art === 'tafel') continue;
        platte(c, px(p.x), y, p.w * f.b, p.text, p.an);
        if (p.ding) this.ding(c, px(p.x), y - 26, p.ding);
      }
      for (const p of this.truemmer) { c.globalAlpha = Math.min(1, p.t); platte(c, px(p.x), this.bildY(p.y), p.w * f.b, p.text); }
      c.globalAlpha = 1;
      this.maleWelt?.(c);
      this.maleAufgabe(c);
      if (this.phase === 'klettern') pinguin(c, px(this.x), this.bildY(this.y), this.blick, this.t, !this.auf ? 'luft' : Math.abs(this.vx) > 30 ? 'lauf' : '');
      funkenZug(c, this.funken, dt);
      // Frage direkt über den Antwortplatten
      if (this.t < 2.5 && !this.los && !this.angefasst) schild(c, B / 2, H * 0.3, B - 20, { frage: 'Renn los!', hinweis: Turbo.anleitung(this.api.touch) }, null);
      if (this.api.touch) this.maleBedienung(c);
      // Anzeige oben links
      kasten(c, '#041a20cc', 8, 8, 176, 30, 10);
      for (let i = 0; i < 3; i++) this.ding(c, 26 + i * 24, 23, 'ring', i >= this.ringe);
      schrift(c, `Etage ${this.stufe}`, 135, 23, 84, 15, '#eefafa');
      for (const m of this.texte) { c.globalAlpha = Math.min(1, m.t * 2); schrift(c, m.text, klemme(m.x, 90, B - 90), m.y, 220, 22, m.farbe); }
      c.globalAlpha = 1;
    }

    maleBedienung(c) {
      const g = 1 / Turbo.ZOOM;
      for (const [name, t] of Object.entries(this.tasten_())) {
        const k = { x: 0, y: 0 };
        c.save(); c.translate(t.x, t.y); c.scale(g, g);
        const an = name === 's' ? this.halten : this.gedrueckt(name);
        c.lineWidth = 3; c.strokeStyle = '#eefafa90';
        oval(c, an ? '#ffe08ad0' : '#041a2080', k.x, k.y, 40); c.beginPath(); c.arc(k.x, k.y, 40, 0, 7); c.stroke();
        const farbe = an ? '#041a20' : '#eefafa';
        if (name === 's') schrift(c, 'Sprung', k.x, k.y, 66, 17, farbe);
        else {
          const d = name === 'l' ? -1 : 1;
          form(c, farbe, () => { c.moveTo(k.x + d * 17, k.y); c.lineTo(k.x - d * 11, k.y - 17); c.lineTo(k.x - d * 11, k.y + 17); });
        }
        c.restore();
      }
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
  };
})(globalThis);
