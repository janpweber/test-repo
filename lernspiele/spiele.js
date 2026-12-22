// Die beiden Spiele. Jedes bekommt eine Aufgabe über neu(aufgabe) und meldet über
// api.antwort(ok, sekunden) genau einmal je Aufgabe, ob der erste Versuch stimmte,
// und über api.fertig(), dass die nächste Aufgabe kommen darf.
(function (root) {
  'use strict';

  const SCHRIFT = "Rubik,'Trebuchet MS',sans-serif";
  const ruhigeAnsicht = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const klemme = (x, a, b) => Math.max(a, Math.min(b, x));

  const form = (c, farbe, zeichne) => { c.beginPath(); zeichne(); c.fillStyle = farbe; c.fill(); };
  const oval = (c, farbe, x, y, rx, ry = rx, dreh = 0) => form(c, farbe, () => c.ellipse(x, y, rx, ry, dreh, 0, 7));
  const kasten = (c, farbe, x, y, w, h, r) => form(c, farbe, () => c.roundRect(x, y, w, h, r));

  function schrift(c, text, x, y, breite, groesse, farbe) {
    c.font = `800 ${groesse}px ${SCHRIFT}`;
    const w = c.measureText(text).width;
    if (w > breite) c.font = `800 ${Math.max(13, groesse * breite / w)}px ${SCHRIFT}`;
    c.fillStyle = farbe;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, x, y + 1);
  }

  function funken(liste, x, y, farben, n = 22) {
    if (ruhigeAnsicht()) return;
    for (let i = 0; i < n; i++) {
      const w = Math.random() * 7, v = 60 + Math.random() * 260;
      liste.push({ x, y, vx: Math.cos(w) * v, vy: Math.sin(w) * v, t: 0.7, r: 2 + Math.random() * 5, f: farben[i % farben.length] });
    }
  }
  function funkenZug(c, liste, dt) {
    for (const p of liste) {
      p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt;
      if (p.t > 0) { c.globalAlpha = Math.min(1, p.t * 2); oval(c, p.f, p.x, p.y, p.r); }
    }
    c.globalAlpha = 1;
    for (let i = liste.length; i--;) if (liste[i].t <= 0) liste.splice(i, 1);
  }

  // ---------- Weltraum ----------

  const STERNE = Array.from({ length: 90 }, (_, i) => ({ x: (i * 0.6180339) % 1, y: (i * 0.7548776) % 1, r: 0.6 + (i % 5) * 0.4 }));

  function weltraum(c, B, H, t) {
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#031318'); g.addColorStop(1, '#0b4250');
    c.fillStyle = g; c.fillRect(0, 0, B, H);
    for (const s of STERNE) { c.globalAlpha = 0.35 + s.r * 0.2; oval(c, '#d9f6f7', s.x * B, (s.y * H + t * 14 * s.r) % H, s.r); }
    c.globalAlpha = 1;
    // Planet mit Ring
    const px = B * 0.84, py = H * 0.6, r = 74;
    oval(c, '#1c6472', px, py, r);
    c.save(); c.beginPath(); c.arc(px, py, r, 0, 7); c.clip();
    oval(c, '#2a8290', px - 20, py - 22, r);
    oval(c, '#3b9aa5', px - 40, py - 34, 26, 9, -0.3); oval(c, '#1c6472', px - 6, py + 16, 40, 9, -0.3);
    c.restore();
    c.strokeStyle = '#ff9b86'; c.lineWidth = 7; c.beginPath(); c.ellipse(px, py, r * 1.6, 20, -0.3, -0.35, 3.5); c.stroke();
    // Mondboden
    form(c, '#0a3541', () => { c.moveTo(0, H); c.lineTo(0, H - 34); c.quadraticCurveTo(B * 0.3, H - 74, B * 0.62, H - 30); c.quadraticCurveTo(B * 0.84, H - 8, B, H - 40); c.lineTo(B, H); });
    form(c, '#062731', () => { c.moveTo(0, H); c.lineTo(0, H - 12); c.quadraticCurveTo(B * 0.5, H - 40, B, H - 10); c.lineTo(B, H); });
  }

  function schiff(c, x, y, t, neigung = 0) {
    c.save(); c.translate(x, y); c.rotate(neigung);
    const f = 1 + Math.sin(t * 40) * 0.18;
    form(c, '#ff7a62', () => { c.moveTo(-9, 24); c.quadraticCurveTo(0, 24 + 34 * f, 9, 24); });
    form(c, '#ffe08a', () => { c.moveTo(-5, 24); c.quadraticCurveTo(0, 24 + 18 * f, 5, 24); });
    form(c, '#ff7a62', () => { c.moveTo(-12, -2); c.quadraticCurveTo(-38, 10, -36, 30); c.lineTo(-10, 20); });
    form(c, '#d9553f', () => { c.moveTo(12, -2); c.quadraticCurveTo(38, 10, 36, 30); c.lineTo(10, 20); });
    form(c, '#eefafa', () => { c.moveTo(0, -42); c.bezierCurveTo(22, -20, 18, 12, 11, 26); c.lineTo(-11, 26); c.bezierCurveTo(-18, 12, -22, -20, 0, -42); });
    form(c, '#b9dfe3', () => { c.moveTo(0, -42); c.bezierCurveTo(22, -20, 18, 12, 11, 26); c.lineTo(3, 26); c.bezierCurveTo(10, 8, 12, -20, 0, -42); });
    oval(c, '#0d3a45', 0, -8, 9, 11); oval(c, '#a8ecf0', -2, -11, 4, 5);
    c.restore();
  }

  const ALIENS = [['#ff9b86', '#e2684f'], ['#a8ecf0', '#6cc3cb'], ['#ffe08a', '#e3b84e'], ['#f3b6d0', '#d0809f']];
  function alien(c, x, y, b, nr, t, text, geist, markiert) {
    const [hell, dunkel] = ALIENS[nr % ALIENS.length];
    c.save(); c.translate(x, y);
    if (geist) c.globalAlpha = 0.32;
    if (markiert) { c.strokeStyle = '#ffe08a'; c.lineWidth = 5; c.beginPath(); c.roundRect(-b / 2 - 8, -56, b + 16, 108, 24); c.stroke(); }
    c.strokeStyle = dunkel; c.lineWidth = 4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-13, -32); c.lineTo(-20, -47); c.moveTo(13, -32); c.lineTo(20, -47); c.stroke();
    oval(c, hell, -20, -48, 5); oval(c, hell, 20, -48, 5);
    // Kuppelkopf mit wackligen Füßen
    const w = Math.sin(t * 5 + nr) * 3;
    form(c, dunkel, () => { c.moveTo(-32, 0); c.bezierCurveTo(-32, -52, 32, -52, 32, 0); c.lineTo(32, 38 + w); c.quadraticCurveTo(21, 52, 11, 38); c.quadraticCurveTo(0, 54 - w, -11, 38); c.quadraticCurveTo(-21, 52, -32, 38 - w); });
    form(c, hell, () => { c.moveTo(-32, 0); c.bezierCurveTo(-32, -52, 18, -54, 24, -8); c.lineTo(24, 20); c.lineTo(-32, 20); });
    oval(c, '#fff', -11, -20, 8, 9); oval(c, '#fff', 11, -20, 8, 9);
    oval(c, '#041a20', -10, -18, 4); oval(c, '#041a20', 12, -18, 4);
    kasten(c, '#041a20', -b / 2, -2, b, 36, 10);
    kasten(c, '#eefafa', -b / 2 + 3, 1, b - 6, 30, 8);
    schrift(c, text, 0, 16, b - 16, 24, '#041a20');
    c.restore();
  }

  const FALLZEIT = { ruhig: 26, normal: 17, flott: 11 };

  class Weltraum {
    static anleitung(touch) {
      return touch ? 'Finger ziehen zum Steuern, loslassen zum Schießen' : 'Maus oder Pfeiltasten zum Steuern, Klick oder Leertaste zum Schießen';
    }
    constructor(api) {
      this.api = api; this.x = null; this.ziel = null; this.schuesse = []; this.gegner = []; this.funken = [];
      this.t = 0; this.sperre = 0; this.phase = 'warten'; this.feuer = false; this.kipp = 0;
    }
    optionen() { return this.api.groesse().B >= 620 ? 4 : 3; }
    neu(a) {
      this.gegner = a.optionen.map((o, i) => ({ ...o, i, geist: false, weg: false }));
      this.nr = Math.floor(Math.random() * 4);
      this.y = 74; this.zeit = 0; this.phase = 'zielen'; this.schuesse = []; this.feuer = false;
    }
    bahn(i) {
      const { B } = this.api.groesse(), n = this.gegner.length, feld = Math.min(B, 940);
      return { x: (B - feld) / 2 + feld * (i + 0.5) / n + (ruhigeAnsicht() ? 0 : Math.sin(this.t * 1.3 + i) * 6), b: Math.min(132, feld / n - 22) };
    }
    zeiger(art, x) {
      this.ziel = x;
      if (art === 'los') this.feuer = true;
    }
    taste(code, runter) { if (runter && code === 'Space') this.feuer = true; }
    patzer() {
      this.phase = 'zeigen';
      this.gegner.forEach((g) => { g.geist = !g.ok; });
      this.api.antwort(false, this.zeit);
    }
    schritt(dt, tasten) {
      const { B, H } = this.api.groesse();
      this.t += dt; this.sperre -= dt;
      if (this.x === null) this.x = B / 2;
      const richtung = (tasten.has('ArrowRight') || tasten.has('KeyD') ? 1 : 0) - (tasten.has('ArrowLeft') || tasten.has('KeyA') ? 1 : 0);
      const vorher = this.x;
      if (richtung) { this.ziel = null; this.x += richtung * 520 * dt; }
      else if (this.ziel !== null) this.x += klemme(this.ziel - this.x, -1100 * dt, 1100 * dt);
      this.x = klemme(this.x, 34, B - 34);
      this.kipp += (klemme((this.x - vorher) / dt / 1500, -0.35, 0.35) - this.kipp) * Math.min(1, dt * 10);

      const da = this.ziel === null || Math.abs(klemme(this.ziel, 34, B - 34) - this.x) < 4;
      if (this.feuer && da) {
        this.feuer = false;
        if (this.sperre <= 0 && this.phase !== 'jubel') {
          this.schuesse.push({ x: this.x, y: H - 118 }); this.sperre = 0.3; this.api.ton('schuss');
        }
      }
      for (const s of this.schuesse) s.y -= 820 * dt;

      if (this.phase === 'zielen') {
        this.zeit += dt;
        this.y += (H - 300) / FALLZEIT[this.api.tempo()] * dt;
        if (this.y > H - 226) this.patzer();
      }
      if (this.phase !== 'jubel') {
        for (const s of this.schuesse) for (const g of this.gegner) {
          const { x, b } = this.bahn(g.i);
          if (s.weg || g.geist || Math.abs(s.x - x) > b / 2 + 4 || s.y > this.y + 40 || s.y < this.y - 60) continue;
          if (g.ok) {
            s.weg = true; g.weg = true;
            funken(this.funken, x, this.y, ALIENS[(g.i + this.nr) % 4].concat('#eefafa'));
            if (this.phase === 'zielen') this.api.antwort(true, this.zeit);
            this.phase = 'jubel'; this.rest = 0.8;
          } else if (this.phase === 'zielen') this.patzer(); // Schuss fliegt durch den Geist hindurch
          break;
        }
      } else if ((this.rest -= dt) <= 0) this.api.fertig();
      this.schuesse = this.schuesse.filter((s) => !s.weg && s.y > -30);
    }
    male(c, dt) {
      const { B, H } = this.api.groesse();
      weltraum(c, B, H, ruhigeAnsicht() ? 0 : this.t);
      for (const s of this.schuesse) { kasten(c, '#ff7a62', s.x - 4, s.y - 16, 8, 32, 4); kasten(c, '#ffe08a', s.x - 2, s.y - 14, 4, 20, 2); }
      for (const g of this.gegner) {
        if (g.weg) continue;
        const { x, b } = this.bahn(g.i);
        if (this.phase === 'jubel') c.globalAlpha = Math.max(0, this.rest);
        alien(c, x, this.y, b, g.i + this.nr, this.t, g.text, g.geist || this.phase === 'jubel', g.ok && this.phase === 'zeigen');
        c.globalAlpha = 1;
      }
      funkenZug(c, this.funken, dt);
      schiff(c, this.x ?? B / 2, H - 76, this.t, this.kipp);
    }
  }

  // ---------- Eisturm ----------

  const STUFE = 158, FALL = 2100, SPRUNG = 930, LAUF = 360;

  function eishoehle(c, B, H, kamera) {
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0d4a59'); g.addColorStop(1, '#59aebb');
    c.fillStyle = g; c.fillRect(0, 0, B, H);
    // Ferne Berge und Turmziegel wandern langsamer als die Platten
    const m = klemme(kamera * 0.08, 0, 260);
    form(c, '#3f93a1', () => { c.moveTo(0, H); c.lineTo(0, H * 0.55 + m); c.lineTo(B * 0.2, H * 0.36 + m); c.lineTo(B * 0.42, H * 0.6 + m); c.lineTo(B * 0.68, H * 0.3 + m); c.lineTo(B, H * 0.62 + m); c.lineTo(B, H); });
    form(c, '#cdf1f3', () => { c.moveTo(B * 0.2, H * 0.36 + m); c.lineTo(B * 0.14, H * 0.417 + m); c.lineTo(B * 0.19, H * 0.41 + m); c.lineTo(B * 0.245, H * 0.41 + m); });
    form(c, '#cdf1f3', () => { c.moveTo(B * 0.68, H * 0.3 + m); c.lineTo(B * 0.61, H * 0.381 + m); c.lineTo(B * 0.67, H * 0.365 + m); c.lineTo(B * 0.75, H * 0.37 + m); });
  }

  function turm(c, x0, feld, H, kamera) {
    c.fillStyle = '#17606f'; c.fillRect(x0, 0, feld, H);
    const zh = 46, versatz = ((kamera * 0.6) % (zh * 2) + zh * 2) % (zh * 2);
    c.fillStyle = '#1d6d7d';
    for (let r = -2; r * zh < H + zh; r++) for (let i = -1; i * 92 < feld; i++) {
      const x = i * 92 + (r % 2 ? 46 : 0), l = Math.max(0, x), w = Math.min(feld, x + 86) - l;
      if (w > 4 && (i * 7 + r * 3) % 4) c.fillRect(x0 + l, r * zh + versatz, w, zh - 6);
    }
    for (const x of [x0 - 14, x0 + feld]) { c.fillStyle = '#0a3f4b'; c.fillRect(x, 0, 14, H); }
  }

  function platte(c, x, y, w, text, an) {
    // Eiszapfen
    form(c, '#8fd6de', () => { for (let i = 0; i < Math.floor(w / 26); i++) { const zx = x - w / 2 + 14 + i * 26; c.moveTo(zx - 8, y + 34); c.lineTo(zx, y + 46 + (i * 5) % 11); c.lineTo(zx + 8, y + 34); } });
    kasten(c, '#5bbac6', x - w / 2, y, w, 40, 9);
    kasten(c, an ? '#ffe08a' : '#c9f3f5', x - w / 2, y, w, 33, 9);
    kasten(c, '#ffffff', x - w / 2, y - 3, w, 9, 5);
    if (text) schrift(c, text, x, y + 19, w - 14, 24, '#041a20');
  }

  function pinguin(c, x, y, blick, t, art) {
    c.save(); c.translate(x, y); c.scale(blick, 1);
    const lauf = art === 'lauf' ? Math.sin(t * 18) : 0;
    c.rotate(lauf * 0.07);
    oval(c, '#ff9b52', -8 + lauf * 4, -3, 9, 4); oval(c, '#ff9b52', 8 - lauf * 4, -3, 9, 4);
    const fl = art === 'luft' ? -1.1 : 0.25 + lauf * 0.2;
    oval(c, '#04222a', -17 - (art === 'luft' ? 5 : 0), -28, 6, 15, art === 'luft' ? 1.1 : 0.25);
    oval(c, '#0b3a46', 0, -28, 20, 26);
    oval(c, '#f4fdfd', 4, -23, 14, 20);
    oval(c, '#0b3a46', 17, -28, 5, 14, fl);
    oval(c, '#fff', 8, -40, 6, 7); oval(c, '#041a20', 10, -39, 3);
    form(c, '#ff9b52', () => { c.moveTo(12, -35); c.lineTo(25, -31); c.lineTo(12, -28); });
    kasten(c, '#ff7a62', -17, -25, 35, 7, 3); kasten(c, '#e2684f', -17, -22, 8, 17, 3);
    form(c, '#ff7a62', () => { c.moveTo(-19, -45); c.bezierCurveTo(-17, -66, 14, -68, 18, -46); });
    kasten(c, '#eefafa', -21, -49, 41, 7, 3); oval(c, '#eefafa', -3, -64, 6);
    c.restore();
  }

  class Turm {
    static anleitung(touch) {
      return touch ? 'Tippe auf eine Platte, der Pinguin springt hin' : 'Pfeiltasten zum Laufen und Springen, oder Platte anklicken';
    }
    constructor(api) {
      this.api = api; this.stufe = 0; this.x = 0; this.y = 0; this.vy = 0; this.blick = 1; this.boden = true;
      this.kamera = 0; this.t = 0; this.platten = []; this.truemmer = []; this.funken = []; this.phase = 'warten'; this.ziel = null;
      this.wuchs = 1; this.wuchsX = 0;
    }
    optionen() { return 3; }
    // x läuft von 0 bis 1 über das Spielfeld, y zählt nach oben; so übersteht das Spiel jede Größenänderung.
    feld() { const { B } = this.api.groesse(), b = Math.min(B - 28, 660); return { b, x0: (B - b) / 2 }; }
    neu(a) {
      this.platten = a.optionen.map((o, i) => ({ ...o, x: (i + 0.5) / 3 }));
      this.zeit = 0; this.phase = 'springen'; if (this.stufe === 0 && this.t === 0) this.x = 0.5;
    }
    plattenBreite() { return this.feld().b / 3 - 26; }
    zeiger(art, x, y) {
      if (art !== 'los') return;
      const f = this.feld();
      const hoch = y < this.bildY(this.stufe * STUFE) - 60;
      let zx = klemme((x - f.x0) / f.b, 0.03, 0.97);
      if (hoch) zx = (Math.min(2, Math.floor(zx * 3)) + 0.5) / 3;
      this.ziel = { x: zx, hoch };
    }
    taste(code, runter) {
      if (runter && ['Space', 'ArrowUp', 'KeyW'].includes(code)) { this.ziel = null; this.springen(); }
    }
    springen() { if (this.boden) { this.vy = SPRUNG; this.boden = false; this.api.ton('sprung'); } }
    bildY(y) { return this.api.groesse().H - 120 - (y - this.kamera); }
    schritt(dt, tasten) {
      const f = this.feld();
      this.t += dt; this.wuchs = Math.min(1, this.wuchs + dt * 3);
      let r = (tasten.has('ArrowRight') || tasten.has('KeyD') ? 1 : 0) - (tasten.has('ArrowLeft') || tasten.has('KeyA') ? 1 : 0);
      const weg = LAUF * dt / f.b;
      if (r) { this.ziel = null; this.x += r * weg; }
      else if (this.ziel) {
        const d = this.ziel.x - this.x;
        r = Math.abs(d) > 0.004 ? Math.sign(d) : 0;
        this.x += klemme(d, -weg, weg);
        if (!r && this.boden) { if (this.ziel.hoch) this.springen(); this.ziel = null; }
      }
      this.x = klemme(this.x, 18 / f.b, 1 - 18 / f.b);
      if (r) this.blick = r;
      this.laeuft = r !== 0;

      const vor = this.y;
      this.vy -= FALL * dt; this.y += this.vy * dt;
      if (this.phase === 'springen') {
        this.zeit += dt;
        const oben = (this.stufe + 1) * STUFE;
        if (this.vy < 0 && vor >= oben && this.y <= oben) {
          const p = this.platten.find((q) => Math.abs(q.x - this.x) * f.b < this.plattenBreite() / 2 + 10);
          if (p) this.gelandet(p, oben);
        }
      }
      const grund = this.stufe * STUFE;
      if (this.y <= grund && this.vy <= 0) { this.y = grund; this.vy = 0; this.boden = true; } else this.boden = false;
      if (this.phase === 'pause' && (this.rest -= dt) <= 0 && this.boden) this.api.fertig();
      for (const p of this.truemmer) { p.v += 1500 * dt; p.y -= p.v * dt; p.t -= dt; }
      this.truemmer = this.truemmer.filter((p) => p.t > 0);
      this.kamera += (this.stufe * STUFE - this.kamera) * Math.min(1, dt * 5);
    }
    gelandet(p, oben) {
      const faellt = (q, y) => this.truemmer.push({ ...q, y, v: 0, t: 1.2 });
      this.phase = 'pause';
      if (p.ok) {
        this.platten.filter((q) => q !== p).forEach((q) => faellt(q, oben));
        this.platten = []; this.stufe++; this.wuchs = 0; this.wuchsX = p.x; this.y = oben; this.vy = 0;
        this.rest = 0.7;
        const f = this.feld(); funken(this.funken, f.x0 + p.x * f.b, this.bildY(oben), ['#ffffff', '#ffe08a', '#c9f3f5']);
      } else {
        // Platte bricht, der Boden darunter auch: eine Stufe tiefer. Die richtige bleibt zum Anschauen hängen.
        this.platten.filter((q) => !q.ok).forEach((q) => faellt(q, oben));
        this.platten = this.platten.filter((q) => q.ok).map((q) => ({ ...q, an: true, hoehe: oben }));
        if (this.stufe > 0) { faellt({ x: 0.5, ganz: true }, this.stufe * STUFE); this.stufe--; this.wuchs = 1; }
        this.rest = 4.2;
      }
      this.api.antwort(p.ok, this.zeit);
      this.api.hoehe?.(this.stufe);
    }
    male(c, dt) {
      const { B, H } = this.api.groesse(), f = this.feld(), w = this.plattenBreite();
      const px = (x) => f.x0 + x * f.b;
      eishoehle(c, B, H, this.kamera);
      turm(c, f.x0, f.b, H, this.kamera);
      for (let s = this.stufe; s >= Math.max(0, this.stufe - 2); s--) {
        const y = this.bildY(s * STUFE);
        if (s === this.stufe && this.wuchs < 1) {
          const l = this.wuchsX * f.b - w / 2, k = this.wuchs;
          const links = l * (1 - k), rechts = (l + w) * (1 - k) + f.b * k;
          platte(c, f.x0 + (links + rechts) / 2, y, rechts - links);
        } else platte(c, px(0.5), y, f.b);
        schrift(c, s ? `Stufe ${s}` : 'Start', px(0.5), y + 19, 200, 16, '#17606f');
      }
      for (const p of this.platten) platte(c, px(p.x), this.bildY(p.hoehe ?? (this.stufe + 1) * STUFE), w, p.text, p.an);
      for (const p of this.truemmer) { c.globalAlpha = Math.min(1, p.t); platte(c, px(p.x), this.bildY(p.y), p.ganz ? f.b : w, p.text); }
      c.globalAlpha = 1;
      funkenZug(c, this.funken, dt);
      pinguin(c, px(this.x), this.bildY(this.y), this.blick, this.t, !this.boden ? 'luft' : this.laeuft ? 'lauf' : '');
    }
  }

  // Titelbilder für die Startseite
  const bilder = {
    weltraum(c, B, H) {
      weltraum(c, B, H, 0);
      const b = Math.min(104, B / 3 - 14);
      ['15', '125', '25'].forEach((x, i) => alien(c, B * (i + 0.5) / 3, H * 0.33 + (i === 1 ? 10 : 0), b, i, i, x, false, false));
      kasten(c, '#ffe08a', B / 2 - 3, H * 0.62, 6, 24, 3);
      schiff(c, B / 2, H - 38, 0.3);
    },
    turm(c, B, H) {
      eishoehle(c, B, H, 0);
      const b = Math.min(B - 28, 460), x0 = (B - b) / 2;
      turm(c, x0, b, H, 0);
      ['6', '9', '12'].forEach((x, i) => platte(c, x0 + b * (i + 0.5) / 3, H * 0.4, b / 3 - 18, x));
      platte(c, B / 2, H - 46, b);
      pinguin(c, x0 + b * 0.36, H - 74, 1, 0, 'luft');
    },
  };

  root.Spiele = { weltraum: Weltraum, turm: Turm, bilder };
})(globalThis);
