// Weltraum-Jagd (Regeln) und gemeinsame Helfer. Jedes Spiel bekommt eine Aufgabe über neu(aufgabe) und meldet über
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

  // ---------- Raumschiff: Steuern, Schießen und neutrale Gegner (Grundlage der Weltraum-Jagd) ----------

  // Neutrale Gegner: ohne Aufgabe, nur zwischen den Aufgaben.
  const DROHNEN = {
    stein: { r: 21, hp: 1, v: 115, punkte: 10, schaden: 18 },
    zickzack: { r: 19, hp: 1, v: 135, punkte: 20, schaden: 15 },
    brocken: { r: 32, hp: 4, v: 75, punkte: 40, schaden: 32 },
  };

  class Raumschiff {
    constructor(api) {
      this.api = api; this.x = null; this.y = null; this.ziel = null; this.griff = null; this.halten = false;
      this.schuesse = []; this.drohnen = []; this.funken = []; this.texte = [];
      this.t = 0; this.sperre = 0; this.phase = 'warten'; this.kipp = 0;
      this.waffe = 1; this.unverwundbar = 0; this.nachschub = 0; this.runde = 0;
    }
    // Handy: links der Joystick, rechts unten der Feuerknopf.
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
    // Der Joystick sitzt fest links unten; je weiter ausgelenkt, desto schneller.
    stickMitte() { return { x: 72, y: this.api.groesse().H - 76 }; }
    lenke(x, y) {
      const m = this.stickMitte(), dx = x - m.x, dy = y - m.y, l = Math.hypot(dx, dy) || 1;
      const kraft = klemme((l - 4) / 32, 0, 1);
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
    taste() {}
    meldung(text, farbe = '#ffe08a') { this.texte.push({ text, farbe, t: 1.4, x: this.x, y: this.y - 60 }); }
    steuern(dt, tasten) {
      const { B, H } = this.api.groesse();
      this.t += dt; this.sperre -= dt; this.unverwundbar -= dt;
      if (this.x === null) { this.x = B / 2; this.y = H - 90; }
      const achse = (plus, minus) => (plus.some((k) => tasten.has(k)) ? 1 : 0) - (minus.some((k) => tasten.has(k)) ? 1 : 0);
      const rx = achse(['ArrowRight', 'KeyD'], ['ArrowLeft', 'KeyA']), ry = achse(['ArrowDown', 'KeyS'], ['ArrowUp', 'KeyW']);
      const vorher = this.x;
      if (rx || ry || this.ziel || this.griff || this.halten || tasten.has('Space')) this.gesteuert = true;
      const g = this.griff;
      if (rx || ry) { this.ziel = null; this.x += rx * 480 * dt; this.y += ry * 480 * dt; }
      else if (g) { this.x += g.rx * 390 * dt; this.y += g.ry * 390 * dt; }
      else if (this.ziel) {
        this.x += klemme(this.ziel.x - this.x, -900 * dt, 900 * dt);
        this.y += klemme(this.ziel.y - this.y, -900 * dt, 900 * dt);
      }
      // Beim Endgegner bleibt Abstand nach oben, sonst hängt man direkt in der Schusslinie
      const oben = this.boss ? Math.min(this.boss.y + 190, H - 130) : H * 0.3;
      this.x = klemme(this.x, 30, B - 30); this.y = klemme(this.y, Math.max(H * 0.3, oben), H - 56);
      this.kipp += (klemme((this.x - vorher) / dt / 1500, -0.35, 0.35) - this.kipp) * Math.min(1, dt * 10);

      // Feuer nur, solange Finger, Maustaste oder Leertaste gedrückt sind: beim Lesen passiert nichts.
      const drueckt = this.halten || tasten.has('Space');
      if (!drueckt) this.feuerSperre = false;
      if (this.sperre <= 0 && drueckt && !this.feuerSperre) {
        this.sperre = 0.27 / (this.rate || 1);
        const rohre = this.waffe === 1 ? [0] : [-12, 12];
        // Auf Antwort-Aliens wirkt je Salve höchstens ein Treffer.
        const salve = {};
        for (const dx of rohre) this.schuesse.push({ x: this.x + dx, y: this.y - 30, vx: 0, salve });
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
          if (tot) { d.hp = 0; funken(this.funken, d.x, d.y, ['#ffb13d', '#fff23d'], 12); this.api.punkte(typ.punkte); this.laden?.(0.01); }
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
  }

  // ---------- Weltraum-Jagd ----------
  // Umriss der drei Gegner (grafik.js): halbe Breite, Höhe nach oben, Höhe nach unten
  const NEON = [['#ff3df2', '#a97bff'], ['#3df6ff', '#4dff9a'], ['#fff23d', '#ff9a3d']]; // Funkenfarbe je Gegner
  const UMRISS = [[34, 34, 35], [36, 26, 20], [35, 36, 30]];
  // Kleine Raumschiffe mit fertigen Gleichungen: richtige abschießen, falsche ziehen lassen.
  const FLUGZEIT = { ruhig: 10, normal: 7.5, flott: 5.5 }; // Sekunden von oben nach unten

  class Jagd extends Raumschiff {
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
      this.schiffe.push({ ok, text, x, x0: x, y: -55, p: Math.random() * 6, typ: (this.gegnerNr = ((this.gegnerNr ?? -1) + 1) % 3), wert, hp: 2, blitz: 0, weg: false, offen: true });
    }
    // Kleine Splitter: nicht abschießbar, nur ausweichen. Jeder kratzt ein wenig am Leben.
    splitterZug(dt, boss) {
      const { B, H } = this.api.groesse();
      this.weh -= dt;
      if ((this.splitterZeit -= dt) <= 0) {
        this.splitterZeit = { ruhig: 0.55, normal: 0.4, flott: 0.3 }[this.api.tempo()] * (boss ? 2.2 : 1);
        // Jeder dritte zielt ungefähr aufs Schiff, damit Stehenbleiben nicht sicher ist
        const gezielt = !boss && Math.random() < 0.34, x = gezielt ? klemme(this.x + Math.random() * 60 - 30, 8, B - 8) : 8 + Math.random() * (B - 16);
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
  }

  // ---------- Eisturm: gemeinsame Zeichnungen für den Turbo ----------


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

  // Titelbilder für die Startseite
  const bilder = {}; // jagd und turbo tragen sich in neon.js und turbo.js ein

  const kit = { klemme, form, oval, kasten, schrift, funken, funkenZug, schild, SCHILD, eishoehle, turm, platte, pinguin, ruhigeAnsicht };
  root.Spiele = { jagd: Jagd, bilder, kit };
})(globalThis);
