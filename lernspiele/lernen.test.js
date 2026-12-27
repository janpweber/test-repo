// Start: node --test lernspiele/lernen.test.js
const test = require('node:test');
const assert = require('node:assert');
const L = require('./lernen.js');

const zufall = (seed) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};

test('jede Aufgabe hat genau eine richtige und lauter verschiedene Antworten', () => {
  const rnd = zufall(1);
  for (const liste of Object.values(L.THEMEN)) {
    assert.equal(new Set(liste).size, liste.length);
    for (const key of liste) for (const anzahl of [3, 4]) for (let i = 0; i < 40; i++) {
      const a = L.aufgabe(key, anzahl, rnd);
      assert.equal(a.optionen.length, anzahl, key);
      assert.equal(new Set(a.optionen.map((o) => o.text)).size, anzahl, key);
      assert.equal(a.optionen.filter((o) => o.ok).length, 1, key);
    }
  }
});

test('2 · 2 · 2 · 2 bietet 4² nicht als falsche Antwort an', () => {
  for (let i = 0; i < 50; i++) assert.ok(!L.aufgabe('s:2:4', 4).optionen.some((o) => o.text === '4²'));
});

test('bei zweistelliger Basis ist keine falsche Antwort kleiner als 100', () => {
  const rnd = zufall(4);
  for (const liste of [L.THEMEN.potenzen, L.THEMEN.quadrat]) for (const key of liste.filter((k) => /^p:\d\d:/.test(k))) for (let i = 0; i < 40; i++) {
    for (const o of L.aufgabe(key, 5, rnd).optionen) assert.ok(Number(o.text.replace(/\D/g, '')) >= 100, `${key}: ${o.text}`);
  }
});

test('typischer Fehler Basis mal Exponent ist immer dabei', () => {
  assert.ok(L.aufgabe('p:5:3', 3).optionen.some((o) => o.text === '15'));
});

test('falsch beantwortete Aufgabe kommt nach drei Zügen wieder', () => {
  const t = new L.Trainer(null, { rnd: zufall(2) });
  const key = t.naechste('einmaleins');
  t.antwort(key, false);
  const folge = [1, 2, 3].map(() => { const k = t.naechste('einmaleins'); t.antwort(k, true); return k; });
  assert.equal(folge[2], key);
  assert.ok(!folge.slice(0, 2).includes(key));
});

test('schwere Reihe kommt deutlich häufiger als der Rest', () => {
  // Kind kann alles außer der 7er-Reihe (dort 30 % richtig).
  const rnd = zufall(3);
  const t = new L.Trainer(null, { rnd });
  const zaehler = {};
  for (let i = 0; i < 600; i++) {
    const k = t.naechste('einmaleins');
    if (i >= 200) zaehler[k] = (zaehler[k] || 0) + 1;
    t.antwort(k, L.gruppen(k).includes('r7') ? rnd() < 0.3 : true);
  }
  const schnitt = (f) => { const ks = L.THEMEN.einmaleins.filter(f); return ks.reduce((s, k) => s + (zaehler[k] || 0), 0) / ks.length; };
  const sieben = schnitt((k) => L.gruppen(k).includes('r7'));
  const rest = schnitt((k) => !L.gruppen(k).includes('r7'));
  console.log(`je Aufgabe: 7er-Reihe ${sieben.toFixed(1)}-mal, übrige ${rest.toFixed(1)}-mal`);
  assert.ok(sieben > 3 * rest);
  const anteil = sieben * L.THEMEN.einmaleins.filter((k) => L.gruppen(k).includes('r7')).length / 400;
  console.log(`Anteil 7er-Reihe: ${Math.round(anteil * 100)} %`);
  assert.ok(anteil < 0.75);
});

test('nie zweimal dieselbe Aufgabe direkt hintereinander', () => {
  const rnd = zufall(4);
  for (const thema of Object.keys(L.THEMEN)) {
    const t = new L.Trainer(null, { rnd });
    let vorher;
    for (let i = 0; i < 400; i++) {
      const k = t.naechste(thema);
      assert.notEqual(k, vorher);
      t.antwort(k, rnd() < 0.5);
      vorher = k;
    }
  }
});

test('1×1: nach drei gemischten Aufgaben kommt eine ganze Reihe am Stück, meist 7er oder 8er', () => {
  const zaehler = {};
  for (let seed = 1; seed <= 300; seed++) {
    const t = new L.Trainer(null, { rnd: zufall(seed * 7919) });
    const runde = Array.from({ length: 15 }, () => { const k = t.naechste('einmaleins'); t.antwort(k, true); return { k, r: t.inReihe }; });
    const reihe = runde.slice(3, 12);
    const r = reihe[0].r;
    assert.ok(r && reihe.every((x) => x.r === r));
    assert.deepEqual(reihe.map((x) => L.aufgabe(x.k, 3, Math.random, r).frage), [2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => `${n} · ${r} = ?`));
    zaehler[r] = (zaehler[r] || 0) + 1;
  }
  assert.ok(zaehler[7] + zaehler[8] > 120, JSON.stringify(zaehler));
});

test('Teilen: die Schritte entsprechen dem schriftlichen Teilen, dann folgt eine ähnliche Aufgabe', () => {
  const num = (s) => Number(s.replace(/\u202f/g, ''));
  for (let seed = 1; seed <= 2000; seed++) {
    const rnd = zufall(seed * 7919), key = L.TEILER[seed % L.TEILER.length];
    const a = L.teilAufgabe(key, rnd);
    for (const s of a.schritte) {
      assert.equal(s.optionen.length, 3, `${a.n}:${a.d} ${s.frage}`);
      assert.equal(new Set(s.optionen.map((o) => o.text)).size, 3, `${a.n}:${a.d} ${s.frage}`);
      assert.equal(s.optionen.filter((o) => o.ok).length, 1);
    }
    const [zehner, prod, rest, einer, ergebnis, zwilling] = a.schritte.map((s) => num(s.loesung));
    assert.equal(ergebnis, a.q);
    const { ziffern } = a.schritte[4];
    assert.equal(new Set(ziffern).size, 3);
    assert.ok([...String(a.q)].every((z) => ziffern.includes(Number(z))));
    assert.equal(zehner, Math.floor(Math.floor(a.n / 10) / a.d));
    assert.equal(prod, zehner * a.d);
    assert.equal(rest, Math.floor(a.n / 10) - prod);
    assert.equal(rest * 10 + a.n % 10, einer * a.d);
    assert.equal(zehner * 10 + einer, a.n / a.d);
    assert.equal(a.n2 / a.d, zwilling);
    assert.notEqual(zwilling, a.q);
  }
});

test('Zurücksetzen gewinnt gegen den älteren Stand', () => {
  const alt = { ...L.leer(1), n: 50 };
  const neu = L.leer(2);
  assert.equal(L.neuerer(alt, neu), neu);
  assert.equal(L.neuerer(neu, alt), neu);
});

test('gelöschter Spieler bleibt gelöscht, sonst gewinnt der weitere Stand', () => {
  const a = { name: 'A', stand: { ...L.leer(1), n: 5 } };
  const b = { name: 'A', stand: { ...L.leer(1), n: 9 } };
  assert.equal(L.mischeSpieler(a, b), b);
  assert.equal(L.mischeSpieler(b, a), b);
  assert.equal(L.mischeSpieler(b, { geloescht: true }).geloescht, true);
  assert.equal(L.mischeSpieler(undefined, a), a);
});

test('umgedrehte Aufgabe: genau eine Rechnung passt zum Ergebnis', () => {
  const rnd = zufall(5);
  for (const liste of Object.values(L.THEMEN)) for (const key of liste) for (let i = 0; i < 10; i++) {
    const a = L.umgekehrt(key, liste, 3, rnd);
    const rechne = (t) => { const [b, h] = t.split(/(?=[⁰¹²³⁴⁵⁶⁷⁸⁹])|\s·\s/); return t.includes('·') ? b * h : b ** [...t.slice(String(b).length)].map((z) => '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(z)).join(''); };
    assert.equal(a.optionen.length, 3, key);
    assert.equal(a.optionen.filter((o) => L.zahl(rechne(o.text)) === a.kopf).length, 1, key + ' ' + a.optionen.map((o) => o.text));
  }
});

test('Endgegner fragt die wackligste Aufgabe und nicht zweimal dieselbe', () => {
  const t = new L.Trainer(null, { rnd: zufall(6) });
  for (const k of L.THEMEN.einmaleins) t.antwort(k, true);
  t.antwort('m:7:8', false);
  const erste = t.schwerste('einmaleins');
  assert.equal(erste, 'm:7:8');
  assert.notEqual(t.schwerste('einmaleins', [erste]), erste);
});
