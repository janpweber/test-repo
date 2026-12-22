// Levelaufstieg der Weltraum-Jagd: Ist der Skill-Balken voll, steht die Welt kurz still
// und man wählt ohne Zeitdruck eines von drei Extras.
(function (root) {
  'use strict';
  const { kasten, schrift } = root.Spiele.kit;
  const Jagd = root.Spiele.jagd;
  const SPERRE = 0.4; // die ersten Sekundenbruchteile zählen nicht, damit nichts aus Versehen gewählt wird

  // max = wie oft man das Extra höchstens bekommt
  const EXTRAS = [
    { name: ['Schnelleres', 'Feuer'], wert: '+7 %', max: 4, nimm: (s) => { s.rate *= 1.07; } },
    { name: ['Stärkere', 'Schüsse'], wert: '+10 %', max: 4, nimm: (s) => { s.kraft += 0.1; } },
    { name: ['Mehr', 'Leben'], wert: '+15 %', max: 4, nimm: (s) => { s.max += 15; s.leben += 15; } },
    { name: ['Repara-', 'tur'], wert: '+30 Leben', nur: (s) => s.leben < s.max - 10, nimm: (s) => { s.leben = Math.min(s.max, s.leben + 30); } },
    { name: ['Doppel-', 'schuss'], wert: '2 Rohre', max: 1, nimm: (s) => { s.waffe = 2; } },
    { name: ['Durch-', 'schlag'], wert: 'durch Felsen', max: 1, nimm: (s) => { s.durchschlag = true; } },
    { name: ['Zeit-', 'lupe'], wert: 'Gegner −4 %', max: 3, nimm: (s) => { s.bremse *= 0.96; } },
    { name: ['Längeres', 'Boss-Fenster'], wert: '+0,25 s', max: 3, nimm: (s) => { s.fenster += 0.25; } },
  ];

  // Voller Balken ruft den Boss (boss.js); erst sein Sieg bringt das Level und das Extra.
  Jagd.prototype.laden = function (menge) {
    if (this.bossFaellig || this.boss) return;
    this.balken = Math.min(1, Math.max(0, this.balken + menge));
    if (this.balken < 0.999) return;
    this.bossFaellig = true;
    this.meldung('Boss kommt!', '#ff7a62');
  };

  // Drei Extras zur Wahl nach jedem Levelaufstieg.
  Jagd.prototype.angebot = function (titel) {
    this.genommen ??= new Map();
    const frei = EXTRAS.filter((e) => (this.genommen.get(e) || 0) < (e.max ?? Infinity) && (!e.nur || e.nur(this)));
    if (frei.length < 3) frei.push(...[{ name: ['Bonus-', 'Punkte'], wert: '+200', nimm: (s) => s.api.punkte(200) }, { name: ['Noch mehr', 'Punkte'], wert: '+300', nimm: (s) => s.api.punkte(300) }, { name: ['Super-', 'Punkte'], wert: '+400', nimm: (s) => s.api.punkte(400) }]);
    this.wahl = { titel, kacheln: frei.sort(() => Math.random() - 0.5).slice(0, 3), t: 0 };
    this.griff = null;
    this.api.ton('richtig');
  };

  Jagd.prototype.waehleExtra = function (i) {
    const e = this.wahl?.kacheln[i];
    if (!e) return;
    this.wahl = null;
    this.genommen.set(e, (this.genommen.get(e) || 0) + 1);
    e.nimm(this);
    this.meldung(`${e.name.join(e.name[0].endsWith('-') ? '' : ' ').replace('-', '')}!`);
    this.api.ton('richtig');
  };

  Jagd.prototype.kachel = function (i) {
    const { B, H } = this.api.groesse(), breite = Math.min(B - 16, 420), w = (breite - 16) / 3;
    return { x: (B - breite) / 2 + i * (w + 8), y: H * 0.4, w, h: 112 };
  };

  const { schritt, zeiger, male } = Jagd.prototype;
  Jagd.prototype.schritt = function (dt, tasten) {
    if (!this.wahl) return schritt.call(this, dt, tasten);
    this.wahl.t += dt;
  };
  Jagd.prototype.zeiger = function (art, x, y, typ, id) {
    if (!this.wahl || art === 'los' || art === 'ab') return zeiger.call(this, art, x, y, typ, id);
    if (art !== 'runter' || this.wahl.t < SPERRE) return;
    for (let i = 0; i < 3; i++) {
      const k = this.kachel(i);
      if (x >= k.x && x <= k.x + k.w && y >= k.y && y <= k.y + k.h) return this.waehleExtra(i);
    }
  };
  Jagd.prototype.taste = function (code) {
    const i = ['Digit1', 'Digit2', 'Digit3'].indexOf(code);
    if (i >= 0 && this.wahl?.t >= SPERRE) this.waehleExtra(i);
  };

  Jagd.prototype.male = function (c, dt) {
    male.call(this, c, this.wahl ? 0 : dt);
    if (!this.wahl) return;
    const { B, H } = this.api.groesse();
    c.fillStyle = '#080419b0'; c.fillRect(0, 0, B, H);
    const erste = this.kachel(0), letzte = this.kachel(2), breite = letzte.x + letzte.w - erste.x;
    schrift(c, `${this.wahl.titel} Wähle ein Extra`, B / 2, erste.y - 36, breite, 24, '#ffd23f');
    this.wahl.kacheln.forEach((e, i) => {
      const k = this.kachel(i), m = k.x + k.w / 2;
      kasten(c, '#120a1f', k.x, k.y, k.w, k.h, 14);
      kasten(c, '#eef2fb', k.x + 3, k.y + 3, k.w - 6, k.h - 6, 11);
      schrift(c, e.name[0], m, k.y + 28, k.w - 12, 19, '#120a1f');
      schrift(c, e.name[1], m, k.y + 51, k.w - 12, 19, '#120a1f');
      kasten(c, '#4f8fd8', k.x + 10, k.y + 72, k.w - 20, 28, 8);
      schrift(c, e.wert, m, k.y + 86, k.w - 26, 16, '#ffffff');
    });
  };
})(globalThis);
