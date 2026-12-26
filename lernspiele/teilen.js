// Eisturm Teilen: Variante des Turms. Geteilt durch zweistellige Zahlen in vier Sprüngen:
// zerlegen, beide Teile rechnen, zusammenführen. Der Rechenzettel oben hält die Schritte fest.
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
      this.zettel = []; this.fertigZeile = '';
    }
    // Zwischen zwei Aufgaben länger klettern, zwischen den Schritten nur kurz
    stufenVor(a) { return a.schritt ? 3 : 7; }

    neu(a) {
      super.neu(a);
      this.zettel = a.zettel;
      this.fertigZeile = a.vorher || '';
    }

    male(c, dt) {
      super.male(c, dt);
      if (!this.zettel.length) return;
      const { B } = this.api.groesse(), x0 = 190, w = Math.min(B - x0 - 8, 300), mitte = x0 + w / 2;
      const zeilen = this.fertigZeile ? [this.fertigZeile, ...this.zettel] : this.zettel;
      kasten(c, '#eefafaf0', x0, 8, w, 12 + zeilen.length * 20, 10);
      zeilen.forEach((z, i) => {
        const alt = this.fertigZeile && i === 0, kopf = i === (this.fertigZeile ? 1 : 0);
        schrift(c, z, mitte, 24 + i * 20, w - 14, kopf ? 19 : 15, alt ? '#17703f' : '#041a20');
      });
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
