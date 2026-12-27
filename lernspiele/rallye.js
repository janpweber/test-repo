// Reihen-Rallye: Straße in die Tiefe. Eine 1×1-Reihe (1 bis 20) so schnell wie möglich:
// mit links/rechts die Spur wechseln, mit Turbo durch das Ergebnis rasen. Jeder Fehler kostet gleich viel Zeit.
// Je schwerer die Reihe, desto abenteuerlicher die Welt.
(function (root) {
  'use strict';
  const { klemme, form, oval, kasten, schrift } = root.Spiele.kit;

  const ANFAHRT = { normal: 5, turbo: 0.8 }; // Sekunden vom Schild bis zum Auto
  const STRAFE = 1.5; // Sekunden: Crash, Öl und Matsch kosten exakt gleich viel
  const START = 3;    // Countdown
  const GELB = '#ffd166', DUNKEL = '#14202a', HELL = '#fff4e0', ROT = '#e5484d';
  const sek = (t) => `${t.toFixed(1).replace('.', ',')} s`;
  const ARTEN = ['crash', 'oel', 'matsch'];

  // Schwierigkeit: 2–12 nach Fehlerquoten aus Schulstudien (6 bis 9 und 12 am schwersten), 13–20 geschätzt
  const STUFEN = [[2, 5, 10, 11, 20], [3, 4, 15], [6, 9, 12], [7, 8, 14, 16], [13, 17, 18, 19]];
  const WELTEN = [
    { name: 'Blumenwiese', himmel: ['#4cb8ff', '#d4f3ff'], fern: '#8fd0a0', nah: '#5fb566', boden: ['#62bd52', '#56ad47'], strasse: ['#656d78', '#5d6570'], rand: ['#ffffff', '#e5484d'], deko: ['baum', 'blume', 'baum', 'blume'] },
    { name: 'Wüstenschlucht', himmel: ['#ff8a4c', '#ffe0a3'], fern: '#c9683f', nah: '#a94e31', boden: ['#e9b566', '#dfa955'], strasse: ['#7a6258', '#725a51'], rand: ['#fff1c9', '#8a3b22'], deko: ['kaktus', 'fels', 'kaktus', 'schaedel'] },
    { name: 'Dschungel-Tempel', himmel: ['#0f6b5c', '#b9e8a0'], fern: '#1f7a55', nah: '#14573d', boden: ['#1f6b36', '#195c2e'], strasse: ['#8a7a5c', '#807053'], rand: ['#d8c98f', '#3f5a2a'], deko: ['palme', 'saeule', 'palme', 'farn'] },
    { name: 'Eisgipfel bei Nacht', himmel: ['#070b2b', '#2c4a86'], fern: '#5b78b8', nah: '#32497f', boden: ['#dcecff', '#c8defa'], strasse: ['#4a6284', '#435a7a'], rand: ['#8ff0ff', '#2a62b8'], deko: ['tanne', 'kristall', 'tanne', 'schneemann'] },
    { name: 'Vulkanland', himmel: ['#160409', '#a3240f'], fern: '#4a1410', nah: '#260a0a', boden: ['#2b1512', '#22100e'], strasse: ['#3b3438', '#342e32'], rand: ['#ffb02e', '#e0300a'], deko: ['lavastein', 'fackel', 'lavastein', 'knochenbaum'] },
  ];
  const stufe = (reihe) => Math.max(0, STUFEN.findIndex((s) => s.includes(reihe)));

  function vieleck(c, farbe, punkte) {
    c.fillStyle = farbe; c.beginPath();
    punkte.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath(); c.fill();
  }

  // Himmel mit allem, was weit weg steht (bis zum Horizont h)
  function himmel(c, nr, B, h, t) {
    const w = WELTEN[nr], g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, w.himmel[0]); g.addColorStop(1, w.himmel[1]);
    c.fillStyle = g; c.fillRect(0, 0, B, h);
    if (nr === 0) {
      oval(c, '#fff3a055', B * 0.8, h * 0.5, 46, 46); oval(c, '#ffe566', B * 0.8, h * 0.5, 28, 28);
      for (let i = 0; i < 3; i++) { const x = (i * 190 + t * 9) % (B + 120) - 60, y = h * 0.28 + i * 22; for (const [dx, r] of [[-22, 14], [0, 20], [22, 13]]) oval(c, '#ffffffe0', x + dx, y, r, r * 0.8); }
    } else if (nr === 1) {
      oval(c, '#fff0b060', B * 0.5, h - 30, 90, 90); oval(c, '#fff2c0', B * 0.5, h - 30, 52, 52);
    } else if (nr === 3) {
      for (let i = 0; i < 50; i++) oval(c, '#ffffff', (i * 97) % B, (i * 53) % (h - 50), i % 7 ? 1 : 2, i % 7 ? 1 : 2);
      for (const [farbe, yy, v] of [['#4dffb455', 0.42, 0.7], ['#8a7bff44', 0.56, -0.5]]) {
        c.strokeStyle = farbe; c.lineWidth = 22; c.beginPath();
        for (let x = -20; x <= B + 20; x += 20) c.lineTo(x, h * yy + Math.sin(x / 60 + t * v) * 18);
        c.stroke();
      }
    } else if (nr === 4) {
      for (let i = 0; i < 6; i++) { const u = (t * 0.25 + i / 6) % 1; oval(c, `rgba(60,40,45,${0.8 - u * 0.7})`, B * 0.72 + u * 60, h - 105 - u * 80, 16 + u * 30, 14 + u * 22); }
    }
    // Zwei Bergketten
    const kette = (farbe, hoch, breit, versatz, spitz) => {
      const p = [[0, h]];
      for (let x = -versatz, i = 0; x < B + breit; x += breit, i++) {
        const y = h - hoch * (0.65 + ((i * 37) % 10) / 28);
        if (spitz) p.push([x, y + hoch * 0.45], [x + breit / 2, y], [x + breit, y + hoch * 0.45]);
        else if (nr === 1) p.push([x, h - 8], [x + breit * 0.18, y], [x + breit * 0.7, y], [x + breit * 0.85, h - 8]);
        else p.push([x, h - hoch * 0.25], [x + breit * 0.3, y], [x + breit * 0.7, y + 6]);
      }
      p.push([B, h]); vieleck(c, farbe, p);
    };
    kette(w.fern, 70, 120, 30, nr >= 3);
    if (nr === 3) for (let x = -30, i = 0; x < B + 120; x += 120, i++) { const y = h - 70 * (0.65 + ((i * 37) % 10) / 28); vieleck(c, '#eef6ff', [[x + 60, y], [x + 42, y + 11], [x + 54, y + 9], [x + 62, y + 15], [x + 78, y + 10]]); }
    if (nr === 2) { for (let i = 0; i < 4; i++) kasten(c, i % 2 ? '#8d9a6a' : '#9dab78', B * 0.18 - 44 + i * 11, h - 22 - i * 17, 88 - i * 22, 18, 2); kasten(c, '#14301f', B * 0.18 - 6, h - 66, 12, 12, 2); }
    if (nr === 4) {
      vieleck(c, '#1c0807', [[B * 0.45, h], [B * 0.66, h - 100], [B * 0.78, h - 100], [B * 0.99, h]]);
      vieleck(c, '#ff6a1a', [[B * 0.66, h - 100], [B * 0.78, h - 100], [B * 0.75, h - 84], [B * 0.73, h - 50], [B * 0.71, h - 86], [B * 0.69, h - 70]]);
      for (let i = 0; i < 8; i++) { const u = (t * 0.7 + i * 0.13) % 1; oval(c, '#ffb02e', B * 0.72 + (i - 4) * u * 22, h - 100 - Math.sin(u * 3.14) * (40 + i * 5), 3, 3); }
    }
    kette(w.nah, 34, 90, 10, false);
  }

  // Ein Ding am Straßenrand; (x, y) ist sein Fußpunkt
  function deko(c, art, x, y, g, t) {
    c.save(); c.translate(x, y); c.scale(g, g);
    oval(c, '#00000030', 0, 0, 22, 6);
    if (art === 'baum') { kasten(c, '#7a4f2c', -5, -30, 10, 30, 3); oval(c, '#2f8a3a', 0, -44, 24, 22); oval(c, '#45a94c', -8, -52, 14, 12); oval(c, '#e5484d', 9, -42, 4, 4); }
    else if (art === 'blume') for (const [dx, f] of [[-14, '#ff6fa8'], [2, '#ffd166'], [16, '#ffffff']]) { kasten(c, '#2f7a30', dx - 1, -18, 3, 18, 1); oval(c, f, dx, -20, 7, 7); oval(c, '#ffb000', dx, -20, 3, 3); }
    else if (art === 'kaktus') { kasten(c, '#2e8b57', -7, -58, 14, 58, 7); kasten(c, '#2e8b57', -22, -42, 10, 22, 5); kasten(c, '#2e8b57', -20, -28, 16, 9, 4); kasten(c, '#2e8b57', 12, -50, 10, 24, 5); kasten(c, '#2e8b57', 4, -33, 16, 9, 4); }
    else if (art === 'fels') { vieleck(c, '#9c4a2e', [[-24, 0], [-18, -26], [-4, -38], [14, -28], [24, 0]]); vieleck(c, '#c0663f', [[-18, -26], [-4, -38], [0, -14], [-12, -10]]); }
    else if (art === 'schaedel') { oval(c, '#fbf3dd', 0, -12, 13, 11); kasten(c, '#fbf3dd', -7, -6, 14, 8, 2); oval(c, '#3a2418', -5, -12, 3, 4); oval(c, '#3a2418', 5, -12, 3, 4); vieleck(c, '#e8dcc0', [[-12, -16], [-28, -28], [-10, -22]]); vieleck(c, '#e8dcc0', [[12, -16], [28, -28], [10, -22]]); }
    else if (art === 'palme') { c.strokeStyle = '#8a5a30'; c.lineWidth = 9; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(10, -34, 2, -66); c.stroke(); for (const [dx, dy] of [[-32, -52], [-26, -80], [2, -90], [32, -78], [34, -52]]) { c.strokeStyle = '#1fa34a'; c.lineWidth = 8; c.beginPath(); c.moveTo(2, -66); c.quadraticCurveTo(dx * 0.6, dy - 10, dx, dy); c.stroke(); } }
    else if (art === 'saeule') { kasten(c, '#a9a58a', -11, -54, 22, 54, 3); kasten(c, '#c2bea2', -16, -64, 32, 12, 3); kasten(c, '#3f7a35', -11, -40, 22, 7, 3); oval(c, '#ffd166', 0, -24, 5, 5); }
    else if (art === 'farn') for (let i = -3; i <= 3; i++) { c.strokeStyle = i % 2 ? '#35b055' : '#2a9446'; c.lineWidth = 6; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(i * 8, -34, i * 13, -14 + Math.abs(i) * 2); c.stroke(); }
    else if (art === 'tanne') { kasten(c, '#5a3a28', -4, -12, 8, 12, 2); for (let i = 0; i < 3; i++) { vieleck(c, '#1d5c5a', [[-24 + i * 5, -10 - i * 18], [0, -40 - i * 18], [24 - i * 5, -10 - i * 18]]); vieleck(c, '#eef8ff', [[-9 + i * 2, -29 - i * 18], [0, -40 - i * 18], [9 - i * 2, -29 - i * 18]]); } }
    else if (art === 'kristall') { vieleck(c, '#6fd8ff', [[-18, 0], [-12, -34], [-3, 0]]); vieleck(c, '#b6f0ff', [[-8, 0], [2, -52], [12, 0]]); vieleck(c, '#4fb4f0', [[6, 0], [16, -28], [20, 0]]); }
    else if (art === 'schneemann') { oval(c, '#ffffff', 0, -14, 17, 15); oval(c, '#ffffff', 0, -36, 12, 11); oval(c, '#14202a', -4, -39, 2, 2); oval(c, '#14202a', 4, -39, 2, 2); vieleck(c, '#ff7a2a', [[0, -36], [14, -33], [0, -32]]); kasten(c, '#e5484d', -11, -28, 22, 5, 2); }
    else if (art === 'lavastein') { oval(c, '#ff5a1f66', 0, -2, 30, 10); vieleck(c, '#140b0b', [[-24, 0], [-16, -30], [2, -42], [18, -24], [24, 0]]); c.strokeStyle = '#ff7a1a'; c.lineWidth = 3; c.beginPath(); c.moveTo(-8, -28); c.lineTo(0, -16); c.lineTo(-4, -2); c.moveTo(0, -16); c.lineTo(14, -12); c.stroke(); }
    else if (art === 'fackel') { kasten(c, '#5a5054', -5, -44, 10, 44, 3); kasten(c, '#2a2226', -11, -50, 22, 9, 3); const f = Math.sin(t * 14 + x) * 3; vieleck(c, '#ff5a1f', [[-10, -50], [f, -84], [10, -50]]); vieleck(c, '#ffd166', [[-5, -50], [-f, -68], [5, -50]]); }
    else { c.strokeStyle = '#0d0506'; c.lineWidth = 7; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -44); c.lineTo(-18, -66); c.moveTo(0, -36); c.lineTo(20, -56); c.moveTo(-8, -54); c.lineTo(-6, -74); c.stroke(); }
    c.restore();
  }

  // Boden, Straße in die Tiefe und der Rand. rollen = gefahrene Strecke in Pixeln
  function landschaft(c, nr, B, H, hor, halb, rollen, t) {
    const w = WELTEN[nr], cx = B / 2, tief = H - hor, phase = rollen / 620;
    himmel(c, nr, B, hor, t);
    c.fillStyle = w.boden[0]; c.fillRect(0, hor, B, tief);
    // Streifen, die zum Auto hin größer werden
    const N = 16, yBei = (u) => hor + tief * u * u;
    const band = (farbe, y0, y1, l, r) => vieleck(c, farbe, [[cx + l * halb(y0), y0], [cx + r * halb(y0), y0], [cx + r * halb(y1), y1], [cx + l * halb(y1), y1]]);
    for (let i = 0; i < N; i++) {
      const u0 = (i / N + phase) % 1, y0 = yBei(u0), y1 = yBei(Math.min(1, u0 + 1 / N));
      if (i % 2) { c.fillStyle = w.boden[1]; c.fillRect(0, y0, B, y1 - y0); }
    }
    if (nr === 4) for (const s of [-1, 1]) { // Lavaströme
      const x = (y, a) => cx + s * (halb(y) * a);
      vieleck(c, '#ff5a1f', [[x(hor, 1.45), hor], [x(hor, 1.8), hor], [x(H, 1.75), H], [x(H, 1.3), H]]);
      for (let i = 0; i < 7; i++) { const u = (i / 7 + phase * 0.6) % 1, y = yBei(u); oval(c, '#ffd166', x(y, 1.53), y, 3 + u * 10, 2 + u * 4); }
    }
    band(w.strasse[0], hor, H, -1, 1);
    for (let i = 0; i < N; i++) {
      const u0 = (i / N + phase) % 1, y0 = yBei(u0), y1 = yBei(Math.min(1, u0 + 1 / N));
      if (i % 2) band(w.strasse[1], y0, y1, -1, 1);
      for (const s of [-1, 1]) band(w.rand[i % 2], y0, y1, s * 1, s * 1.09);
      if (i % 2) for (const l of [-1 / 3, 1 / 3]) band('#ffffffcc', y0, y1, l - 0.018, l + 0.018);
    }
    // Dinge am Rand, von hinten nach vorne
    const dinge = [];
    for (let i = 0; i < 12; i++) dinge.push({ i, u: (i / 12 + phase * 0.5) % 1 });
    dinge.sort((a, b) => a.u - b.u).forEach(({ i, u }) => {
      const y = yBei(u), s = i % 2 ? 1 : -1, g = 0.25 + u * u * 1.35;
      deko(c, w.deko[Math.floor(i / 2) % w.deko.length], cx + s * (halb(y) * 1.12 + 22 * g + (i % 3) * 8 * g), y, g, t);
    });
    if (nr === 3) for (let i = 0; i < 40; i++) oval(c, '#ffffffd0', (i * 83 + Math.sin(t + i) * 20 + B) % B, (i * 131 + t * (30 + i % 5 * 12)) % H, 2, 2);
    if (nr === 4) for (let i = 0; i < 24; i++) oval(c, i % 3 ? '#ff8c2a' : '#ffd166', (i * 71 + Math.sin(t * 2 + i) * 14 + B) % B, H - (i * 137 + t * (40 + i % 4 * 18)) % H, 2.5, 2.5);
  }

  // Eigenes Auto von hinten
  function auto(c, x, y, farbe, dreh = 0, gross = 1) {
    c.save(); c.translate(x, y); c.rotate(dreh); c.scale(gross, gross);
    oval(c, '#00000055', 0, 34, 50, 10);
    for (const a of [-47, 29]) { kasten(c, '#14141a', a, 2, 18, 32, 6); kasten(c, '#3a3a44', a + 4, 8, 10, 4, 2); }
    vieleck(c, farbe, [[-30, -2], [-21, -32], [21, -32], [30, -2]]);
    vieleck(c, '#1c2b45', [[-24, -3], [-17, -27], [17, -27], [24, -3]]);
    vieleck(c, '#bfe8ff99', [[-16, -7], [-11, -24], [-3, -24], [-9, -7]]);
    kasten(c, farbe, -38, -6, 76, 32, 11);
    kasten(c, '#ffffff38', -34, -4, 68, 8, 4);
    kasten(c, '#ffffffd0', -5, -6, 10, 32, 1);
    kasten(c, '#14141a', -30, -13, 5, 10, 1); kasten(c, '#14141a', 25, -13, 5, 10, 1);
    kasten(c, '#22222b', -42, -18, 84, 8, 3);
    for (const a of [-32, 18]) { kasten(c, '#ff2d3d', a, 8, 14, 8, 3); kasten(c, '#ffb3b8', a + 2, 9, 5, 3, 1); }
    kasten(c, '#22222b', -26, 21, 52, 8, 3); oval(c, '#777', -14, 25, 4, 3); oval(c, '#777', 14, 25, 4, 3);
    c.restore();
  }

  class Rallye {
    static anleitung(touch) {
      return touch ? 'Tipp ein Schild an oder lenke + TURBO!' : 'Schild anklicken oder Pfeile + Leertaste.';
    }
    constructor(api) {
      this.api = api;
      this.zeit = 0; this.countdown = START; this.spur = 1; this.x = 1; this.gewaehlt = false; this.welt = stufe(api.reihe());
      this.aufgabe = null; this.weg = 0; this.rollen = 0; this.sprung = 0; this.strafe = null;
      this.serie = 0; this.verlauf = []; this.nr = 0; this.t = 0; this.fehlerZahl = 0;
    }
    optionen() { return 3; }
    neu(a) { this.aufgabe = a; this.nr++; this.weg = 0; this.gewaehlt = false; }

    masse() {
      const { B, H } = this.api.groesse(), W = Math.min(B, 520), hor = Math.round(klemme(H * 0.29, 150, 210)), autoY = H - 126;
      const halb = (y) => W * (0.23 + 0.21 * (y - hor) / (autoY - hor)); // halbe Straßenbreite auf Höhe y
      return { B, H, W, hor, halb, autoY, tasteY: H - 70, x: (i, y = autoY) => B / 2 + (i - 1) * halb(y) * 2 / 3 };
    }

    lenke(richtung) {
      if (!this.strafe) this.spur = klemme(this.spur + richtung, 0, 2);
    }
    gib() { // Turbo: in der jetzigen Spur durch das Ergebnis rasen
      if (!this.strafe && this.countdown <= 0 && this.aufgabe) this.gewaehlt = true;
    }
    // Wo die Hindernisse gerade stehen
    brettY(m) { return m.hor + 48 + Math.pow(Math.min(1, this.weg), 1.25) * (m.autoY - 44 - (m.hor + 48)); }
    zeiger(art, x, y) {
      if (art !== 'runter') return;
      const m = this.masse(), { B, W } = m;
      if (y < m.tasteY - 10) { // direkt auf ein Schild getippt: hinlenken und durchfahren
        if (this.strafe || this.countdown > 0 || !this.aufgabe) return;
        const by = this.brettY(m), bahn = m.halb(by) * 2 / 3, spur = Math.round((x - B / 2) / bahn) + 1;
        if (spur >= 0 && spur <= 2 && Math.abs(y - by) <= bahn * 0.33 + 24) { this.spur = spur; this.gib(); }
        return;
      }
      const teil = Math.floor((x - (B - W) / 2) / (W / 3));
      if (teil <= 0) this.lenke(-1); else if (teil >= 2) this.lenke(1); else this.gib();
    }
    taste(code, runter) {
      if (!runter) return;
      if (code === 'ArrowLeft' || code === 'KeyA') this.lenke(-1);
      else if (code === 'ArrowRight' || code === 'KeyD') this.lenke(1);
      else if (['ArrowUp', 'KeyW', 'Space', 'Enter'].includes(code)) this.gib();
    }

    // Wie schnell die Straße gerade läuft (Anteil der Anfahrt je Sekunde)
    tempo() {
      return 1 / (this.gewaehlt ? ANFAHRT.turbo : ANFAHRT.normal);
    }

    schritt(dt) {
      this.t += dt;
      this.x += klemme(this.spur - this.x, -dt * 9, dt * 9);
      this.sprung = Math.max(0, this.sprung - dt);
      if (this.vorbei && (this.vorbei.y += dt * 520) > this.api.groesse().H + 40) this.vorbei = null;
      if (this.countdown > 0) { this.countdown -= dt; return; }
      if (!this.aufgabe) return;
      this.zeit += dt;
      const m = this.masse();
      if (this.strafe) {
        const s = this.strafe;
        s.t += dt;
        // Während der Strafe rollt man nur langsam wieder an
        this.rollen += dt * 420 * Math.max(0, (s.t - STRAFE * 0.55) / (STRAFE * 0.45)) * 0.5;
        if (s.t >= STRAFE) { // Dieselbe Aufgabe noch einmal, Schilder neu gemischt
          const o = this.aufgabe.optionen.map((w) => [Math.random(), w]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
          this.aufgabe = { ...this.aufgabe, optionen: o };
          this.strafe = null; this.weg = 0; this.gewaehlt = false;
        }
        return;
      }
      const v = this.tempo();
      this.weg += v * dt;
      this.rollen += v * dt * (m.autoY + 40);
      if (this.weg < 1) return;
      // Hindernis erreicht: es zählt die angesteuerte Spur
      const a = this.aufgabe, o = a.optionen[this.spur], ok = !!o.ok;
      if (ok) {
        this.verlauf.push(a.frage.replace('?', a.loesung));
        this.serie++; this.sprung = 0.5;
        this.vorbei = { spur: this.spur, text: o.text, y: this.masse().autoY };
        this.api.antwort(true, 0, '', null);
        this.api.fertig();
      } else {
        this.serie = 0; this.fehlerZahl++; this.weg = 1;
        this.strafe = { t: 0, art: ARTEN[(this.fehlerZahl - 1) % ARTEN.length], spur: this.spur };
        this.api.antwort(false, 0, '', o.text);
      }
    }

    male(c) {
      const m = this.masse(), { B, H, W, hor, halb, autoY } = m;
      const s = this.strafe, autoX = m.x(this.x), turbo = this.gewaehlt && !s;
      landschaft(c, this.welt, B, H, hor, halb, this.rollen, this.t);

      // Hindernisse mit den Zahlen; keines wird vor der Entscheidung hervorgehoben
      if (this.aufgabe && this.countdown <= 0) {
        const y = this.brettY(m);
        this.aufgabe.optionen.forEach((o, i) => {
          if (s && i === s.spur) return;
          this.maleHindernis(c, m, i, y, o.text);
        });
      }
      this.maleSchild(c, m);
      // Das übersprungene Hindernis bleibt hinter dem Auto zurück
      if (this.vorbei) this.maleHindernis(c, m, this.vorbei.spur, this.vorbei.y, this.vorbei.text);

      if (turbo) { // Fahrtwind
        c.strokeStyle = '#ffffffa0'; c.lineWidth = 3; c.beginPath();
        for (let i = 0; i < 18; i++) {
          const w = i * 2.4, r = (this.t * 900 + i * 97) % 380 + 90, x = B / 2 + Math.cos(w) * r, y = hor + Math.sin(w) * r;
          c.moveTo(x, y); c.lineTo(x + Math.cos(w) * 50, y + Math.sin(w) * 50);
        }
        c.stroke();
      }
      this.maleRivale(c, m);

      // Eigenes Auto, mit Sprung über die Rampe, Flammen beim Turbo und den drei Strafen
      let dreh = klemme(this.spur - this.x, -1, 1) * 0.12, gross = 1;
      if (this.sprung > 0) gross = 1 + Math.sin((this.sprung / 0.5) * Math.PI) * 0.35;
      if (s?.art === 'crash') dreh = -0.2 * Math.max(0, 1 - s.t / STRAFE);
      if (s?.art === 'oel') dreh = Math.sin(s.t * 9) * 1.3 * Math.max(0, 1 - s.t / STRAFE);
      if (s?.art === 'oel') { oval(c, '#15151a', autoX, autoY + 26, 56, 24); oval(c, '#6a5acd80', autoX - 14, autoY + 18, 18, 7); }
      if (s?.art === 'matsch') oval(c, '#7a4b25', autoX, autoY + 28, 60, 24);
      const y = autoY - (gross - 1) * 80;
      auto(c, autoX, y, '#ff7a2a', dreh, gross);
      if (turbo) for (const d of [-14, 14]) {
        const l = 26 + Math.sin(this.t * 40 + d) * 9;
        vieleck(c, '#ff5a1f', [[autoX + d - 8, y + 26], [autoX + d + 8, y + 26], [autoX + d, y + 30 + l]]);
        vieleck(c, '#9ff3ff', [[autoX + d - 4, y + 26], [autoX + d + 4, y + 26], [autoX + d, y + 28 + l * 0.5]]);
      }
      if (s) this.maleStrafe(c, m, autoX);

      this.maleZeit(c, m);
      // Tasten unten: lenken, Turbo, lenken
      const links = (B - W) / 2, tw = W / 3;
      [['◀', HELL, DUNKEL, 40], ['TURBO', this.gewaehlt ? GELB : '#e5352b', this.gewaehlt ? DUNKEL : '#ffffff', 26], ['▶', HELL, DUNKEL, 40]].forEach(([t, grund, farbe, px], i) => {
        const x = links + tw * i + 5;
        kasten(c, '#00000060', x, m.tasteY + 5, tw - 10, 60, 18);
        kasten(c, grund, x, m.tasteY, tw - 10, 60, 18);
        schrift(c, t, x + tw / 2 - 5, m.tasteY + 30, tw - 18, px, farbe);
      });
      if (this.countdown > 0) {
        c.fillStyle = '#14202a80'; c.fillRect(0, 0, B, H);
        schrift(c, String(Math.ceil(this.countdown)), B / 2, H * 0.4, 200, 120, GELB);
        schrift(c, WELTEN[this.welt].name, B / 2, H * 0.4 + 88, B - 30, 32, '#ffffff');
        schrift(c, '★'.repeat(this.welt + 1) + '☆'.repeat(4 - this.welt), B / 2, H * 0.4 + 124, B - 30, 24, GELB);
        schrift(c, Rallye.anleitung(this.api.touch), B / 2, H * 0.4 + 162, B - 30, 18, '#ffffff');
      }
    }

    // Jede 5. Aufgabe der Reihe (5·, 10·, 15·, 20·)
    marke() { return this.nr > 0 && this.nr % 5 === 0; }

    maleHindernis(c, m, spur, y, text) {
      const x = m.x(spur, y), w = Math.min(96, m.halb(y) * 2 / 3 - 6), h = w * 0.66;
      oval(c, '#00000045', x, y + h * 0.62, w * 0.52, h * 0.16);
      for (const d of [-0.34, 0.34]) kasten(c, '#3a3a44', x + d * w - 3, y + h * 0.2, 6, h * 0.42, 2);
      kasten(c, DUNKEL, x - w / 2 - 2, y - h / 2 - 2, w + 4, h * 0.9 + 4, 11);
      kasten(c, this.marke() ? GELB : '#ffffff', x - w / 2, y - h / 2, w, h * 0.9, 9);
      schrift(c, text, x, y - h * 0.04, w - 6, Math.round(w * 0.42), DUNKEL);
    }

    maleStrafe(c, m, autoX) {
      const s = this.strafe, y = m.autoY;
      if (s.art === 'crash') {
        for (let i = 0; i < 9; i++) { const w = i * 0.7, r = 20 + s.t * 60; if (s.t < 1) oval(c, '#d9d9d9', autoX + Math.cos(w) * r, y - 30 + Math.sin(w) * r * 0.6, 7, 7); }
      } else if (s.art === 'matsch') {
        c.globalAlpha = klemme((STRAFE - s.t) / 0.5, 0, 0.9);
        for (const [x, yy, r] of [[0.16, 0.34, 34], [0.82, 0.4, 46], [0.55, 0.76, 30], [0.9, 0.62, 22], [0.2, 0.62, 26], [0.6, 0.5, 18]]) {
          oval(c, '#6b3f1d', x * m.B, yy * m.H, r, r * 0.8); oval(c, '#6b3f1d', x * m.B + r, yy * m.H + r * 0.4, r * 0.35, r * 0.3);
        }
        c.globalAlpha = 1;
      }
      schrift(c, { crash: 'KRACH!', oel: 'Uiii!', matsch: 'Platsch!' }[s.art], klemme(autoX, 70, m.B - 70), y - 72, 140, 36, GELB);
    }

    // Der Rekord fährt als Rivale mit: vorne, wenn er schneller war
    maleRivale(c, m) {
      const rekord = this.api.rekord();
      if (!rekord || this.countdown > 0 || !this.aufgabe) return;
      const ich = this.nr - 1 + (this.strafe ? 0 : this.weg), er = Math.min(20, this.zeit / rekord * 20);
      const y = klemme(m.autoY - (er - ich) * 90, m.hor + 70, m.H - 100), spur = this.x > 1 ? 0 : 2;
      const g = klemme(m.halb(y) / m.halb(m.autoY), 0.5, 1) * 0.8, x = m.x(spur, y);
      c.globalAlpha = 0.65;
      auto(c, x, y, '#5b7cfa', 0, g);
      c.globalAlpha = 1;
      schrift(c, 'Rekord', x, y - 46 * g, 70, 14, '#ffffff');
    }

    // Festes Schild über der Straße: nur die Aufgabe, nach einem Fehler mit Ergebnis
    maleSchild(c, m) {
      const a = this.aufgabe, { B, hor, halb } = m;
      if (!a || this.countdown > 0) return;
      const w = 190, h = 66, y = hor - 58;
      for (const s of [-1, 1]) kasten(c, '#3a3a44', B / 2 + s * (halb(hor) * 1.12) - 4, y + 20, 8, hor - y - 12, 3);
      kasten(c, '#3a3a44', B / 2 - halb(hor) * 1.12, y + 24, halb(hor) * 2.24, 8, 3);
      const marke = this.marke();
      if (marke) { // Strahlenkranz und pulsierender Rahmen
        const cy = y + h / 2;
        for (let i = 0; i < 14; i++) {
          const r = this.t * 0.8 + i * Math.PI / 7;
          vieleck(c, '#ffd16670', [[B / 2, cy], [B / 2 + Math.cos(r - 0.1) * 170, cy + Math.sin(r - 0.1) * 90], [B / 2 + Math.cos(r + 0.1) * 170, cy + Math.sin(r + 0.1) * 90]]);
        }
        const p = 8 + Math.sin(this.t * 8) * 3;
        kasten(c, GELB, B / 2 - w / 2 - p, y - p, w + 2 * p, h + 2 * p, 22);
      }
      kasten(c, DUNKEL, B / 2 - w / 2 - 4, y - 4, w + 8, h + 8, 18);
      kasten(c, this.strafe ? '#ff9b8f' : marke ? '#8b3ff0' : GELB, B / 2 - w / 2, y, w, h, 14);
      // Nach einem Fehler bleibt das Ergebnis geheim: gleich wird dieselbe Aufgabe noch einmal gefahren
      schrift(c, a.frage.replace(' = ?', ''), B / 2, y + h / 2 + 1, w - 56, 46, marke && !this.strafe ? '#ffffff' : DUNKEL);
      if (marke) for (const d of [-1, 1]) schrift(c, '★', B / 2 + d * (w / 2 - 20), y + h / 2 + 1, 28, 28, GELB);
    }

    maleZeit(c, m) {
      const rekord = this.api.rekord(), w = 108;
      kasten(c, '#14202ad8', 8, 8, w, rekord ? 80 : 62, 12);
      schrift(c, sek(this.zeit), 8 + w / 2, 30, w - 10, 28, '#ffffff');
      schrift(c, `${Math.min(20, this.nr)} von 20`, 8 + w / 2, 56, w - 10, 14, '#c8d3dc');
      if (rekord) schrift(c, `Rekord ${sek(rekord)}`, 8 + w / 2, 75, w - 10, 13, '#9db4ff');
      if (this.strafe) schrift(c, `+${sek(STRAFE)} · Nochmal!`, m.B / 2, m.hor + 34, 220, 22, '#ffffff');
      const alt = this.verlauf.slice(-3);
      if (!alt.length) return;
      kasten(c, '#14202ab0', m.B - w - 8, 8, w, 10 + alt.length * 20, 10);
      alt.forEach((z, i) => schrift(c, z, m.B - 8 - w / 2, 23 + i * 20, w - 8, 14, '#ffffff'));
    }
  }

  root.Spiele.auto = Rallye;
  root.Spiele.sek = sek;
  root.Spiele.welt = (reihe) => ({ stufe: stufe(reihe), name: WELTEN[stufe(reihe)].name });
  root.Spiele.bilder.auto = (c, B, H) => {
    const hor = H * 0.36, halb = (y) => Math.min(B, 420) * (0.14 + 0.22 * (y - hor) / (H - hor));
    landschaft(c, 4, B, H, hor, halb, 140, 0.3);
    kasten(c, DUNKEL, B / 2 - 49, hor - 40, 98, 38, 10); kasten(c, GELB, B / 2 - 46, hor - 37, 92, 32, 8); schrift(c, '4 · 7', B / 2, hor - 21, 80, 24, DUNKEL);
    ['27', '28', '35'].forEach((t, i) => { const y = H * 0.56, x = B / 2 + (i - 1) * halb(y) * 2 / 3; kasten(c, '#ffffff', x - 22, y - 14, 44, 30, 6); schrift(c, t, x, y + 1, 40, 20, DUNKEL); });
    auto(c, B / 2, H * 0.82, '#ff7a2a', 0, 0.8);
  };
})(globalThis);
