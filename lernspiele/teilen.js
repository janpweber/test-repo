// Eisturm Teilen: Variante des Turms. Geteilt durch zweistellige Zahlen: Zerlegung über die Reihe und den
// Rest herleiten, beide Teile rechnen, Rechenweg als Belohnung, dann eine ähnliche Aufgabe ohne Hilfe.
(function (root) {
  'use strict';
  const { kasten, schrift } = root.Spiele.kit;
  const Turbo = root.Spiele.turbo;

  class Teilen extends Turbo {
    constructor(api) {
      super(api);
      this.nahTempo = 0.2;   // Kopfrechnen braucht Zeit: an der Aufgabe scrollt es kaum
      this.maxSchneller = 2;
      this.obenFest = 122;   // vorab gezeigte Antworten sitzen unter dem Rechenzettel
      this.zettel = []; this.fertigZeile = ''; this.karte = null;
    }
    // Zwischen zwei Aufgaben länger klettern, zwischen den Schritten nur kurz
    stufenVor(a) { return a.schritt ? 3 : 7; }

    neu(a) {
      super.neu(a);
      this.zettel = a.zettel;
      this.fertigZeile = a.vorher || '';
      // Vor der ersten Frage steht die Aufgabe allein da; vor dem Zwilling kommt der Rechenweg
      const karte = a.schritt === 0 ? { art: 'aufgabe', zeilen: [a.zettel[0]] } : a.belohnung && { art: 'weg', zeilen: a.belohnung };
      if (karte) {
        this.karte = { ...karte, t: 0 };
        this.griff = null; this.halten = false;
      }
    }

    // Solange eine Karte gezeigt wird, steht der Turm. Weiter geht es per Tippen oder Taste.
    weiter() { if (this.karte?.t > 1) this.karte = null; }
    zeiger(art, x, y, typ, id) {
      if (this.karte) { if (art === 'runter') this.weiter(); return; }
      super.zeiger(art, x, y, typ, id);
    }
    taste(code, runter) {
      if (this.karte) { if (runter) this.weiter(); return; }
      super.taste(code, runter);
    }
    schritt(dt, tasten) {
      if (this.karte) {
        this.karte.t += dt;
        if (this.karte.t > 12) this.karte = null;
        return;
      }
      super.schritt(dt, tasten);
    }

    male(c, dt) {
      super.male(c, dt);
      if (this.karte) return this.maleKarte(c);
      if (!this.zettel.length) return;
      const { B } = this.api.groesse(), x0 = 190, w = Math.min(B - x0 - 8, 300), mitte = x0 + w / 2;
      const zeilen = this.fertigZeile ? [this.fertigZeile, ...this.zettel] : this.zettel;
      kasten(c, '#eefafaf0', x0, 8, w, 12 + zeilen.length * 20, 10);
      zeilen.forEach((z, i) => {
        const alt = z.startsWith('✓'), kopf = !alt && z.endsWith('= ?');
        schrift(c, z, mitte, 24 + i * 20, w - 14, kopf ? 19 : 15, alt ? '#17703f' : '#041a20');
      });
    }

    maleKarte(c) {
      const { B, H } = this.api.groesse(), w = Math.min(B - 30, 360), x = B / 2, y = H * 0.5 - 150;
      const { art, zeilen, t } = this.karte;
      c.fillStyle = art === 'aufgabe' ? '#041a20' : '#041a20b0'; c.fillRect(0, 0, B, H);
      if (art === 'aufgabe') {
        kasten(c, '#eefafa', x - w / 2, y + 40, w, 210, 18);
        schrift(c, 'Deine Aufgabe', x, y + 80, w - 24, 22, '#041a20');
        schrift(c, zeilen[0], x, y + 148, w - 24, 56, '#041a20');
        if (t > 1) schrift(c, 'Tippen: los', x, y + 220, w - 24, 17, '#041a20');
        return;
      }
      kasten(c, '#ffe08a', x - w / 2, y, w, 290, 18);
      schrift(c, 'Geschafft!', x, y + 36, w - 24, 30, '#041a20');
      zeilen.forEach((z, i) => schrift(c, z, x, y + 88 + i * 40 + (i === 3 ? 12 : 0), w - 24, i === 3 ? 42 : 24, '#041a20'));
      if (t > 1) schrift(c, 'Tippen: weiter', x, y + 264, w - 24, 15, '#041a20');
    }
  }

  root.Spiele.teilen = Teilen;
  root.Spiele.bilder.teilen = (c, B, H) => {
    root.Spiele.bilder.turbo(c, B, H);
    const w = Math.min(B - 40, 220);
    kasten(c, '#eefafa', B / 2 - w / 2, H * 0.72, w, 46, 12);
    schrift(c, '384 : 12 = ?', B / 2, H * 0.72 + 23, w - 20, 26, '#041a20');
  };
})(globalThis);
