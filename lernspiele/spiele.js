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
    if (liste.neon) return neonFunken(liste, x, y, farben, n);
    for (let i = 0; i < n; i++) {
      const w = Math.random() * 7, v = 60 + Math.random() * 260;
      liste.push({ x, y, vx: Math.cos(w) * v, vy: Math.sin(w) * v, t: 0.7, r: 2 + Math.random() * 5, f: farben[i % farben.length] });
    }
  }
  // Neon-Funken (Jagd): viele winzige Leuchtstriche, schnell raus, dann abgebremst; bei großen Treffern Druckwelle.
  function neonFunken(liste, x, y, farben, n) {
    for (let i = 0; i < Math.min(130, Math.round(n * 3.6)); i++) {
      const w = Math.random() * 6.283, v = 900 * (0.25 + Math.random() * 0.75), leben = 0.35 + Math.random() * 0.55;
      liste.push({ x, y, vx: Math.cos(w) * v, vy: Math.sin(w) * v, t: leben, dick: 1 + Math.random() * 1.6, f: farben[Math.random() < 0.6 ? 0 : 1 % farben.length] });
    }
    if (n >= 10) liste.push({ x, y, vx: 0, vy: 0, t: 0.3, ring: n >= 30 ? 100 : 62, f: farben[0] });
    if (liste.length > 700) liste.splice(0, liste.length - 700);
  }
  function neonZug(c, liste, dt) {
    const bremse = Math.exp(-3.6 * dt);
    c.lineCap = 'round';
    for (const p of liste) {
      if ((p.t -= dt) <= 0) continue;
      if (p.ring) {
        const u = 1 - p.t / 0.3;
        c.strokeStyle = c.fillStyle = p.f;
        c.globalAlpha = (1 - u) * 0.35; c.beginPath(); c.arc(p.x, p.y, 26 * (1 - u) + 6, 0, 7); c.fill();
        c.globalAlpha = 1 - u; c.lineWidth = 5 * (1 - u) + 0.5; c.beginPath(); c.arc(p.x, p.y, p.ring * (1 - (1 - u) ** 3), 0, 7); c.stroke();
        continue;
      }
      p.vx *= bremse; p.vy = p.vy * bremse + 40 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      const a = Math.min(1, p.t * 3.5);
      c.strokeStyle = p.f; c.beginPath(); c.moveTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035); c.lineTo(p.x, p.y);
      c.globalAlpha = a * 0.28; c.lineWidth = p.dick * 3.2; c.stroke();
      c.globalAlpha = a; c.lineWidth = p.dick; c.stroke();
    }
    c.globalAlpha = 1;
    for (let i = liste.length; i--;) if (liste[i].t <= 0) liste.splice(i, 1);
  }
  function funkenZug(c, liste, dt) {
    if (liste.neon) return neonZug(c, liste, dt);
    for (const p of liste) {
      p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt;
      if (p.t > 0) { c.globalAlpha = Math.min(1, p.t * 2); oval(c, p.f, p.x, p.y, p.r); }
    }
    c.globalAlpha = 1;
    for (let i = liste.length; i--;) if (liste[i].t <= 0) liste.splice(i, 1);
  }

  // Aufgabenschild: wird im Spielfeld direkt über den Antworten gezeichnet.
  // t = { frage, hinweis, falsch }, rest = verbleibende Zeit 0…1 (oder null).
  const SCHILD = 96;
  function schild(c, x, y, breite, t, rest) {
    if (!t) return;
    const w = Math.min(breite, 440), oben = y - SCHILD / 2;
    kasten(c, '#041a2066', x - w / 2, oben + 5, w, SCHILD, 16);
    kasten(c, t.falsch ? '#ff7a62' : '#eefafa', x - w / 2, oben, w, SCHILD, 16);
    // Hinweis bei Bedarf auf zwei Zeilen
    c.font = `500 15px ${SCHRIFT}`;
    const zeilen = [];
    for (const wort of (t.hinweis || '').split(' ').filter(Boolean)) {
      const probe = zeilen.length ? `${zeilen[zeilen.length - 1]} ${wort}` : wort;
      if (zeilen.length && c.measureText(probe).width <= w - 24) zeilen[zeilen.length - 1] = probe;
      else zeilen.push(wort);
    }
    const mitte = oben + (zeilen.length > 1 ? 27 : zeilen.length ? 34 : 46);
    schrift(c, t.frage, x, mitte, w - 24, t.falsch ? 27 : 38, '#041a20');
    zeilen.slice(0, 2).forEach((z, i) => {
      c.font = `500 15px ${SCHRIFT}`; c.fillStyle = '#041a20';
      c.fillText(z, x, mitte + (zeilen.length > 1 ? 30 : 34) + i * 18, w - 20);
    });
    if (rest !== null && rest !== undefined) {
      kasten(c, '#041a2030', x - w / 2 + 14, oben + SCHILD - 12, w - 28, 6, 3);
      if (rest > 0) kasten(c, rest < 0.3 ? '#d9553f' : '#17606f', x - w / 2 + 14, oben + SCHILD - 12, (w - 28) * rest, 6, 3);
    }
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

  const ANTWORTZEIT = { ruhig: 24, normal: 17, flott: 12 }; // Sekunden, bis die Antwort-Aliens unten sind
  const WELLE = { ruhig: 5, normal: 6, flott: 7 };          // Sekunden neutrale Gegner zwischen zwei Aufgaben
  const TREFFER = 3; // so viele Treffer braucht ein Antwort-Alien: ein Streuschuss zählt noch nicht
  const START_Y = 172; // Antwortreihe; darüber hängt das Schild und sinkt mit

  // Neutrale Gegner: ohne Aufgabe, nur zwischen den Aufgaben.
  const DROHNEN = {
    stein: { r: 21, hp: 1, v: 115, punkte: 10, schaden: 18 },
    zickzack: { r: 19, hp: 1, v: 135, punkte: 20, schaden: 15 },
    brocken: { r: 32, hp: 4, v: 75, punkte: 40, schaden: 32 },
  };

  function drohne(c, d) {
    c.save(); c.translate(d.x, d.y);
    const r = DROHNEN[d.art].r;
    if (d.art === 'zickzack') {
      oval(c, '#8a7bd1', 0, 0, r + 6, r * 0.55); oval(c, '#c9bfff', 0, -5, r * 0.6, r * 0.55);
      oval(c, '#041a20', 0, -6, 4);
      for (const x of [-15, 0, 15]) oval(c, '#ffe08a', x, 5, 3);
    } else {
      c.rotate(d.t * (d.art === 'brocken' ? 0.6 : 1.6));
      form(c, '#6d8790', () => { for (let i = 0; i < 8; i++) { const w = i / 8 * 6.283, q = r * (i % 2 ? 0.8 : 1.08); c[i ? 'lineTo' : 'moveTo'](Math.cos(w) * q, Math.sin(w) * q); } });
      oval(c, '#8fa9b1', -r * 0.2, -r * 0.25, r * 0.55); oval(c, '#4d656e', r * 0.3, r * 0.2, r * 0.2); oval(c, '#4d656e', -r * 0.35, r * 0.3, r * 0.13);
    }
    c.restore();
  }

  class Weltraum {
    static anleitung(touch) {
      return touch ? 'Links der Joystick fliegt, rechts wird gefeuert. Schieß nur die richtige Antwort ab!' : 'Maus oder Pfeiltasten fliegen, Klick oder Leertaste halten feuert. Nur die richtige Antwort abschießen!';
    }
    constructor(api) {
      this.api = api; this.x = null; this.y = null; this.ziel = null; this.griff = null; this.halten = false;
      this.schuesse = []; this.gegner = []; this.drohnen = []; this.funken = []; this.texte = [];
      this.t = 0; this.sperre = 0; this.phase = 'warten'; this.kipp = 0;
      this.waffe = 1; this.schutz = 0; this.unverwundbar = 0; this.lahm = 0; this.nachschub = 0; this.runde = 0;
    }
    optionen() { return this.api.groesse().B >= 500 ? 4 : 3; }
    neu(a) {
      this.wartend = a.optionen;
      this.nr = Math.floor(Math.random() * 4);
      this.gegner = [];
      this.phase = 'welle';
      this.rest = this.runde++ ? WELLE[this.api.tempo()] : 3;
    }
    antworten() {
      this.gegner = this.wartend.map((o, i) => ({ ...o, i, hp: TREFFER, blitz: 0, weg: false }));
      this.drohnen.forEach((d) => funken(this.funken, d.x, d.y, ['#8fa9b1'], 6));
      this.drohnen = []; this.schuesse = [];
      this.gy = START_Y; this.zeit = 0; this.phase = 'zielen';
    }
    bahn(i) {
      const { B } = this.api.groesse(), n = this.wartend.length, feld = Math.min(B, 600);
      return { x: (B - feld) / 2 + feld * (i + 0.5) / n + (ruhigeAnsicht() ? 0 : Math.sin(this.t * 1.3 + i) * 8), b: Math.min(132, feld / n - 22) };
    }
    // Handy: links ein Joystick (entsteht, wo der Daumen aufsetzt), rechts unten der Feuerknopf.
    // Fliegen und Schießen gehen unabhängig, damit man ausweichen kann, ohne eine falsche Rechnung zu treffen.
    knopf() { const { B, H } = this.api.groesse(); return { x: B - 58, y: H - 62, r: 42 }; }
    zeiger(art, x, y, typ, id) {
      if (typ === 'mouse') { // PC: Schiff folgt der Maus, gedrückte Taste feuert
        if (art === 'runter') this.halten = true; else if (art !== 'zieh') this.halten = false;
        this.ziel = { x, y };
        return;
      }
      if (art === 'runter') {
        const k = this.knopf();
        if (Math.hypot(x - k.x, y - k.y) < k.r + 22) { this.feuerFinger = id; this.halten = true; }
        else {
          const m = this.stickMitte();
          if (Math.hypot(x - m.x, y - m.y) < 130) { this.griff = { id, rx: 0, ry: 0 }; this.ziel = null; this.lenke(x, y); }
        }
      } else if (art === 'zieh') {
        if (this.griff?.id === id) this.lenke(x, y);
      } else {
        if (this.feuerFinger === id) { this.feuerFinger = null; this.halten = false; }
        if (this.griff?.id === id) this.griff = null;
      }
    }
    // Der Joystick sitzt fest links unten; schon ein kurzer Weg gibt volles Tempo.
    stickMitte() { return { x: 72, y: this.api.groesse().H - 76 }; }
    lenke(x, y) {
      const m = this.stickMitte(), dx = x - m.x, dy = y - m.y, l = Math.hypot(dx, dy) || 1;
      const kraft = klemme((l - 4) / 18, 0, 1);
      this.griff.rx = dx / l * kraft; this.griff.ry = dy / l * kraft;
    }
    maleStick(c) {
      const { x, y } = this.stickMitte(), g = this.griff;
      c.save();
      c.fillStyle = '#05021266'; c.strokeStyle = '#eefafa90'; c.lineWidth = 3;
      c.beginPath(); c.arc(x, y, 46, 0, 7); c.fill(); c.stroke();
      oval(c, '#eefafac0', x + (g ? g.rx * 28 : 0), y + (g ? g.ry * 28 : 0), 20);
      c.restore();
    }
    maleKnopf(c) {
      if (!this.api.touch) return;
      this.maleStick(c);
      const k = this.knopf();
      c.globalAlpha = this.halten ? 0.95 : 0.7;
      oval(c, '#ff7a62', k.x, k.y, k.r);
      c.strokeStyle = '#eefafa'; c.lineWidth = 3; c.beginPath(); c.arc(k.x, k.y, k.r - 7, 0, 7); c.stroke();
      schrift(c, 'Feuer', k.x, k.y, k.r * 1.5, 18, '#2b0a04');
      c.globalAlpha = 1;
    }
    taste() {}
    meldung(text, farbe = '#ffe08a') { this.texte.push({ text, farbe, t: 1.4, x: this.x, y: this.y - 60 }); }
    belohnen() {
      if (this.waffe < 2) { this.waffe++; this.meldung('Doppelschuss!'); }
      else { this.meldung('Schild!'); this.schutz = 1; }
    }
    bestrafen(text) {
      this.unverwundbar = 1.5;
      if (this.schutz) { this.schutz = 0; this.meldung('Schild weg', '#ff7a62'); }
      else if (this.waffe > 1) { this.waffe--; this.meldung(text, '#ff7a62'); }
      else { this.lahm = 4; this.meldung('Waffe klemmt', '#ff7a62'); }
    }
    falsch(grund, wahl) {
      if (this.phase !== 'zielen') return;
      this.phase = 'zeigen'; // nur noch die richtige Antwort zählt
      this.api.antwort(false, this.zeit, grund, wahl);
    }
    schritt(dt, tasten) {
      const { B, H } = this.api.groesse();
      this.steuern(dt, tasten);

      if (this.phase === 'welle') {
        this.rest -= dt;
        if (this.rest > 1 && (this.nachschub -= dt) <= 0) {
          this.nachschub = 0.75;
          this.drohneStarten();
        }
        if (this.rest <= 0 && !this.drohnen.some((d) => d.y < H * 0.5)) this.antworten();
      }

      this.drohnenZug(dt);

      if (this.phase === 'zielen') {
        this.zeit += dt;
        this.gy += (H * 0.62 - START_Y) / ANTWORTZEIT[this.api.tempo()] * dt;
        if (this.gy >= H * 0.62) this.falsch('Zu langsam!');
      }
      if (this.phase === 'zielen' || this.phase === 'zeigen') {
        for (const g of this.gegner) {
          g.blitz -= dt;
          const { x, b } = this.bahn(g.i);
          for (const s of this.schuesse) {
            if (s.weg || g.weg || Math.abs(s.x - x) > b / 2 || s.y > this.gy + 36 || s.y < this.gy - 56) continue;
            s.weg = true;
            if (this.phase === 'zeigen' && !g.ok) continue;
            if (s.salve.getroffen) continue;
            s.salve.getroffen = true; g.blitz = 0.12;
            if (--g.hp > 0) continue;
            g.weg = true;
            funken(this.funken, x, this.gy, ALIENS[(g.i + this.nr) % 4].concat('#eefafa'), g.ok ? 34 : 14);
            if (g.ok) {
              if (this.phase === 'zielen') { this.api.antwort(true, this.zeit); this.belohnen(); }
              this.phase = 'jubel'; this.rest = 0.9;
            } else { this.bestrafen('Waffe schwächer'); this.falsch('Falsches Alien!', g.text); }
          }
          if (this.phase === 'jubel') break;
        }
      } else if (this.phase === 'jubel' && (this.rest -= dt) <= 0) { this.phase = 'fertig'; this.api.fertig(); }
      this.schuesse = this.schuesse.filter((s) => !s.weg && s.y > -30);
      this.texteZug(dt);
    }
    male(c, dt) {
      const { B, H } = this.api.groesse();
      weltraum(c, B, H, ruhigeAnsicht() ? 0 : this.t);
      this.maleSchuesse(c);
      for (const d of this.drohnen) drohne(c, d);
      if (this.phase !== 'welle' && this.phase !== 'fertig') {
        for (const g of this.gegner) {
          if (g.weg) continue;
          const { x, b } = this.bahn(g.i), blass = this.phase === 'jubel' || (this.phase === 'zeigen' && !g.ok);
          alien(c, x, this.gy + (g.blitz > 0 ? -4 : 0), b, g.i + this.nr, this.t, g.text, blass, false);
          if (g.hp < TREFFER && !blass) for (let k = 0; k < TREFFER; k++) kasten(c, k < g.hp ? '#ffe08a' : '#ffffff30', x - 23 + k * 16, this.gy + 58, 13, 5, 2);
        }
        schild(c, B / 2, this.gy - 66 - SCHILD / 2, B - 20, this.api.tafel(), null);
      } else if (this.runde === 1) schild(c, B / 2, H * 0.22, B - 20, { frage: 'Los!', hinweis: this.api.tafel()?.hinweis }, null);
      this.vordergrund(c, dt);
    }
    steuern(dt, tasten) {
      const { B, H } = this.api.groesse();
      this.t += dt; this.sperre -= dt; this.unverwundbar -= dt; this.lahm -= dt;
      if (this.x === null) { this.x = B / 2; this.y = H - 90; }
      const achse = (plus, minus) => (plus.some((k) => tasten.has(k)) ? 1 : 0) - (minus.some((k) => tasten.has(k)) ? 1 : 0);
      const rx = achse(['ArrowRight', 'KeyD'], ['ArrowLeft', 'KeyA']), ry = achse(['ArrowDown', 'KeyS'], ['ArrowUp', 'KeyW']);
      const vorher = this.x;
      if (rx || ry || this.ziel || this.griff || this.halten || tasten.has('Space')) this.gesteuert = true;
      const g = this.griff;
      if (rx || ry) { this.ziel = null; this.x += rx * 480 * dt; this.y += ry * 480 * dt; }
      else if (g) { this.x += g.rx * 620 * dt; this.y += g.ry * 620 * dt; }
      else if (this.ziel) {
        this.x += klemme(this.ziel.x - this.x, -900 * dt, 900 * dt);
        this.y += klemme(this.ziel.y - this.y, -900 * dt, 900 * dt);
      }
      this.x = klemme(this.x, 30, B - 30); this.y = klemme(this.y, H * 0.3, H - 56);
      this.kipp += (klemme((this.x - vorher) / dt / 1500, -0.35, 0.35) - this.kipp) * Math.min(1, dt * 10);

      // Feuer nur, solange Finger, Maustaste oder Leertaste gedrückt sind: beim Lesen passiert nichts.
      if (this.sperre <= 0 && (this.halten || tasten.has('Space'))) {
        this.sperre = this.lahm > 0 ? 0.6 : 0.27 / (this.rate || 1);
        const rohre = this.waffe === 1 ? [0] : [-12, 12];
        // Auf Antwort-Aliens wirkt je Salve höchstens ein Treffer.
        const salve = {};
        for (const dx of rohre) this.schuesse.push({ x: this.x + dx, y: this.y - (this.funken.neon ? 30 : 40), vx: 0, salve });
      }
      for (const s of this.schuesse) { s.y -= 760 * dt; s.x += s.vx * dt; }
    }
    // Trefferfläche des eigenen Schiffs: schmaler Rumpf plus Flügel hinten (statt eines Kreises)
    trifft(x, y, r) {
      const dx = Math.abs(x - this.x), dy = y - this.y;
      const rechteck = (halb, oben, unten) => Math.hypot(Math.max(0, dx - halb), Math.max(0, oben - dy, dy - unten)) < r;
      return rechteck(7, -27, 18) || rechteck(22, 6, 18); // Flügelspitzen verzeihen
    }
    drohneStarten() {
      const { B } = this.api.groesse();
      const w = Math.random(), art = w < 0.55 ? 'stein' : w < 0.85 ? 'zickzack' : 'brocken';
      const x = 30 + Math.random() * (B - 60);
      this.drohnen.push({ art, x, x0: x, y: -40, t: Math.random() * 6, hp: DROHNEN[art].hp });
    }
    drohnenZug(dt, faktor = 1) {
      const { B, H } = this.api.groesse();
      for (const d of this.drohnen) {
        const typ = DROHNEN[d.art];
        d.t += dt; d.y += typ.v * faktor * dt;
        if (d.art === 'zickzack') d.x = klemme(d.x0 + Math.sin(d.t * 2.6) * 70, 24, B - 24);
        for (const s of this.schuesse) {
          if (s.weg || d.hp <= 0 || Math.hypot(s.x - d.x, s.y - d.y) > typ.r + 3) continue;
          const tot = (d.hp -= this.kraft || 1) <= 0.01;
          s.weg = !(tot && this.durchschlag);
          if (tot) { d.hp = 0; funken(this.funken, d.x, d.y, this.funken.neon ? ['#ffb13d', '#fff23d'] : ['#8fa9b1', '#ffe08a'], 12); this.api.punkte(typ.punkte); this.laden?.(0.01); }
        }
        if (d.hp > 0 && this.unverwundbar <= 0 && this.trifft(d.x, d.y, typ.r * 0.85)) {
          d.hp = 0; funken(this.funken, d.x, d.y, ['#ff7a62']); this.api.ton('falsch'); this.bestrafen('Treffer! Waffe schwächer', typ.schaden);
        }
      }
      this.drohnen = this.drohnen.filter((d) => d.hp > 0 && d.y < H + 50);
    }
    texteZug(dt) {
      for (const m of this.texte) { m.t -= dt; m.y -= 30 * dt; }
      this.texte = this.texte.filter((m) => m.t > 0);
    }
    maleTexte(c) {
      const { B } = this.api.groesse();
      for (const m of this.texte) { c.globalAlpha = Math.min(1, m.t * 2); schrift(c, m.text, klemme(m.x, 90, B - 90), m.y, 220, 22, m.farbe); }
      c.globalAlpha = 1;
    }
    maleSchuesse(c) {
      for (const s of this.schuesse) { kasten(c, '#ff7a62', s.x - 3, s.y - 12, 6, 24, 3); kasten(c, '#ffe08a', s.x - 1.5, s.y - 10, 3, 14, 1.5); }
    }
    vordergrund(c, dt) {
      const { B } = this.api.groesse();
      funkenZug(c, this.funken, dt);
      if (this.x !== null) {
        if (this.unverwundbar <= 0 || Math.floor(this.t * 10) % 2) schiff(c, this.x, this.y, this.t, this.kipp);
        for (let i = 0; i < this.schutz; i++) { c.strokeStyle = i ? '#a8ecf088' : '#a8ecf0'; c.lineWidth = 3; c.beginPath(); c.arc(this.x, this.y - 6, 46 + i * 8, 0, 7); c.stroke(); }
      }
      this.maleTexte(c);
      this.maleKnopf(c);
    }
  }

  // ---------- Weltraum-Jagd (Testvariante) ----------
  // Umriss der drei Gegner (grafik.js): halbe Breite, Höhe nach oben, Höhe nach unten
  const NEON = [['#ff3df2', '#a97bff'], ['#3df6ff', '#4dff9a'], ['#fff23d', '#ff9a3d']]; // Funkenfarbe je Gegner
  const UMRISS = [[34, 34, 35], [36, 26, 20], [35, 36, 30]];
  // Statt Antwort-Aliens fliegen kleine Raumschiffe mit fertigen Gleichungen: richtige abschießen, falsche ziehen lassen.
  const FLUGZEIT = { ruhig: 10, normal: 7.5, flott: 5.5 }; // Sekunden von oben nach unten

  function jaeger(c, g, t) {
    c.save(); c.translate(g.x, g.y);
    const [hell, dunkel] = ALIENS[g.farbe];
    form(c, '#ffe08a', () => { c.moveTo(-4, -14); c.quadraticCurveTo(0, -26 - Math.sin(t * 30) * 3, 4, -14); });
    form(c, dunkel, () => { c.moveTo(0, 20); c.lineTo(-27, -10); c.lineTo(-8, -7); c.lineTo(0, -17); c.lineTo(8, -7); c.lineTo(27, -10); });
    form(c, hell, () => { c.moveTo(0, 20); c.lineTo(-11, -4); c.lineTo(0, -15); c.lineTo(11, -4); });
    oval(c, '#041a20', 0, -1, 4, 6);
    if (g.blitz > 0) oval(c, '#ffffffaa', 0, 0, 22);
    // Gleichung als Fähnchen unter dem Schiff
    c.font = `800 19px ${SCHRIFT}`;
    const w = c.measureText(g.text).width + 18;
    kasten(c, '#041a20', -w / 2 - 2, 23, w + 4, 30, 9);
    kasten(c, '#eefafa', -w / 2, 25, w, 26, 7);
    schrift(c, g.text, 0, 38, w - 8, 19, '#041a20');
    c.restore();
  }

  class Jagd extends Weltraum {
    static anleitung(touch) {
      return `${touch ? 'Joystick fliegt, Knopf feuert.' : 'Klick oder Leertaste halten feuert.'} Nur richtige Rechnungen abschießen!`;
    }
    constructor(api) {
      super(api); this.schiffe = []; this.info = null; this.infoZeit = 0; this.takt = 0;
      this.schutz = 0; this.leben = this.max = 100; this.splitter = []; this.splitterZeit = 0; this.weh = 0;
      this.balken = 0; this.rate = 1; this.kraft = 1; this.bremse = 1; this.fenster = 2;
      this.funken.neon = true;
    }
    // Treffer und entwischte richtige Rechnungen kosten Leben; bei 0 ist Schluss.
    bestrafen(_, schaden = 20) {
      if (this.phase === 'aus') return;
      this.unverwundbar = 1; this.api.ton('falsch'); this.weh = 0.3;
      this.leben = Math.max(0, this.leben - schaden);
      this.meldung(`−${schaden}`, '#ff7a62');
      if (this.leben > 0) return;
      this.phase = 'aus'; this.rest = 1.3; this.halten = false;
      funken(this.funken, this.x, this.y, ['#ff4d6d', '#ffb13d'], 60);
    }
    optionen() { return 5; }
    neu(a) {
      // Je Aufgabe genau eine richtige Gleichung, davor 1 bis 4 falsche.
      const alle = a.optionen.filter((o) => !o.ok);
      const falsche = Array.from({ length: 1 + Math.floor(Math.random() * 4) }, (_, i) => alle[i % alle.length]).sort(() => Math.random() - 0.5);
      this.folge = [...falsche, a.optionen.find((o) => o.ok)].sort(() => Math.random() - 0.5)
        .map((o) => ({ ok: o.ok, wert: o.text, text: a.frage.replace('?', o.text) }));
      this.frage = a.frage; this.loesung = a.erklaerung;
      this.takt = this.runde++ ? 0.3 : 1.5;
      this.zeit = 0; this.phase = 'jagen';
    }
    starten({ ok, text, wert }) {
      const { B } = this.api.groesse(), feld = Math.min(B, 600);
      // Spur mit dem meisten Abstand zu den Schiffen, die noch oben sind
      const oben = this.schiffe.filter((g) => g.y < 200);
      const spuren = [0.18, 0.5, 0.82].map((s) => (B - feld) / 2 + feld * s).sort(() => Math.random() - 0.5);
      const frei = (x) => Math.min(999, ...oben.map((g) => Math.abs(g.x0 - x)));
      const x = spuren.sort((a, b) => frei(b) - frei(a))[0];
      this.schiffe.push({ ok, text, x, x0: x, y: -55, p: Math.random() * 6, farbe: Math.floor(Math.random() * 4), typ: (this.gegnerNr = ((this.gegnerNr ?? -1) + 1) % 3), wert, hp: 2, blitz: 0, weg: false, offen: true });
    }
    // Kleine Splitter: nicht abschießbar, nur ausweichen. Jeder kratzt ein wenig am Leben.
    splitterZug(dt) {
      const { B, H } = this.api.groesse();
      this.weh -= dt;
      if ((this.splitterZeit -= dt) <= 0) {
        this.splitterZeit = { ruhig: 0.55, normal: 0.4, flott: 0.3 }[this.api.tempo()];
        // Jeder dritte zielt ungefähr aufs Schiff, damit Stehenbleiben nicht sicher ist
        const gezielt = Math.random() < 0.34, x = gezielt ? klemme(this.x + Math.random() * 60 - 30, 8, B - 8) : 8 + Math.random() * (B - 16);
        this.splitter.push({ x, y: -12, vx: gezielt ? 0 : Math.random() * 60 - 30, v: 130 + Math.random() * 110, t: Math.random() * 6 });
      }
      for (const k of this.splitter) {
        k.x += k.vx * dt; k.y += k.v * this.bremse * dt; k.t += dt;
        if (this.trifft(k.x, k.y, 5)) {
          k.weg = true; this.weh = 0.15; this.leben = Math.max(0, this.leben - 3);
          funken(this.funken, k.x, k.y, ['#ff9a3d', '#ff4d6d'], 4);
          if (!this.leben) this.bestrafen(null, 0);
        }
      }
      this.splitter = this.splitter.filter((k) => !k.weg && k.y < H + 20);
    }
    merke() { this.info = this.api.tafel(); this.infoZeit = this.info.falsch ? 3.5 : 1.3; }
    urteil(ok, grund, wahl) {
      if (this.phase !== 'jagen') return false;
      this.api.antwort(ok, this.zeit, grund, wahl);
      this.merke();
      return true;
    }
    abschliessen(pause) {
      this.phase = 'ende'; this.rest = pause; this.folge = [];
      this.schiffe.forEach((g) => { g.offen = false; });
    }
    schritt(dt, tasten) {
      const { B, H } = this.api.groesse();
      if (this.phase === 'aus') {
        this.t += dt; this.texteZug(dt);
        if ((this.rest -= dt) <= 0) { this.phase = 'vorbei'; this.api.verloren(); }
        return;
      }
      if (this.phase === 'vorbei') return;
      this.steuern(dt, tasten);
      if ((this.nachschub -= dt) <= 0) { this.nachschub = 1.2; this.drohneStarten(); }
      // Die neutralen Gegner fliegen hier so viel schneller wie das gewählte Tempo.
      this.drohnenZug(dt, 10 / FLUGZEIT[this.api.tempo()] * 1.2 * this.bremse);
      this.splitterZug(dt);
      if (this.phase === 'aus') return;
      this.infoZeit -= dt;
      if (this.phase === 'jagen' && this.folge.length && (this.takt -= dt) <= 0) { this.takt = 1.1; this.starten(this.folge.shift()); }

      for (const g of this.schiffe) {
        g.y += (H + 40) / FLUGZEIT[this.api.tempo()] * this.bremse * dt;
        g.x = klemme(g.x0 + Math.sin(this.t * 1.4 + g.p) * 26, 50, B - 50);
        g.blitz -= dt;
        if (g.ok && g.offen) this.zeit += dt;
        for (const s of this.schuesse) {
          const [halb, oben, unten] = UMRISS[g.typ];
          // s.y ist die Mitte des Schusses, er ragt 12 nach oben und unten
          if (s.weg || g.weg || Math.abs(s.x - g.x) > halb + 2 || s.y - 12 > g.y + unten || s.y + 12 < g.y - oben) continue;
          s.weg = true;
          if (s.salve.getroffen) continue;
          s.salve.getroffen = true; g.blitz = 0.1;
          if ((g.hp -= this.kraft) > 0.01) continue;
          g.weg = true;
          funken(this.funken, g.x, g.y, NEON[g.typ], g.ok ? 34 : 16);
          if (!g.offen) { this.api.punkte(10); continue; }
          if (g.ok) {
            if (this.urteil(true)) this.laden(0.25);
            else { // nach einem Fehler selbst gefunden: jetzt darf die Lösung erscheinen
              this.api.punkte(30);
              this.info = { frage: this.loesung, hinweis: 'Jetzt hast du sie!' }; this.infoZeit = 2;
            }
            // Richtige gefunden: die falschen dazu lösen sich auf
            for (const q of this.schiffe) if (q !== g) { q.weg = true; funken(this.funken, q.x, q.y, NEON[q.typ], 12); }
            this.abschliessen(0.5);
          } else {
            this.laden(-0.25); this.meldung('Balken sinkt', '#ff7a62');
            if (this.urteil(false, 'Die war falsch!', g.wert)) {
              // Lösung noch nicht zeigen, sonst muss man nicht mehr rechnen
              this.info = { frage: this.frage, hinweis: 'Die war falsch. Rechne nochmal!', falsch: true };
              this.infoZeit = 2.5;
            }
            this.phase = 'nachholen'; // die richtige kommt noch
          }
        }
        // Richtige Rechnung entwischt
        if (g.ok && g.offen && !g.weg && g.y > H + 20) {
          this.urteil(false, 'Entwischt!');
          this.abschliessen(1.5);
          this.bestrafen();
        }
      }
      if (this.phase === 'nachholen') {
        if (this.folge.length && (this.takt -= dt) <= 0) { this.takt = 1.1; this.starten(this.folge.shift()); }
        const r = this.schiffe.find((g) => g.ok && g.offen);
        if (r && !r.weg && r.y > H + 20) {
          this.info = { frage: this.loesung, hinweis: 'Entwischt!', falsch: true }; this.infoZeit = 2.5;
          this.abschliessen(0.5); this.bestrafen();
        }
      }
      this.schiffe = this.schiffe.filter((g) => !g.weg && g.y < H + 60);
      this.schuesse = this.schuesse.filter((s) => !s.weg && s.y > -30);
      if (this.phase === 'ende' && (this.rest -= dt) <= 0) { this.phase = 'fertig'; this.api.fertig(); }
      this.texteZug(dt);
    }
    male(c, dt) {
      const { B, H } = this.api.groesse();
      weltraum(c, B, H, ruhigeAnsicht() ? 0 : this.t);
      this.maleSchuesse(c);
      for (const d of this.drohnen) drohne(c, d);
      for (const g of this.schiffe) jaeger(c, g, this.t);
      if (this.infoZeit > 0) schild(c, B / 2, SCHILD / 2 + 44, B - 20, this.info, null);
      else if (this.runde === 1 && this.t < 4) schild(c, B / 2, H * 0.3, B - 20, { frage: 'Los!', hinweis: Jagd.anleitung(this.api.touch) }, null);
      if (this.phase === 'aus' || this.phase === 'vorbei') { funkenZug(c, this.funken, dt); this.maleTexte(c); }
      else this.vordergrund(c, dt);
      // Skill-Balken und Schildstufen oben links
      kasten(c, '#041a20cc', 8, 8, 196, 30, 10);
      kasten(c, '#ffffff25', 16, 17, 120, 12, 6);
      if (this.balken > 0) kasten(c, '#ffe08a', 16, 17, Math.max(12, 120 * this.balken), 12, 6);
      for (let i = 0; i < 2; i++) {
        const x = 156 + i * 24;
        form(c, i < this.schutz ? '#a8ecf0' : '#ffffff25', () => { c.moveTo(x - 9, 14); c.lineTo(x + 9, 14); c.lineTo(x + 9, 23); c.quadraticCurveTo(x + 7, 30, x, 33); c.quadraticCurveTo(x - 7, 30, x - 9, 23); });
      }
    }
  }

  // ---------- Eisturm ----------

  const STUFE = 158, FALL = 2100, SPRUNG = 930, LAUF = 360;
  const FLUTZEIT = { ruhig: 20, normal: 13, flott: 8 }; // Sekunden, bis das Wasser beim Pinguin ist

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
      this.wuchs = 1; this.wuchsX = 0; this.flut = 0; this.anzahl = 0;
    }
    optionen() { return 3; }
    // x läuft von 0 bis 1 über das Spielfeld, y zählt nach oben; so übersteht das Spiel jede Größenänderung.
    feld() { const { B } = this.api.groesse(), b = Math.min(B - 28, 540); return { b, x0: (B - b) / 2 }; }
    neu(a) {
      this.platten = a.optionen.map((o, i) => ({ ...o, x: (i + 0.5) / 3 }));
      // Die erste Aufgabe bekommt mehr Zeit zum Ankommen.
      this.limit = FLUTZEIT[this.api.tempo()] * (this.anzahl++ ? 1 : 1.5);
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
    bildY(y) { const { H } = this.api.groesse(); return H - klemme(H * 0.24, 112, 190) - (y - this.kamera); }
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
      // Wasser hat den Boden erreicht: zählt wie ein falscher Sprung.
      if (this.phase === 'springen' && this.zeit >= this.limit && this.boden) this.gelandet(null, (this.stufe + 1) * STUFE);
      const stand = this.phase === 'springen' ? Math.min(1, this.zeit / this.limit) : 0;
      this.flut += (stand - this.flut) * Math.min(1, dt * (stand ? 12 : 2.5));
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
      if (p?.ok) {
        this.platten.filter((q) => q !== p).forEach((q) => faellt(q, oben));
        this.platten = []; this.stufe++; this.wuchs = 0; this.wuchsX = p.x; this.y = oben; this.vy = 0;
        this.rest = 0.7;
        const f = this.feld(); funken(this.funken, f.x0 + p.x * f.b, this.bildY(oben), ['#ffffff', '#ffe08a', '#c9f3f5']);
      } else {
        // Platte bricht, der Boden darunter auch: eine Stufe tiefer. Die richtige bleibt zum Anschauen hängen.
        this.platten.filter((q) => !q.ok).forEach((q) => faellt(q, oben));
        this.platten = this.platten.filter((q) => q.ok).map((q) => ({ ...q, hoehe: oben }));
        if (this.stufe > 0) { faellt({ x: 0.5, ganz: true }, this.stufe * STUFE); this.stufe--; this.wuchs = 1; }
        this.rest = 4.2;
      }
      this.api.antwort(!!p?.ok, this.zeit, p ? '' : 'Das Wasser war schneller!', p?.text);
      this.api.hoehe?.(this.stufe);
    }
    wasser(c, B, H) {
      const boden = this.bildY(this.stufe * STUFE);
      const y = H + 16 - (H + 16 - (boden - 22)) * this.flut;
      const t = ruhigeAnsicht() ? 0 : this.t;
      const welle = (farbe, hub, v) => form(c, farbe, () => {
        c.moveTo(0, H);
        for (let x = 0; x <= B + 20; x += 20) c.lineTo(x, y + hub + Math.sin(x / 34 + t * v) * 6);
        c.lineTo(B, H);
      });
      welle('#1f8fd0b0', 0, 2.4); welle('#0b5f9ac0', 14, -3.1);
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
      this.wasser(c, B, H);
      const reihe = this.platten[0]?.hoehe ?? (this.stufe + 1) * STUFE;
      const rest = this.phase === 'springen' ? Math.max(0, 1 - this.zeit / this.limit) : null;
      schild(c, B / 2, Math.max(SCHILD / 2 + 6, this.bildY(reihe) - 118 - SCHILD / 2), B - 20, this.api.tafel(), rest);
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
    jagd(c, B, H) {
      weltraum(c, B, H, 0);
      [['3² = 9', 0.2, 0.22, 2], ['2³ = 6', 0.52, 0.4, 0], ['5² = 10', 0.82, 0.18, 1]].forEach(([text, x, y, farbe]) =>
        jaeger(c, { text, x: B * x, y: H * y, farbe, blitz: 0 }, 0));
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

  const kit = { klemme, form, oval, kasten, schrift, funken, funkenZug, schild, SCHILD, eishoehle, turm, platte, pinguin, ruhigeAnsicht };
  root.Spiele = { weltraum: Weltraum, jagd: Jagd, turm: Turm, bilder, kit };
})(globalThis);
