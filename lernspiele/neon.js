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

  // Die Figuren stehen in grafik.js; hier bekommen sie einen feinen Schein, damit man sie vor dem Nebel gut sieht.
  const G = root.Spiele.grafik;
  const K = '#120a1f';
  const mitSchein = (name, w, h, mass, zeichne) => {
    const roh = bild(name + 'roh', w, h, (c) => { c.scale(mass, mass); zeichne(c); });
    return bild(name, w, h, (c) => {
      c.shadowColor = '#dcefff'; c.shadowBlur = 11;
      c.drawImage(roh, -w / 2, -h / 2, w, h); c.drawImage(roh, -w / 2, -h / 2, w, h);
    });
  };

  const KLEIN = 0.76; // eigenes Schiff: kleiner, damit man leichter ausweicht
  const spieler = (art) => mitSchein('schiff' + art, 120, 120, KLEIN, G.schiff[art] || G.schiff.s1);
  const feind = (typ) => mitSchein('feind' + typ, 100, 100, 0.8, G.gegner[typ]);
  const neutral = (art) => bild('neutral' + art, 90, 90, G.neutral[art]);
  const splitter = () => bild('splitter', 30, 30, G.splitter);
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
    const farbe = g.hp < 2 ? '#ffb13d' : '#8fb6e8'; // orange: schon angeschossen, noch ein Treffer zerstört
    setze(c, feind(g.typ), g.x, g.y + Math.sin(t * 3 + g.x) * 1.5);
    if (g.blitz > 0) { c.globalAlpha = 0.7; oval(c, '#ffffff', g.x, g.y, 20); c.globalAlpha = 1; }
    c.font = "800 19px Rubik,'Trebuchet MS',sans-serif";
    const w = c.measureText(g.text).width + 18;
    kasten(c, '#0b0420e6', g.x - w / 2, g.y + 25, w, 28, 8);
    c.strokeStyle = farbe; c.lineWidth = g.hp < 2 ? 3.5 : 2; c.beginPath(); c.roundRect(g.x - w / 2, g.y + 25, w, 28, 8); c.stroke();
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
    c.save(); c.translate(x, y); c.rotate(neigung); c.scale(KLEIN, KLEIN);
    c.globalCompositeOperation = 'lighter';
    const f = 1 + Math.sin(t * 40) * 0.2;
    for (const [farbe, b, l] of [[PINK, 10, 40], [CYAN, 5, 24]]) {
      c.fillStyle = farbe; c.beginPath(); c.moveTo(-b, 20); c.quadraticCurveTo(0, 20 + l * f, b, 20); c.fill();
    }
    c.restore();
    setze(c, spieler(art), x, y, neigung);
  }

  // Vorschau für die Schiffswahl auf der Startseite
  root.Spiele.maleSchiff = (c, B, H, art) => { c.clearRect(0, 0, B, H); const s = spieler(art), m = H / 100 / KLEIN; c.drawImage(s, B / 2 - 60 * m, H / 2 - 59 * m, 120 * m, 120 * m); };

  Jagd.prototype.male = function (c, dt) {
    const { B, H } = this.api.groesse(), ruhig = ruhigeAnsicht();
    himmel(c, B, H, ruhig ? 0 : this.t, ruhig ? 0 : this.x || 0);
    for (const s of this.schuesse) setze(c, geschoss(), s.x, s.y);
    for (const d of this.drohnen) setze(c, neutral(d.art), d.x, d.y, d.t * (d.art === 'brocken' ? 0.6 : 1.6));
    for (const k of this.splitter) {
      setze(c, splitter(), k.x, k.y, k.t * 5);
    }
    for (const g of this.schiffe) jaeger(c, g, this.t);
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
    if (this.weh > 0) { c.strokeStyle = `rgba(255,77,109,${Math.min(0.8, this.weh * 3)})`; c.lineWidth = 10; c.strokeRect(0, 0, B, H); }

    if (this.infoZeit > 0) hinweis(c, B, this.boss ? 345 : 74, this.info, this.infoZeit);
    else if (this.runde === 1 && this.t < 2.5 && !this.gesteuert) hinweis(c, B, H * 0.3, { frage: 'Los!', hinweis: this.api.touch ? 'Joystick fliegt, Knopf feuert' : 'Klick oder Leertaste feuert' }, 2.5 - this.t);
  };

  Jagd.prototype.maleKnopf = function (c) {
    if (!this.api.touch) return;
    this.maleStick(c);
    const k = this.knopf();
    setze(c, bild('knopf' + this.halten, 130, 130, (z) => leucht(z, PINK, () => z.arc(0, 0, k.r - 3, 0, 7), this.halten ? '#ff3df280' : '#ff3df230', 4)), k.x, k.y);
    // Nach neuen Boss-Ergebnissen einmal loslassen und neu drücken
    if (this.feuerSperre && this.halten) { oval(c, '#080419b0', k.x, k.y, k.r - 4); schrift(c, 'Neu drücken', k.x, k.y, k.r * 1.6, 13, '#ffffff'); }
    else schrift(c, 'Feuer', k.x, k.y, k.r * 1.5, 18, '#ffffff');
  };

  root.Spiele.bilder.jagd = (c, B, H) => {
    himmel(c, B, H, 0);
    [['3² = 9', 0.2, 0.22], ['2³ = 6', 0.52, 0.42], ['5² = 10', 0.82, 0.2]].forEach(([text, x, y], typ) =>
      jaeger(c, { text, x: klemme(B * x, 45, B - 45), y: H * y, typ, hp: 2, blitz: 0 }, 0));
    schiffMitSchub(c, B / 2, H - 44, 0.3, 0, 's1');
  };
})(globalThis);
