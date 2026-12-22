// Endgegner der Weltraum-Jagd: vor jeder 5. Aufgabe. Kurze Ruhe, dann schwebt der Boss langsam ein.
// Er fragt die Aufgaben, die gerade am schlechtesten sitzen. Drei richtige Treffer besiegen ihn.
//   Krake:          Aufgabe auf dem Körper, Ergebnisse in Blasen.
//   Meteor-Koloss:  Ergebnis auf dem Körper, Rechnungen auf den Brocken (umgedreht).
// Die richtige Blase öffnet kurz ein Fenster: nur dann verliert der Boss Energie.
(function (root) {
  'use strict';
  const { klemme, form, oval, kasten, schrift, funken } = root.Spiele.kit;
  const Jagd = root.Spiele.jagd;
  const neu = Jagd.prototype.neu, schritt = Jagd.prototype.schritt;

  const RUHE = 0.8, EINFLUG = 1.4, ENERGIE = 10, BOSS_Y = 235;
  const TREFFERPAUSE = 0.4; // so oft zählt ein Treffer im offenen Fenster höchstens
  Jagd.prototype.neu = function (a) {
    neu.call(this, a);
    if (this.runde % 5) return;
    this.bossNr = (this.bossNr || 0) + 1;
    this.boss = { art: this.bossNr % 2 ? 'krake' : 'koloss', t: 0, y: -110, energie: ENERGIE, offen: 0, sperre: 0, frage: null, blasen: [], kugeln: [], gefragt: [], salve: 0.3, x: 0, pause: 0, blitz: 0 };
    this.drohnen.forEach((d) => funken(this.funken, d.x, d.y, ['#d9b38c'], 5));
    this.drohnen = []; this.schiffe = []; this.splitter = []; this.infoZeit = 0;
  };

  Jagd.prototype.bossFrage = function () {
    const b = this.boss, a = this.api.bossAufgabe(b.art === 'koloss', b.gefragt);
    b.gefragt.push(a.key);
    b.frage = { ...a, offen: true };
    b.blasen = a.optionen.map((o, i) => ({ ...o, i, hp: 2, blitz: 0, x: 0, y: b.y + 60 }));
  };

  // Schüsse des Bosses: gezielt auf das Schiff, langsam genug zum Ausweichen.
  Jagd.prototype.bossSchuss = function (winkel) {
    const b = this.boss;
    const w = Math.atan2(this.y - b.y, this.x - b.x) + winkel, v = { ruhig: 190, normal: 235, flott: 280 }[this.api.tempo()] * this.bremse;
    b.kugeln.push({ x: b.x, y: b.y + 30, vx: Math.cos(w) * v, vy: Math.sin(w) * v });
  };

  Jagd.prototype.schritt = function (dt, tasten) {
    const b = this.boss;
    if (!b || this.phase === 'aus' || this.phase === 'vorbei') return schritt.call(this, dt, tasten);
    const { B, H } = this.api.groesse();
    this.steuern(dt, tasten);
    this.texteZug(dt);
    this.infoZeit -= dt; b.t += dt; b.blitz -= dt;

    this.splitterZug(dt);
    b.x = B / 2 + Math.sin(b.t * 1.1) * Math.min(100, B * 0.22);
    if (b.t > RUHE) b.y += (Math.min(BOSS_Y, H * 0.34) - b.y) * Math.min(1, dt * 1.6);
    if (!b.frage && !b.besiegt && b.offen <= 0 && b.t > RUHE + EINFLUG) this.bossFrage();
    b.sperre -= dt;
    if (b.offen > 0 && (b.offen -= dt) <= 0) b.t = RUHE + EINFLUG - 0.4; // Fenster zu, gleich die nächste Frage

    // Blasen kreisen unter dem Boss
    const n = b.blasen.length, breite = Math.min(B, 420);
    for (const q of b.blasen) {
      q.blitz -= dt;
      const zx = (B - breite) / 2 + breite * (q.i + 0.5) / 3 + Math.sin(b.t * 0.9 + q.i * 2) * 16;
      const zy = Math.min(H * 0.6, b.y + 145) + Math.sin(b.t * 1.6 + q.i * 2.4) * 14;
      q.x = zx;
      q.y += (zy - q.y) * Math.min(1, dt * 4);
    }
    for (const s of this.schuesse) {
      const q = n && b.blasen.find((k) => k.hp > 0 && Math.hypot(s.x - k.x, s.y - k.y) < 38);
      if (!q) {
        if (Math.hypot(s.x - b.x, s.y - b.y) > 66) continue;
        s.weg = true; // bei geschlossenem Fenster prallt alles ab
        if (b.offen > 0 && b.sperre <= 0) {
          b.sperre = TREFFERPAUSE; b.blitz = 0.15; b.energie -= this.kraft;
          this.api.punkte(50);
          funken(this.funken, s.x, s.y, ['#ffd23f', '#ff8a65'], 10);
          if (b.energie <= 0.01) { b.energie = 0; b.offen = 0; this.bossBesiegt(); }
        }
        continue;
      }
      s.weg = true;
      if (s.salve.getroffen) continue;
      s.salve.getroffen = true; q.blitz = 0.1;
      if (--q.hp > 0) continue;
      funken(this.funken, q.x, q.y, ['#eefafa', '#ffe08a'], 22);
      const f = b.frage;
      if (q.ok) {
        if (f.offen) this.api.bossAntwort(f.key, true, f.loesung); else this.api.punkte(30);
        b.blasen = []; b.frage = null; b.offen = this.fenster; b.sperre = 0; b.kugeln = [];
        this.info = { frage: f.loesung, hinweis: 'Jetzt den Boss treffen!' }; this.infoZeit = 1.6;
        this.api.ton('richtig');
      } else {
        if (f.offen) { f.offen = false; this.api.bossAntwort(f.key, false, f.loesung); }
        this.api.ton('falsch');
        this.info = { frage: f.kopf, hinweis: 'Falsch. Weich aus!', falsch: true }; this.infoZeit = 2;
        for (const w of [-0.4, -0.2, 0, 0.2, 0.4]) this.bossSchuss(w);
      }
      break;
    }
    b.blasen = b.blasen.filter((q) => q.hp > 0);
    this.schuesse = this.schuesse.filter((s) => !s.weg && s.y > -30);

    // Dauerbeschuss: gezielte Dreiersalven, jede dritte ein breiter Fächer.
    // Im Feuerfenster schweigt der Boss und holt danach kurz Luft.
    if (b.offen > 0) b.salve = 0.7;
    else if (b.t > RUHE + EINFLUG && !b.besiegt && (b.salve -= dt) <= 0) {
      b.salve = { ruhig: 1.3, normal: 0.95, flott: 0.75 }[this.api.tempo()];
      b.salven = (b.salven || 0) + 1;
      for (const w of b.salven % 3 ? [-0.13, 0, 0.13] : [-0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75]) this.bossSchuss(w);
    }
    for (const k of b.kugeln) {
      k.x += k.vx * dt; k.y += k.vy * dt;
      if (this.unverwundbar <= 0 && Math.hypot(k.x - this.x, k.y - this.y) < 22) { k.weg = true; this.bestrafen(null, 10); }
    }
    b.kugeln = b.kugeln.filter((k) => !k.weg && k.y < H + 20 && k.y > -20 && k.x > -20 && k.x < B + 20);

    if (b.besiegt && (b.pause -= dt) <= 0) { this.boss = null; this.zeit = 0; this.takt = 0.8; this.angebot('Boss besiegt!'); }
  };

  Jagd.prototype.bossBesiegt = function () {
    const b = this.boss, { B } = this.api.groesse();
    b.besiegt = true; b.pause = 2.2; b.kugeln = [];
    funken(this.funken, b.x, b.y, ['#ffe08a', '#ff8a65', '#eefafa'], 90);
    this.leben = this.max;
    this.api.punkte(500);
    this.api.pokal();
    this.meldung('Pokal gewonnen! Leben voll');
  };

  // ---------- Zeichnen (Comic: dicke Kontur, ruhige Farben) ----------
  const RAND = '#120a1f';
  function krake(c, t) {
    c.lineCap = 'round';
    for (let i = -3; i <= 3; i++) {
      const wx = i * 30 + Math.sin(t * 2.4 + i) * 12;
      for (const [farbe, dick] of [[RAND, 16], ['#7d6aa8', 9]]) {
        c.strokeStyle = farbe; c.lineWidth = dick;
        c.beginPath(); c.moveTo(i * 14, 30); c.quadraticCurveTo(i * 36, 56, wx, 84); c.stroke();
      }
    }
    c.lineWidth = 5; c.strokeStyle = RAND;
    oval(c, '#9a85c4', 0, -4, 68, 58); c.beginPath(); c.ellipse(0, -4, 68, 58, 0, 0, 7); c.stroke();
    for (const x of [-22, 22]) { oval(c, RAND, x, -28, 14); oval(c, '#fff', x, -28, 11); oval(c, RAND, x, -25, 5); }
  }
  function koloss(c, t) {
    c.save(); c.rotate(Math.sin(t * 0.8) * 0.12);
    c.beginPath();
    [[-70, -18], [-44, -58], [8, -66], [56, -42], [72, 8], [44, 52], [-10, 62], [-58, 38]].forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y));
    c.closePath(); c.fillStyle = '#8f6a55'; c.fill(); c.lineWidth = 6; c.lineJoin = 'round'; c.strokeStyle = RAND; c.stroke();
    for (const [x, y, r] of [[-40, -16, 13], [38, -28, 10], [36, 30, 13], [-24, 36, 8]]) oval(c, '#6d4f40', x, y, r);
    c.restore();
    for (const x of [-20, 20]) { oval(c, '#ffd23f', x, -34, 9, 6); oval(c, RAND, x, -34, 3, 5); }
  }

  Jagd.prototype.maleBoss = function (c) {
    const b = this.boss;
    if (!b) return;
    const { H } = this.api.groesse(), x = b.x;
    if (b.t < RUHE) return;
    if (!b.besiegt) {
      c.save(); c.translate(x, b.y + Math.sin(b.t * 1.4) * 5);
      (b.art === 'krake' ? krake : koloss)(c, b.t);
      const kopf = b.frage?.kopf;
      if (kopf) {
        c.font = "800 24px Rubik,'Trebuchet MS',sans-serif";
        const w = c.measureText(kopf).width + 24;
        kasten(c, RAND, -w / 2 - 3, -13, w + 6, 40, 11); kasten(c, '#fff', -w / 2, -10, w, 34, 9);
        schrift(c, kopf, 0, 7, w - 10, 24, '#120a1f');
      }
      if (b.blitz > 0) { c.globalAlpha = 0.5; oval(c, '#fff', 0, 0, 66); c.globalAlpha = 1; }
      c.restore();
      // Energiebalken
      kasten(c, RAND, x - 90, b.y - 88, 180, 15, 6);
      if (b.energie > 0) kasten(c, '#e5566d', x - 87, b.y - 85, 174 * b.energie / ENERGIE, 9, 4);
      // Angriffsfenster: nur ein schmaler Zeitstreifen unter dem Energiebalken
      if (b.offen > 0) kasten(c, '#ffd23f', x - 87, b.y - 69, 174 * Math.min(1, b.offen / this.fenster), 5, 2);
    }
    for (const q of b.blasen) {
      if (b.art === 'krake') { oval(c, RAND, q.x, q.y, 37); oval(c, '#bfe4ee', q.x, q.y, 33); oval(c, '#ffffffcc', q.x - 13, q.y - 16, 8, 5, -0.6); }
      else { oval(c, RAND, q.x, q.y, 39, 33, 0.2); oval(c, '#b88a6a', q.x, q.y, 35, 29, 0.2); oval(c, '#94694f', q.x + 18, q.y - 14, 6); }
      if (q.blitz > 0) oval(c, '#ffffffaa', q.x, q.y, 33);
      kasten(c, '#fff', q.x - 29, q.y - 14, 58, 28, 8);
      schrift(c, q.text, q.x, q.y, 52, 21, '#120a1f');
    }
    for (const k of b.kugeln) { oval(c, RAND, k.x, k.y, 10); oval(c, b.art === 'krake' ? '#c9a8ff' : '#ff9a5c', k.x, k.y, 7); }
  };
})(globalThis);
