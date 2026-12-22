// Neon-Look für die Weltraum-Jagd: ersetzt nur das Zeichnen, die Spielregeln bleiben in spiele.js.
// Alles selbst gezeichnet (keine fremden Grafikdateien). Das Leuchten wird je Figur einmal vorgerendert,
// weil shadowBlur in jedem Bild auf dem Handy zu langsam wäre.
(function (root) {
  'use strict';
  const { klemme, oval, kasten, schrift, funkenZug, ruhigeAnsicht } = root.Spiele.kit;
  const Jagd = root.Spiele.jagd;

  const CYAN = '#3df6ff', PINK = '#ff3df2', GELB = '#fff23d', GRUEN = '#4dff9a', ORANGE = '#ff9a3d', LILA = '#a97bff', ROT = '#ff4d6d';
  const FARBEN = [PINK, GELB, ORANGE, LILA]; // zufällig, sagt nichts über richtig oder falsch

  const vorrat = new Map();
  function bild(name, w, h, zeichne) {
    let s = vorrat.get(name);
    if (!s) {
      s = document.createElement('canvas');
      s.width = w * 2; s.height = h * 2;
      const c = s.getContext('2d');
      c.scale(2, 2); c.translate(w / 2, h / 2);
      zeichne(c);
      vorrat.set(name, s);
    }
    return s;
  }
  const setze = (c, s, x, y, dreh = 0) => {
    c.save(); c.translate(x, y); c.rotate(dreh);
    c.drawImage(s, -s.width / 4, -s.height / 4, s.width / 2, s.height / 2);
    c.restore();
  };

  // Leuchtlinie: erst breit mit Schein, dann ein heller Kern.
  function leucht(c, farbe, weg, fuellung, dicke = 2.5) {
    c.lineJoin = c.lineCap = 'round';
    c.beginPath(); weg();
    if (fuellung) { c.fillStyle = fuellung; c.fill(); }
    c.shadowColor = farbe; c.shadowBlur = 26; c.strokeStyle = farbe; c.lineWidth = dicke; c.stroke(); c.stroke();
    c.shadowBlur = 0; c.strokeStyle = '#ffffffcc'; c.lineWidth = dicke * 0.35; c.stroke();
  }
  const zug = (c, punkte) => () => { punkte.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.closePath(); };

  const spieler = () => bild('schiff', 110, 120, (c) => {
    leucht(c, PINK, zug(c, [[-10, 6], [-36, 30], [-10, 22]]), '#3a0b45');
    leucht(c, PINK, zug(c, [[10, 6], [36, 30], [10, 22]]), '#3a0b45');
    leucht(c, CYAN, zug(c, [[0, -40], [14, -4], [12, 24], [0, 16], [-12, 24], [-14, -4]]), '#072b3f', 3);
    leucht(c, CYAN, () => c.ellipse(0, -10, 4, 9, 0, 0, 7), '#bffcff', 1.5);
  });
  const feind = (farbe) => bild('feind' + farbe, 100, 90, (c) => {
    leucht(c, farbe, zug(c, [[0, 22], [-9, 6], [-30, -12], [-9, -8], [0, -20], [9, -8], [30, -12], [9, 6]]), '#14072e', 3);
    leucht(c, farbe, () => c.arc(0, -1, 5, 0, 7), farbe, 2);
  });
  const neutral = (art) => bild('neutral' + art, 110, 110, (c) => {
    if (art === 'zickzack') {
      leucht(c, CYAN, () => c.ellipse(0, 2, 25, 10, 0, 0, 7), '#0c1c36');
      leucht(c, CYAN, () => c.ellipse(0, -5, 11, 10, 0, Math.PI, 0), '#123a55', 2);
      return;
    }
    const r = art === 'brocken' ? 32 : 21;
    const punkte = Array.from({ length: 9 }, (_, i) => { const w = i / 9 * 6.283, q = r * [1.05, 0.78, 0.98, 0.85, 1.1, 0.8, 1, 0.9, 0.82][i]; return [Math.cos(w) * q, Math.sin(w) * q]; });
    leucht(c, art === 'brocken' ? ORANGE : LILA, zug(c, punkte), '#160b30');
    leucht(c, art === 'brocken' ? ORANGE : LILA, () => c.arc(r * 0.25, -r * 0.1, r * 0.22, 0, 7), null, 1.2);
  });
  const geschoss = () => bild('geschoss', 30, 50, (c) => leucht(c, GELB, () => c.roundRect(-2.5, -11, 5, 22, 3), '#fffbd0', 2));

  const STERNE = Array.from({ length: 70 }, (_, i) => ({ x: (i * 0.6180339) % 1, y: (i * 0.7548776) % 1, r: 0.5 + (i % 4) * 0.45, f: [CYAN, '#ffffff', PINK][i % 3] }));

  function himmel(c, B, H, t) {
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#05010f'); g.addColorStop(0.65, '#140633'); g.addColorStop(1, '#2a0845');
    c.fillStyle = g; c.fillRect(0, 0, B, H);
    for (const s of STERNE) { c.globalAlpha = 0.3 + s.r * 0.3; oval(c, s.f, s.x * B, (s.y * H + t * 45 * s.r) % H, s.r); }
    // Gitterboden im Retro-Stil, läuft auf den Spieler zu
    const horizont = H * 0.72;
    c.globalAlpha = 0.28; c.lineWidth = 1.5; c.strokeStyle = PINK;
    c.beginPath();
    for (let i = 0; i < 9; i++) {
      const k = ((i + (t * 0.9) % 1) / 9) ** 2, y = horizont + (H - horizont) * k;
      c.moveTo(0, y); c.lineTo(B, y);
    }
    for (let i = -7; i <= 7; i++) { c.moveTo(B / 2 + i * 14, horizont); c.lineTo(B / 2 + i * B * 0.16, H); }
    c.stroke();
    c.globalAlpha = 0.6; c.strokeStyle = CYAN; c.beginPath(); c.moveTo(0, horizont); c.lineTo(B, horizont); c.stroke();
    c.globalAlpha = 1;
  }

  function jaeger(c, g, t) {
    const farbe = FARBEN[g.farbe];
    setze(c, feind(farbe), g.x, g.y);
    if (g.blitz > 0) { c.globalAlpha = 0.7; oval(c, '#ffffff', g.x, g.y, 20); c.globalAlpha = 1; }
    c.font = "800 19px Rubik,'Trebuchet MS',sans-serif";
    const w = c.measureText(g.text).width + 18;
    kasten(c, '#0b0420e6', g.x - w / 2, g.y + 25, w, 28, 8);
    c.strokeStyle = farbe; c.lineWidth = 2; c.beginPath(); c.roundRect(g.x - w / 2, g.y + 25, w, 28, 8); c.stroke();
    schrift(c, g.text, g.x, g.y + 39, w - 8, 19, '#ffffff');
  }

  // Kleine Einblendung für richtig/falsch: zwei Zeilen, nur so breit wie nötig.
  function hinweis(c, B, y, info, dauer) {
    const farbe = info.falsch ? ROT : GRUEN;
    c.font = "800 18px Rubik,'Trebuchet MS',sans-serif";
    let w = c.measureText(info.frage).width;
    c.font = "500 13px Rubik,'Trebuchet MS',sans-serif";
    w = Math.min(B - 24, Math.max(w, c.measureText(info.hinweis || '').width) + 28);
    const h = info.hinweis ? 44 : 30;
    c.globalAlpha = Math.min(1, dauer * 3);
    kasten(c, '#0b0420e6', B / 2 - w / 2, y, w, h, 12);
    c.strokeStyle = farbe; c.lineWidth = 2; c.beginPath(); c.roundRect(B / 2 - w / 2, y, w, h, 12); c.stroke();
    schrift(c, info.frage, B / 2, y + 15, w - 16, 18, farbe);
    if (info.hinweis) {
      c.font = "500 13px Rubik,'Trebuchet MS',sans-serif"; c.fillStyle = '#ffffff';
      c.fillText(info.hinweis, B / 2, y + 33, w - 16);
    }
    c.globalAlpha = 1;
  }

  function schiffMitSchub(c, x, y, t, neigung) {
    c.save(); c.translate(x, y); c.rotate(neigung);
    c.globalCompositeOperation = 'lighter';
    const f = 1 + Math.sin(t * 40) * 0.2;
    for (const [farbe, b, l] of [[PINK, 10, 40], [CYAN, 5, 24]]) {
      c.fillStyle = farbe; c.beginPath(); c.moveTo(-b, 20); c.quadraticCurveTo(0, 20 + l * f, b, 20); c.fill();
    }
    c.restore();
    setze(c, spieler(), x, y, neigung);
  }

  Jagd.prototype.male = function (c, dt) {
    const { B, H } = this.api.groesse(), ruhig = ruhigeAnsicht();
    himmel(c, B, H, ruhig ? 0 : this.t);
    for (const s of this.schuesse) setze(c, geschoss(), s.x, s.y);
    for (const d of this.drohnen) setze(c, neutral(d.art), d.x, d.y, d.art === 'zickzack' ? 0 : d.t * (d.art === 'brocken' ? 0.6 : 1.6));
    for (const g of this.schiffe) jaeger(c, g, this.t);

    c.globalCompositeOperation = 'lighter';
    funkenZug(c, this.funken, dt);
    c.globalCompositeOperation = 'source-over';

    const lebt = this.phase !== 'aus' && this.phase !== 'vorbei';
    if (lebt && this.x !== null) {
      if (this.unverwundbar <= 0 || Math.floor(this.t * 10) % 2) schiffMitSchub(c, this.x, this.y, this.t, this.kipp);
      for (let i = 0; i < this.schutz; i++) setze(c, bild('schild' + i, 150, 150, (k) => leucht(k, i ? LILA : CYAN, () => k.arc(0, 0, 46 + i * 9, 0, 7), null, 2)), this.x, this.y - 4);
    }
    this.maleTexte(c);
    if (lebt) this.maleKnopf(c);

    // Skill-Balken und Schildstufen oben links
    kasten(c, '#0b0420d0', 8, 8, 196, 30, 10);
    kasten(c, '#ffffff22', 16, 17, 120, 12, 6);
    if (this.balken > 0) {
      const g = c.createLinearGradient(16, 0, 136, 0);
      g.addColorStop(0, CYAN); g.addColorStop(1, PINK);
      kasten(c, g, 16, 17, Math.max(12, 120 * this.balken), 12, 6);
    }
    for (let i = 0; i < 2; i++) {
      const x = 156 + i * 24;
      kasten(c, i < this.schutz ? CYAN : '#ffffff22', x - 8, 14, 16, 18, [3, 3, 9, 9]);
    }

    if (this.infoZeit > 0) hinweis(c, B, 46, this.info, this.infoZeit);
    else if (this.runde === 1 && this.t < 4) hinweis(c, B, H * 0.3, { frage: 'Los!', hinweis: this.api.touch ? 'Wischen fliegt, Knopf feuert' : 'Klick oder Leertaste feuert' }, 4 - this.t);
  };

  Jagd.prototype.maleKnopf = function (c) {
    if (!this.api.touch) return;
    const k = this.knopf();
    setze(c, bild('knopf' + this.halten, 130, 130, (z) => leucht(z, PINK, () => z.arc(0, 0, k.r - 3, 0, 7), this.halten ? '#ff3df280' : '#ff3df230', 4)), k.x, k.y);
    schrift(c, 'Feuer', k.x, k.y, k.r * 1.5, 18, '#ffffff');
  };

  root.Spiele.bilder.jagd = (c, B, H) => {
    himmel(c, B, H, 0);
    [['3² = 9', 0.2, 0.22, 0], ['2³ = 6', 0.52, 0.42, 1], ['5² = 10', 0.82, 0.2, 2]].forEach(([text, x, y, farbe]) =>
      jaeger(c, { text, x: klemme(B * x, 45, B - 45), y: H * y, farbe, blitz: 0 }, 0));
    schiffMitSchub(c, B / 2, H - 44, 0.3, 0);
  };
})(globalThis);
