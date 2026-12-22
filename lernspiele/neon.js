// Neon-Look für die Weltraum-Jagd: ersetzt nur das Zeichnen, die Spielregeln bleiben in spiele.js.
// Alles selbst gezeichnet (keine fremden Grafikdateien). Das Leuchten wird je Figur einmal vorgerendert,
// weil shadowBlur in jedem Bild auf dem Handy zu langsam wäre.
(function (root) {
  'use strict';
  const { klemme, oval, kasten, schrift, funkenZug, ruhigeAnsicht } = root.Spiele.kit;
  const Jagd = root.Spiele.jagd;

  const CYAN = '#3df6ff', PINK = '#ff3df2', GELB = '#fff23d', GRUEN = '#4dff9a', ORANGE = '#ff9a3d', LILA = '#a97bff', ROT = '#ff4d6d';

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

  // Comic-Schiffe: dicke Kontur, dazu ein heller Schein rundherum, damit man sie vor dem Nebel gut sieht.
  const K = '#120a1f';
  function form2(c, punkte, fuell, dick = 4) {
    c.beginPath(); zug(c, punkte)();
    c.fillStyle = fuell; c.fill(); c.lineWidth = dick; c.lineJoin = 'round'; c.strokeStyle = K; c.stroke();
  }
  function rund(c, x, y, rx, ry, fuell, dick = 3) {
    c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fillStyle = fuell; c.fill();
    if (dick) { c.lineWidth = dick; c.strokeStyle = K; c.stroke(); }
  }
  const paar = (c, punkte, fuell) => { form2(c, punkte, fuell); form2(c, punkte.map(([x, y]) => [-x, y]), fuell); };
  const mitSchein = (name, w, h, mass, zeichne) => {
    const roh = bild(name + 'roh', w, h, (c) => { c.scale(mass, mass); zeichne(c); });
    return bild(name, w, h, (c) => {
      c.shadowColor = '#dcefff'; c.shadowBlur = 14;
      c.drawImage(roh, -w / 2, -h / 2, w, h); c.drawImage(roh, -w / 2, -h / 2, w, h);
    });
  };

  const SCHIFFE = {
    s1: (c) => {
      paar(c, [[8, -4], [44, 16], [44, 30], [10, 24]], '#4f8fd8');
      paar(c, [[36, 2], [44, 2], [44, 22], [36, 20]], '#e5566d');
      paar(c, [[5, 18], [18, 18], [18, 30], [5, 30]], '#6b7590');
      form2(c, [[0, -44], [12, -20], [14, 24], [0, 30], [-14, 24], [-12, -20]], '#eef2fb');
      rund(c, 0, -12, 6, 13, '#52d6ff');
    },
    s2: (c) => {
      paar(c, [[14, -6], [30, -22], [34, 28], [14, 28]], '#eef2fb');
      paar(c, [[30, 4], [46, 22], [46, 30], [30, 26]], '#ff9a3d');
      form2(c, [[-16, -20], [0, -40], [16, -20], [16, 24], [-16, 24]], '#cfd8ec');
      rund(c, 0, -14, 9, 12, '#52d6ff');
      form2(c, [[-16, 8], [16, 8], [16, 14], [-16, 14]], '#ff9a3d', 2);
    },
  };
  const GEGNER = [
    { rand: '#9fb2d6', male: (c) => { paar(c, [[6, -10], [36, -24], [30, 6], [8, 8]], '#6f7f9c'); form2(c, [[0, 32], [-13, 6], [-10, -22], [10, -22], [13, 6]], '#8b9ab8'); rund(c, 0, 0, 6, 9, '#c96b6b'); } },
    { rand: '#b4a6d0', male: (c) => { rund(c, 0, 4, 38, 15, '#7b6f94', 4); rund(c, 0, -6, 18, 15, '#a9b8c9'); for (const x of [-22, 0, 22]) rund(c, x, 9, 4, 4, '#d9c48a', 2); } },
    { rand: '#cfa3ae', male: (c) => {
      paar(c, [[14, -16], [34, -28], [30, -6]], '#8a6470'); paar(c, [[18, 6], [38, 16], [24, 22]], '#8a6470');
      rund(c, 0, 0, 24, 26, '#9c7682', 4); form2(c, [[-20, -6], [20, -6], [14, 6], [-14, 6]], '#3b2c40', 3);
      rund(c, -7, 0, 3, 3, '#ffd98a', 0); rund(c, 7, 0, 3, 3, '#ffd98a', 0);
    } },
    { rand: '#9cc4c0', male: (c) => { paar(c, [[10, -4], [30, -4], [30, -26], [40, -26], [40, 26], [30, 26], [30, 8], [10, 8]], '#5f8583'); rund(c, 0, 2, 17, 17, '#86a7a3', 4); rund(c, 0, 6, 7, 7, '#2a3a44'); rund(c, 0, 6, 3, 3, '#ff8a65', 0); } },
  ];
  const spieler = (art) => mitSchein('schiff' + art, 120, 120, 1, SCHIFFE[art] || SCHIFFE.s1);
  const feind = (typ) => mitSchein('feind' + typ, 100, 90, 0.74, GEGNER[typ].male);

  // Jede Runde hat eine andere Mischung: ein Gegnertyp ist häufig, einer selten.
  const neueMischung = () => [4, 3, 2, 1].sort(() => Math.random() - 0.5);
  function ziehTyp(mischung) {
    let r = Math.random() * 10;
    return mischung.findIndex((g) => (r -= g) < 0);
  }

  // Comic-Asteroiden: warmes Braun, dicke Kontur, Krater. Klar anders als die Schiffe.
  const neutral = (art) => bild('neutral' + art, 90, 90, (c) => {
    const r = art === 'brocken' ? 33 : art === 'stein' ? 23 : 20;
    const [fuell, krater] = art === 'zickzack' ? ['#8d8798', '#69647a'] : ['#a9754f', '#85573a'];
    const punkte = Array.from({ length: 8 }, (_, i) => { const w = i / 8 * 6.283, q = r * [1.05, 0.82, 1, 0.86, 1.1, 0.84, 0.98, 0.88][i]; return [Math.cos(w) * q, Math.sin(w) * q]; });
    c.beginPath(); zug(c, punkte)();
    c.fillStyle = fuell; c.fill(); c.lineJoin = 'round'; c.lineWidth = 4; c.strokeStyle = '#120a1f'; c.stroke();
    for (const [x, y, k] of [[-0.3, -0.2, 0.26], [0.4, 0.25, 0.2], [0.3, -0.45, 0.11]]) {
      c.beginPath(); c.arc(x * r, y * r, k * r, 0, 7); c.fillStyle = krater; c.fill(); c.lineWidth = 2; c.stroke();
    }
  });
  const geschoss = () => bild('geschoss', 30, 50, (c) => leucht(c, GELB, () => c.roundRect(-2.5, -11, 5, 22, 3), '#fffbd0', 2));

  // Drei Sternenebenen: fern und langsam bis nah und schnell (als kurze Striche)
  const EBENEN = [[60, 0.8, 14, 0.35], [34, 1.4, 48, 0.6], [14, 2, 150, 0.85]].map(([n, r, v, a], e) => ({
    r, v, a, e,
    sterne: Array.from({ length: n }, (_, i) => ({ x: ((i + 1) * 0.6180339 + e * 0.31) % 1, y: ((i + 1) * 0.7548776 + e * 0.17) % 1, f: ['#cfe9ff', '#ffffff', '#e9d2ff'][i % 3] })),
  }));

  function himmel(c, B, H, t, seite = 0) {
    c.fillStyle = '#080419'; c.fillRect(0, 0, B, H);
    // Nebelwolken, die sehr langsam wandern
    for (const [x, y, r, farbe, a] of [[0.15, 0.22, 0.95, '42,168,255', 0.34], [0.92, 0.66, 1.05, '180,61,255', 0.36], [0.35, 0.95, 0.7, '255,80,160', 0.16]]) {
      const px = B * x - seite * 0.03, py = H * y + Math.sin(t * 0.08 + x * 9) * H * 0.05;
      const n = c.createRadialGradient(px, py, 0, px, py, B * r);
      n.addColorStop(0, `rgba(${farbe},${a})`); n.addColorStop(1, `rgba(${farbe},0)`);
      c.fillStyle = n; c.fillRect(0, 0, B, H);
    }
    for (const { r, v, a, e, sterne } of EBENEN) {
      c.globalAlpha = a;
      for (const s of sterne) {
        const x = (((s.x * B - seite * (e + 1) * 0.04) % B) + B) % B, y = (s.y * H + t * v) % H;
        if (e === 2) kasten(c, s.f, x - 1, y - 9, 2, 14, 1); else oval(c, s.f, x, y, r);
      }
    }
    c.globalAlpha = 1;
  }

  function jaeger(c, g, t) {
    const farbe = GEGNER[g.typ].rand;
    const f = 9 + Math.sin(t * 34 + g.x) * 3;
    c.fillStyle = '#ffd23f';
    c.beginPath(); c.moveTo(g.x - 4, g.y - 16); c.lineTo(g.x, g.y - 16 - f); c.lineTo(g.x + 4, g.y - 16); c.fill();
    setze(c, feind(g.typ), g.x, g.y);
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
    c.font = "800 25px Rubik,'Trebuchet MS',sans-serif";
    let w = c.measureText(info.frage).width;
    c.font = "500 16px Rubik,'Trebuchet MS',sans-serif";
    w = Math.min(B - 24, Math.max(w, c.measureText(info.hinweis || '').width) + 36);
    const h = info.hinweis ? 60 : 40;
    c.globalAlpha = Math.min(1, dauer * 3);
    kasten(c, '#0b0420e6', B / 2 - w / 2, y, w, h, 12);
    c.strokeStyle = farbe; c.lineWidth = 2; c.beginPath(); c.roundRect(B / 2 - w / 2, y, w, h, 12); c.stroke();
    schrift(c, info.frage, B / 2, y + 21, w - 16, 25, farbe);
    if (info.hinweis) {
      c.font = "500 16px Rubik,'Trebuchet MS',sans-serif"; c.fillStyle = '#ffffff';
      c.fillText(info.hinweis, B / 2, y + 45, w - 16);
    }
    c.globalAlpha = 1;
  }

  function schiffMitSchub(c, x, y, t, neigung, art) {
    c.save(); c.translate(x, y); c.rotate(neigung);
    c.globalCompositeOperation = 'lighter';
    const f = 1 + Math.sin(t * 40) * 0.2;
    for (const [farbe, b, l] of [[PINK, 10, 40], [CYAN, 5, 24]]) {
      c.fillStyle = farbe; c.beginPath(); c.moveTo(-b, 20); c.quadraticCurveTo(0, 20 + l * f, b, 20); c.fill();
    }
    c.restore();
    setze(c, spieler(art), x, y, neigung);
  }

  // Vorschau für die Schiffswahl auf der Startseite
  root.Spiele.maleSchiff = (c, B, H, art) => { c.clearRect(0, 0, B, H); const s = spieler(art), m = H / 100; c.drawImage(s, B / 2 - 60 * m, H / 2 - 58 * m, 120 * m, 120 * m); };

  Jagd.prototype.male = function (c, dt) {
    const { B, H } = this.api.groesse(), ruhig = ruhigeAnsicht();
    himmel(c, B, H, ruhig ? 0 : this.t, ruhig ? 0 : this.x || 0);
    for (const s of this.schuesse) setze(c, geschoss(), s.x, s.y);
    for (const d of this.drohnen) setze(c, neutral(d.art), d.x, d.y, d.t * (d.art === 'brocken' ? 0.6 : 1.6));
    this.mischung ??= neueMischung();
    for (const k of this.splitter) {
      c.save(); c.translate(k.x, k.y); c.rotate(k.t * 5);
      form2(c, [[0, -8], [6, 1], [1, 7], [-7, 2]], '#ff9a6a', 2);
      c.restore();
    }
    for (const g of this.schiffe) { g.typ ??= ziehTyp(this.mischung); jaeger(c, g, this.t); }
    this.maleBoss?.(c);

    c.globalCompositeOperation = 'lighter';
    funkenZug(c, this.funken, dt);
    c.globalCompositeOperation = 'source-over';

    const lebt = this.phase !== 'aus' && this.phase !== 'vorbei';
    if (lebt && this.x !== null) {
      if (this.unverwundbar <= 0 || Math.floor(this.t * 10) % 2) schiffMitSchub(c, this.x, this.y, this.t, this.kipp, this.api.schiff());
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
    schrift(c, `Lv ${this.level || 1}`, 170, 23, 56, 15, '#ffffff');
    // Health-Leiste; wird sie länger, hat man mehr Leben
    const lang = Math.min(B - 40, 180 * this.max / 100), teil = this.leben / this.max;
    kasten(c, '#0b0420d0', 8, 42, lang + 16, 24, 9);
    kasten(c, '#ffffff22', 16, 48, lang, 12, 6);
    if (teil > 0) kasten(c, teil > 0.5 ? GRUEN : teil > 0.25 ? GELB : ROT, 16, 48, Math.max(8, lang * teil), 12, 6);
    schrift(c, `${Math.ceil(this.leben)}`, 16 + lang / 2, 54, 60, 13, '#0b0420');
    if (this.weh > 0) { c.strokeStyle = `rgba(255,77,109,${Math.min(0.8, this.weh * 3)})`; c.lineWidth = 10; c.strokeRect(0, 0, B, H); }

    if (this.infoZeit > 0) hinweis(c, B, this.boss ? 345 : 74, this.info, this.infoZeit);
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
    [['3² = 9', 0.2, 0.22, 0], ['2³ = 6', 0.52, 0.42, 1], ['5² = 10', 0.82, 0.2, 2]].forEach(([text, x, y, typ]) =>
      jaeger(c, { text, x: klemme(B * x, 45, B - 45), y: H * y, typ, blitz: 0 }, 0));
    schiffMitSchub(c, B / 2, H - 44, 0.3, 0, 's1');
  };
})(globalThis);
