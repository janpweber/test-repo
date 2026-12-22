// Oberfläche, Spielrunde und Speichern.
{
  const $ = (id) => document.getElementById(id);
  const RUNDE = 15;
  const LANGSAM = { weltraum: 9, turm: 12 }; // Sekunden, ab denen „richtig“ noch nicht als flüssig zählt
  const NAMEN = { weltraum: 'Weltraum-Shooter', turm: 'Eisturm' };
  const touch = matchMedia('(pointer: coarse)').matches;

  // ---------- Speichern ----------
  const lies = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const merke = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ohne Speicher weiterspielen */ } };
  let stand = Lernen.neuerer(lies('lernspiele.stand'), null) || Lernen.leer();
  const einst = { thema: 'potenzen', tempo: 'normal', ton: true, ...lies('lernspiele.einstellungen') };
  let trainer = new Lernen.Trainer(stand);

  // Als Artifact liegt der Stand zusätzlich im privaten Bereich des Kontos und gilt so auf allen Geräten.
  let ablage = null, wartet = 0, schreibt = false, nochmalSchreiben = false;
  async function hochladen() {
    if (!ablage) return;
    if (schreibt) { nochmalSchreiben = true; return; }
    schreibt = true;
    try { await ablage.set(JSON.parse(JSON.stringify(stand))); } catch (e) { console.warn('Stand nicht hochgeladen', e); }
    schreibt = false;
    if (nochmalSchreiben) { nochmalSchreiben = false; hochladen(); }
  }
  function speichern() {
    merke('lernspiele.stand', stand);
    clearTimeout(wartet);
    wartet = setTimeout(hochladen, 1500);
  }
  (async () => {
    if (!window.claude?.use) return;
    try {
      const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
      const id = db && user && await user.id();
      if (!id) return;
      const doc = db.doc(`data/users/${id}/lernstand`);
      const snap = await doc.get();
      if (!snap.exists && snap.metadata?.fromCache) return;
      ablage = doc;
      const fern = snap.exists ? JSON.parse(JSON.stringify(snap.data())) : null;
      const besser = Lernen.neuerer(stand, fern);
      if (besser === fern && fern) {
        stand = trainer.stand = fern;
        merke('lernspiele.stand', stand);
        if (!$('start').hidden) zeichneStart();
      } else if (stand.n) hochladen();
    } catch (e) { console.warn('Kein gemeinsamer Stand', e); }
  })();

  // ---------- Ton ----------
  let audio;
  const TOENE = { schuss: [[620, 0.07, 'square', 0.03]], sprung: [[330, 0.09, 'triangle', 0.1]], richtig: [[660, 0.1, 'triangle', 0.14], [880, 0.16, 'triangle', 0.14]], falsch: [[220, 0.16, 'triangle', 0.14], [165, 0.24, 'triangle', 0.14]] };
  function ton(name) {
    if (!einst.ton) return;
    try {
      audio ??= new AudioContext();
      if (audio.state === 'suspended') audio.resume();
      let t = audio.currentTime;
      for (const [f, d, art, laut] of TOENE[name]) {
        const o = audio.createOscillator(), g = audio.createGain();
        o.type = art; o.frequency.value = f;
        g.gain.setValueAtTime(laut, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
        o.connect(g).connect(audio.destination); o.start(t); o.stop(t + d); t += d;
      }
    } catch { /* kein Ton verfügbar */ }
  }

  // ---------- Ansichten ----------
  const zeige = (id) => { for (const m of ['start', 'spiel', 'ergebnis']) $(m).hidden = m !== id; scrollTo(0, 0); };
  const klasse = (key) => { const it = stand.items[key]; return !it ? '' : it.s < 2 ? 's1' : it.s < 4 ? 's2' : 's3'; };
  const WORT = { '': 'noch nicht dran', s1: 'wackelt', s2: 'wird besser', s3: 'sitzt' };
  const feldHtml = (key, text) => `<span class="${klasse(key)}" title="${WORT[klasse(key)]}">${text}</span>`;

  function leinwand(cv) {
    const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
    const w = Math.round(r.width * d), h = Math.round(r.height * d);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    const c = cv.getContext('2d');
    c.setTransform(d, 0, 0, d, 0, 0);
    return { c, b: r.width, h: r.height };
  }

  function zeichneStart() {
    for (const b of $('themen').children) b.setAttribute('aria-pressed', b.dataset.thema === einst.thema);
    for (const b of $('tempi').children) b.setAttribute('aria-pressed', b.dataset.tempo === einst.tempo);
    for (const name of ['weltraum', 'turm']) { const { c, b, h } = leinwand($('bild-' + name)); if (b) Spiele.bilder[name](c, b, h); }
    if (einst.thema === 'einmaleins') {
      const z = [2, 3, 4, 5, 6, 7, 8, 9, 10];
      $('karte').className = 'felder gitter';
      $('karte').innerHTML = '<span class="rand">·</span>' + z.map((n) => `<span class="rand">${n}</span>`).join('')
        + z.map((a) => `<span class="rand">${a}</span>` + z.map((b) => feldHtml(`m:${Math.min(a, b)}:${Math.max(a, b)}`, a * b)).join('')).join('');
    } else {
      $('karte').className = 'felder';
      $('karte').innerHTML = Lernen.THEMEN[einst.thema].map((k) => feldHtml(k, Lernen.kurz(k))).join('');
    }
    resetFrage(false);
  }

  let resetOffen = false;
  function resetFrage(an) { resetOffen = an; $('reset').textContent = an ? 'Wirklich alles löschen? Nochmal tippen' : 'Fortschritt zurücksetzen'; }
  $('reset').onclick = () => {
    if (!resetOffen) return resetFrage(true);
    stand = Lernen.leer(); trainer = new Lernen.Trainer(stand);
    speichern(); zeichneStart();
  };
  $('themen').onclick = (e) => { const t = e.target.dataset.thema; if (t) { einst.thema = t; merke('lernspiele.einstellungen', einst); zeichneStart(); } };
  $('tempi').onclick = (e) => { const t = e.target.dataset.tempo; if (t) { einst.tempo = t; merke('lernspiele.einstellungen', einst); zeichneStart(); } };

  // ---------- Runde ----------
  let lauf = null; // { name, spiel, nr, richtig, punkte, serie, fehler, aufgabe }
  const tasten = new Set();
  let massstab = 1, groesse = { B: 800, H: 600 };

  function messen() {
    const r = $('buehne').getBoundingClientRect();
    if (!r.width || !r.height) return;
    // Mindestens 340 × 470 Spieleinheiten; größere Bühnen zeigen mehr statt nur größer.
    massstab = Math.min(r.width / 340, r.height / 470, Math.max(1, r.height / 620));
    groesse = { B: r.width / massstab, H: r.height / massstab };
  }

  const kopfzeile = () => { $('stand').textContent = `${Math.min(RUNDE, lauf.nr)} von ${RUNDE} · ${lauf.punkte} Punkte`; };

  function tafel(frage, hinweis, falsch) {
    $('frage').textContent = frage; $('hinweis').textContent = hinweis; $('tafel').classList.toggle('falsch', falsch);
  }

  function naechsteAufgabe() {
    if (lauf.nr >= RUNDE) return abschluss();
    lauf.nr++;
    lauf.aufgabe = Lernen.aufgabe(trainer.naechste(einst.thema), lauf.spiel.optionen());
    tafel(lauf.aufgabe.frage, lauf.nr === 1 ? Spiele[lauf.name].anleitung(touch) : lauf.serie >= 3 ? `${lauf.serie} richtig in Folge` : '', false);
    lauf.spiel.neu(lauf.aufgabe);
    kopfzeile();
  }

  const api = {
    groesse: () => groesse,
    tempo: () => einst.tempo,
    ton,
    antwort(ok, sekunden) {
      const a = lauf.aufgabe;
      trainer.antwort(a.key, ok, sekunden > LANGSAM[lauf.name]);
      speichern();
      ton(ok ? 'richtig' : 'falsch');
      if (ok) {
        lauf.richtig++; lauf.serie++; lauf.punkte += 100 + 20 * Math.min(5, lauf.serie - 1);
        tafel(a.frage.replace('?', a.loesung), 'Richtig!', false);
      } else {
        lauf.serie = 0; lauf.fehler.add(a.key);
        tafel(a.erklaerung, lauf.name === 'weltraum' ? 'Jetzt das richtige Alien abschießen' : 'Schau dir die gelbe Platte an, gleich geht es weiter', true);
      }
      kopfzeile();
    },
    fertig: () => naechsteAufgabe(),
  };

  function starte(name) {
    zeige('spiel'); messen(); tasten.clear();
    lauf = { name, nr: 0, richtig: 0, punkte: 0, serie: 0, fehler: new Set(), pause: false };
    lauf.spiel = new Spiele[name](api);
    pausiere(false);
    naechsteAufgabe();
    $('feld').focus({ preventScroll: true });
    letzte = performance.now();
    cancelAnimationFrame(bild); bild = requestAnimationFrame(takt);
  }

  function pausiere(an) {
    if (!lauf) return;
    lauf.pause = an; $('pause').hidden = !an; tasten.clear();
    (an ? $('weiter') : $('feld')).focus({ preventScroll: true });
  }

  function abschluss() {
    const { name, richtig, punkte, spiel, fehler } = lauf;
    lauf = null;
    $('lob').textContent = richtig === RUNDE ? 'Alles richtig!' : richtig >= RUNDE * 0.7 ? 'Starke Runde!' : 'Geschafft!';
    $('quote').textContent = `${richtig} von ${RUNDE}`;
    $('punkte').textContent = `beim ersten Versuch richtig, ${punkte} Punkte${name === 'turm' ? `, Stufe ${spiel.stufe} erreicht` : ''}`;
    $('nochmal-block').hidden = !fehler.size;
    $('fehler').innerHTML = [...fehler].map((k) => feldHtml(k, Lernen.kurz(k))).join('');
    const anderes = name === 'turm' ? 'weltraum' : 'turm';
    $('nochmal').onclick = () => starte(name);
    $('anderes').textContent = NAMEN[anderes] + ' spielen';
    $('anderes').onclick = () => starte(anderes);
    zeige('ergebnis'); $('nochmal').focus();
  }

  let bild = 0, letzte = 0;
  function takt(jetzt) {
    if (!lauf) return;
    const dt = Math.max(0.001, Math.min(0.033, (jetzt - letzte) / 1000)); letzte = jetzt;
    if (!lauf.pause) lauf.spiel.schritt(dt, tasten);
    if (!lauf) return;
    const { c } = leinwand($('feld'));
    c.scale(massstab, massstab);
    lauf.spiel.male(c, lauf.pause ? 0 : dt);
    bild = requestAnimationFrame(takt);
  }

  // ---------- Eingabe ----------
  const heim = () => { lauf = null; zeige('start'); zeichneStart(); };
  $('los-weltraum').onclick = () => starte('weltraum');
  $('los-turm').onclick = () => starte('turm');
  $('ende').onclick = heim;
  $('heim').onclick = heim;
  $('halt').onclick = () => pausiere(true);
  $('weiter').onclick = () => pausiere(false);
  const zeigeTon = () => { $('ton').textContent = einst.ton ? 'Ton an' : 'Ton aus'; $('ton').setAttribute('aria-pressed', einst.ton); };
  $('ton').onclick = () => { einst.ton = !einst.ton; merke('lernspiele.einstellungen', einst); zeigeTon(); $('feld').focus(); };
  zeigeTon();

  const SPIELTASTEN = ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD', 'KeyW'];
  addEventListener('keydown', (e) => {
    if (!lauf || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Escape' || e.code === 'KeyP') return pausiere(!lauf.pause);
    if (lauf.pause || !SPIELTASTEN.includes(e.code) || e.target.closest?.('button')) return;
    e.preventDefault();
    tasten.add(e.code);
    if (!e.repeat) lauf.spiel.taste(e.code, true);
  });
  addEventListener('keyup', (e) => tasten.delete(e.code));
  addEventListener('blur', () => tasten.clear());
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) return;
    if (lauf) pausiere(true);
    clearTimeout(wartet); hochladen();
  });

  const zeiger = (art) => (e) => {
    if (!lauf || lauf.pause) return;
    const r = $('feld').getBoundingClientRect();
    if (art === 'runter') { try { $('feld').setPointerCapture(e.pointerId); } catch { /* egal */ } }
    lauf.spiel.zeiger(art, (e.clientX - r.left) / massstab, (e.clientY - r.top) / massstab);
  };
  $('feld').addEventListener('pointerdown', zeiger('runter'));
  $('feld').addEventListener('pointermove', zeiger('zieh'));
  $('feld').addEventListener('pointerup', zeiger('los'));

  const beobachter = new ResizeObserver(() => { if (lauf) messen(); else if (!$('start').hidden) zeichneStart(); });
  beobachter.observe(document.body);
  beobachter.observe($('buehne'));
  document.fonts?.ready.then(() => { if (!$('start').hidden) zeichneStart(); });
  zeichneStart();
  window.lernspiele = { get lauf() { return lauf; } }; // zum Testen in der Konsole
}
