// Reihen-Rallye: Straßenscroller von oben. Eine 1×1-Reihe (1 bis 20) so schnell wie möglich:
// links, Mitte oder rechts wählen. Nach der Wahl beschleunigt das Auto, jeder Fehler kostet gleich viel Zeit.
(function (root) {
  'use strict';
  const { klemme, form, oval, kasten, schrift } = root.Spiele.kit;

  const ANFAHRT = { normal: 5, gewaehlt: 1.3, turbo: 0.9 }; // Sekunden vom oberen Rand bis zum Auto
  const STRAFE = 3;   // Sekunden: Crash, Öl und Matsch kosten exakt gleich viel
  const START = 3;    // Countdown
  const GELB = '#ffd166', DUNKEL = '#14202a', HELL = '#fff4e0', ROT = '#e5484d';
  const sek = (t) => `${t.toFixed(1).replace('.', ',')} s`;
  const ARTEN = ['crash', 'oel', 'matsch'];

  function auto(c, x, y, farbe, dreh = 0, gross = 1) {
    c.save(); c.translate(x, y); c.rotate(dreh); c.scale(gross, gross);
    for (const [a, b] of [[-25, -27], [17, -27], [-25, 16], [17, 16]]) kasten(c, '#111', a, b, 8, 19, 3);
    kasten(c, farbe, -21, -37, 42, 74, 15);
    kasten(c, '#bfe8ff', -15, -17, 30, 17, 6); kasten(c, '#ffffffc0', -4, -35, 8, 15, 3); kasten(c, '#8fc7e6', -14, 15, 28, 9, 4);
    oval(c, '#fff3b0', -12, -33, 4, 3); oval(c, '#fff3b0', 12, -33, 4, 3);
    c.restore();
  }

  class Rallye {
    static anleitung(touch) {
      return touch ? 'Tippe links, Mitte oder rechts.' : 'Pfeiltasten: links, oben (Mitte), rechts.';
    }
    constructor(api) {
      this.api = api;
      this.zeit = 0; this.countdown = START; this.spur = 1; this.x = 1; this.gewaehlt = false;
      this.aufgabe = null; this.weg = 0; this.rollen = 0; this.sprung = 0; this.strafe = null;
      this.serie = 0; this.verlauf = []; this.nr = 0; this.t = 0; this.fehlerZahl = 0;
    }
    optionen() { return 3; }
    neu(a) { this.aufgabe = a; this.nr++; this.weg = 0; this.gewaehlt = false; }

    masse() {
      const { B, H } = this.api.groesse(), gras = klemme(B * 0.29, 100, 190), breite = Math.min(B - gras - 8, 420);
      const bahn = breite / 3;
      return { B, H, gras, breite, bahn, x: (i) => gras + bahn * (i + 0.5), autoY: H - 132, tasteY: H - 72 };
    }

    waehle(spur) {
      if (this.strafe) return;
      this.spur = spur; this.gewaehlt = true;
    }
    zeiger(art, x) {
      if (art !== 'runter') return;
      const m = this.masse();
      this.waehle(klemme(Math.floor((x - m.gras) / m.bahn), 0, 2));
    }
    taste(code, runter) {
      if (!runter) return;
      const spur = { ArrowLeft: 0, KeyA: 0, ArrowUp: 1, ArrowDown: 1, KeyW: 1, KeyS: 1, ArrowRight: 2, KeyD: 2 }[code];
      if (spur !== undefined) this.waehle(spur);
    }

    // Wie schnell die Straße gerade läuft (Anteil der Anfahrt je Sekunde)
    tempo() {
      return 1 / (this.gewaehlt ? (this.serie >= 3 ? ANFAHRT.turbo : ANFAHRT.gewaehlt) : ANFAHRT.normal);
    }

    schritt(dt) {
      this.t += dt;
      this.x += klemme(this.spur - this.x, -dt * 9, dt * 9);
      this.sprung = Math.max(0, this.sprung - dt);
      if (this.vorbei && (this.vorbei.y += dt * 420) > this.api.groesse().H + 40) this.vorbei = null;
      if (this.countdown > 0) { this.countdown -= dt; return; }
      if (!this.aufgabe) return;
      this.zeit += dt;
      const m = this.masse();
      if (this.strafe) {
        const s = this.strafe;
        s.t += dt;
        // Während der Strafe rollt man nur langsam wieder an
        this.rollen += dt * 420 * Math.max(0, (s.t - STRAFE * 0.55) / (STRAFE * 0.45)) * 0.5;
        if (s.t >= STRAFE) { this.strafe = null; this.weg = 0; this.api.fertig(); }
        return;
      }
      const v = this.tempo();
      this.weg += v * dt;
      this.rollen += v * dt * (m.autoY + 40);
      if (this.weg < 1) return;
      // Hindernis erreicht: zählt die Spur, in der das Auto fährt bzw. die gewählt ist
      const a = this.aufgabe, o = a.optionen[this.spur], ok = !!o.ok;
      this.verlauf.push(`${a.frage.replace('?', a.loesung)}`);
      if (ok) {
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
      const m = this.masse(), { B, H, gras, breite, bahn } = m;
      // Gras mit Büschen, die mitlaufen
      c.fillStyle = '#4f9d4a'; c.fillRect(0, 0, B, H);
      for (let i = 0; i < 22; i++) oval(c, i % 2 ? '#458f41' : '#5cab55', (i * 37) % Math.max(20, gras - 14) + 6, (i * 89 + this.rollen) % (H + 40) - 20, 8, 5);
      for (let i = 0; i < 4; i++) oval(c, '#2f6b2c', 14 + (i * 53) % (gras - 20), (i * 233 + this.rollen) % (H + 60) - 30, 15, 15);
      c.fillStyle = '#565d66'; c.fillRect(gras, 0, breite, H);
      c.fillStyle = '#ffffff'; c.fillRect(gras, 0, 5, H); c.fillRect(gras + breite - 5, 0, 5, H);
      c.fillStyle = '#e9ecef';
      for (const i of [1, 2]) for (let y = -70 + (this.rollen % 70); y < H; y += 70) c.fillRect(gras + bahn * i - 3, y, 6, 36);

      const s = this.strafe, autoX = m.x(this.x);
      // Hindernisse mit den Zahlen; das richtige bekommt nach der Wahl keine Sonderfarbe
      if (this.aufgabe && this.countdown <= 0) {
        const y = -30 + Math.min(1, this.weg) * (m.autoY - 24);
        this.aufgabe.optionen.forEach((o, i) => {
          if (s && i === s.spur) return;
          this.maleHindernis(c, m, i, y, o.text);
        });
      }
      // Das übersprungene Hindernis bleibt hinter dem Auto zurück
      if (this.vorbei) this.maleHindernis(c, m, this.vorbei.spur, this.vorbei.y, this.vorbei.text);

      this.maleRivale(c, m);

      // Eigenes Auto, mit Sprung über die Rampe, Flammen beim Turbo und den drei Strafen
      let dreh = 0, gross = 1;
      if (this.sprung > 0) gross = 1 + Math.sin((this.sprung / 0.5) * Math.PI) * 0.45;
      if (s?.art === 'crash') dreh = -0.2 * Math.max(0, 1 - s.t / STRAFE);
      if (s?.art === 'oel') dreh = Math.sin(s.t * 9) * 1.3 * Math.max(0, 1 - s.t / STRAFE);
      if (s?.art === 'oel') { oval(c, '#15151a', autoX, m.autoY + 6, 48, 34); oval(c, '#6a5acd80', autoX - 10, m.autoY - 4, 16, 8); }
      if (s?.art === 'matsch') oval(c, '#7a4b25', autoX, m.autoY + 8, 52, 34);
      if (!s && this.serie >= 3 && this.gewaehlt) for (let i = 0; i < 7; i++) oval(c, i % 2 ? GELB : '#ff5a1f', autoX + Math.sin(this.t * 30 + i) * 4, m.autoY + 44 + i * 9, 11 - i, 11 - i);
      if (this.sprung > 0) oval(c, '#00000040', autoX + 8, m.autoY + 14, 24, 34);
      auto(c, autoX, m.autoY - (gross - 1) * 50, '#ff7a2a', dreh, gross);
      if (s) this.maleStrafe(c, m, autoX);

      this.maleSchild(c, m);
      this.maleZeit(c, m);
      // Tasten unten: eine je Spur
      ['◀ Links', 'Mitte', 'Rechts ▶'].forEach((t, i) => {
        const x = gras + bahn * i + 4, an = this.gewaehlt && this.spur === i;
        kasten(c, an ? GELB : HELL, x, m.tasteY, bahn - 8, 60, 14);
        schrift(c, t, x + bahn / 2 - 4, m.tasteY + 30, bahn - 14, 16, DUNKEL);
      });
      if (this.countdown > 0) {
        c.fillStyle = '#14202a90'; c.fillRect(0, 0, B, H);
        schrift(c, String(Math.ceil(this.countdown)), B / 2, H * 0.42, 200, 120, GELB);
        schrift(c, Rallye.anleitung(this.api.touch), B / 2, H * 0.42 + 90, B - 30, 20, '#ffffff');
      }
    }

    maleHindernis(c, m, spur, y, text) {
      const x = m.x(spur), w = Math.min(76, m.bahn - 8);
      kasten(c, '#00000040', x - w / 2 + 2, y - 20, w, 50, 8);
      kasten(c, '#f2f2f2', x - w / 2, y - 26, w, 50, 8);
      c.fillStyle = ROT; for (let k = 0; k * 20 < w - 8; k++) c.fillRect(x - w / 2 + k * 20 + 2, y + 14, 10, 8);
      schrift(c, text, x, y - 5, w - 8, 26, DUNKEL);
    }

    maleStrafe(c, m, autoX) {
      const s = this.strafe, y = m.autoY;
      if (s.art === 'crash') {
        for (let i = 0; i < 9; i++) { const w = i * 0.7, r = 20 + s.t * 60; if (s.t < 1) oval(c, '#d9d9d9', autoX + Math.cos(w) * r, y - 40 + Math.sin(w) * r * 0.6, 6, 6); }
      } else if (s.art === 'matsch') {
        c.globalAlpha = klemme((STRAFE - s.t) / 1, 0, 0.9);
        for (const [x, yy, r] of [[0.16, 0.14, 34], [0.82, 0.4, 46], [0.55, 0.76, 30], [0.9, 0.12, 22], [0.2, 0.62, 26], [0.6, 0.3, 18]]) {
          oval(c, '#6b3f1d', x * m.B, yy * m.H, r, r * 0.8); oval(c, '#6b3f1d', x * m.B + r, yy * m.H + r * 0.4, r * 0.35, r * 0.3);
        }
        c.globalAlpha = 1;
      }
      schrift(c, { crash: 'KRACH!', oel: 'Uiii!', matsch: 'Platsch!' }[s.art], klemme(autoX, m.gras + 70, m.B - 72), y - 92, 130, 34, GELB);
    }

    // Der Rekord fährt als Rivale mit: vorne, wenn er schneller war
    maleRivale(c, m) {
      const rekord = this.api.rekord();
      if (!rekord || this.countdown > 0 || !this.aufgabe) return;
      const ich = this.nr - 1 + (this.strafe ? 1 : this.weg), er = Math.min(20, this.zeit / rekord * 20);
      const y = klemme(m.autoY - (er - ich) * 110, 110, m.H - 110), spur = this.x > 1 ? 0 : 2;
      c.globalAlpha = 0.75;
      auto(c, m.x(spur), y, '#5b7cfa', 0, 0.8);
      c.globalAlpha = 1;
      schrift(c, 'Rekord', m.x(spur), y - 42, 70, 14, '#ffffff');
    }

    // Am Rand: die aktuelle Aufgabe groß, darunter die letzten der Reihe
    maleSchild(c, m) {
      const a = this.aufgabe, w = m.gras - 10;
      if (!a) return;
      const y = m.H * 0.34;
      kasten(c, '#7a5230', m.gras / 2 - 5, y + 80, 10, 50, 3);
      const gezeigt = this.strafe ? this.verlauf[this.verlauf.length - 1].split(' = ') : null;
      kasten(c, this.strafe ? '#ff9b8f' : HELL, 5, y, w, 92, 12);
      if (this.countdown <= 0) {
        schrift(c, gezeigt ? gezeigt[0] : a.frage.replace(' = ?', ''), m.gras / 2, y + 30, w - 8, 30, DUNKEL);
        schrift(c, gezeigt ? `= ${gezeigt[1]}` : '= ?', m.gras / 2, y + 66, w - 8, 28, DUNKEL);
      } else schrift(c, `${this.api.reihe()}er`, m.gras / 2, y + 46, w - 8, 34, DUNKEL);
      const alt = this.verlauf.slice(this.strafe ? -4 : -3, this.strafe ? -1 : undefined);
      if (!alt.length) return;
      kasten(c, '#14202ab0', 5, y + 142, w, 12 + alt.length * 22, 10);
      alt.forEach((z, i) => schrift(c, z, m.gras / 2, y + 159 + i * 22, w - 8, 15, '#ffffff'));
    }

    maleZeit(c, m) {
      const rekord = this.api.rekord(), w = m.gras - 10;
      kasten(c, '#14202ae0', 5, 8, w, rekord ? 100 : 80, 12);
      schrift(c, `${this.api.reihe()}er-Reihe`, m.gras / 2, 24, w - 8, 14, GELB);
      schrift(c, sek(this.zeit), m.gras / 2, 50, w - 8, 30, '#ffffff');
      schrift(c, `${Math.min(20, this.nr)} von 20`, m.gras / 2, 76, w - 8, 14, '#c8d3dc');
      if (rekord) schrift(c, `Rekord ${sek(rekord)}`, m.gras / 2, 96, w - 8, 13, '#9db4ff');
      if (this.strafe) schrift(c, `Strafe ${STRAFE} s`, m.gras / 2, rekord ? 130 : 110, w, 18, '#ffffff');
    }
  }

  root.Spiele.auto = Rallye;
  root.Spiele.sek = sek;
  root.Spiele.bilder.auto = (c, B, H) => {
    c.fillStyle = '#4f9d4a'; c.fillRect(0, 0, B, H);
    const g = B * 0.3, b = B - g - 10, bahn = b / 3;
    c.fillStyle = '#565d66'; c.fillRect(g, 0, b, H);
    c.fillStyle = '#e9ecef'; for (const i of [1, 2]) for (let y = 0; y < H; y += 50) c.fillRect(g + bahn * i - 3, y, 6, 26);
    ['27', '28', '35'].forEach((t, i) => { kasten(c, '#f2f2f2', g + bahn * (i + 0.5) - 28, H * 0.2, 56, 40, 8); schrift(c, t, g + bahn * (i + 0.5), H * 0.2 + 20, 50, 22, DUNKEL); });
    kasten(c, HELL, 10, H * 0.36, g - 20, 44, 10); schrift(c, '4 · 7', g / 2, H * 0.36 + 22, g - 28, 22, DUNKEL);
    auto(c, g + bahn * 1.5, H * 0.74, '#ff7a2a');
  };
})(globalThis);
