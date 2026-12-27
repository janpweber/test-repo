// Oberfläche, Spielrunde und Speichern.
{
  const $ = (id) => document.getElementById(id);
  const RUNDEN = { jagd: 15, turbo: 15, teilen: 3, auto: 20 }; // Aufgaben je Runde; beim Teilen hat jede fünf Antworten, die Eis-Ziffer, das Ergebnis-Tor und den Raketenflug
  const LANGSAM = { jagd: 7, turbo: 9 }; // Sekunden, ab denen „richtig“ noch nicht als flüssig zählt
  const NAMEN = { jagd: 'Weltraum-Jagd', turbo: 'Eisturm Turbo', teilen: 'Eisturm Teilen', auto: 'Reihen-Rallye' };
  const touch = matchMedia('(pointer: coarse)').matches;

  // ---------- Speichern ----------
  const lies = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const merke = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ohne Speicher weiterspielen */ } };
  const spieler = lies('lernspiele.spieler') || {}; // id -> { name, stand, thema, tempo } oder { geloescht }
  // Fortschritt aus der Version ohne Spielerauswahl übernehmen.
  const alt = lies('lernspiele.stand');
  if (alt?.n && !Object.keys(spieler).length) spieler.erster = { name: 'Spieler 1', stand: alt };

  const einst = { reihe: 7, thema: 'potenzen', tempo: 'normal', schiff: 's1', ton: lies('lernspiele.ton') ?? true };
  const aktive = () => Object.entries(spieler).filter(([, p]) => !p.geloescht);
  let wer = null, stand = Lernen.leer(), trainer = new Lernen.Trainer(stand);
  function waehle(id) {
    wer = spieler[id] && !spieler[id].geloescht ? id : null;
    const p = wer && spieler[wer];
    stand = p ? p.stand : Lernen.leer();
    trainer = new Lernen.Trainer(stand);
    if (p) { einst.thema = p.thema || 'potenzen'; einst.tempo = p.tempo || 'normal'; einst.schiff = p.schiff || 's1'; }
    merke('lernspiele.aktiv', wer);
  }
  waehle(lies('lernspiele.aktiv') ?? aktive()[0]?.[0]);

  // Als Artifact liegt jeder Spieler zusätzlich im privaten Bereich des Kontos und gilt so auf allen Geräten.
  let ablage = null, wartet = 0, schreibt = false;
  const offeneIds = new Set();
  async function hochladen() {
    if (!ablage || schreibt) return;
    schreibt = true;
    for (const id of [...offeneIds]) {
      offeneIds.delete(id);
      try { await ablage.doc(id).set(JSON.parse(JSON.stringify(spieler[id]))); } catch (e) { console.warn('Stand nicht hochgeladen', e); }
    }
    schreibt = false;
    if (offeneIds.size) hochladen();
  }
  function speichern() {
    merke('lernspiele.spieler', spieler);
    if (wer) offeneIds.add(wer);
    for (const [id, p] of Object.entries(spieler)) if (p.geloescht) offeneIds.add(id);
    clearTimeout(wartet);
    wartet = setTimeout(hochladen, 1500);
  }
  (async () => {
    if (!window.claude?.use) return;
    try {
      const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
      const id = db && user && await user.id();
      if (!id) return;
      const sammlung = db.collection(`data/users/${id}`);
      const snap = await sammlung.get();
      if (!snap.docs.length && snap.metadata?.fromCache) return;
      ablage = sammlung;
      const fern = {};
      for (const d of snap.docs) {
        const p = JSON.parse(JSON.stringify(d.data()));
        if (p.geloescht || p.name) fern[d.id] = p;
      }
      let neues = false;
      for (const k of new Set([...Object.keys(spieler), ...Object.keys(fern)])) {
        const besser = Lernen.mischeSpieler(spieler[k], fern[k]);
        if (besser !== fern[k]) offeneIds.add(k);
        else if (k !== wer || !lauf) { spieler[k] = besser; neues = true; }
      }
      if (neues) {
        merke('lernspiele.spieler', spieler);
        if (!lauf) { waehle(wer ?? aktive()[0]?.[0]); if (!$('start').hidden) zeichneStart(); }
      }
      hochladen();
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
  const zeige = (id) => { for (const m of ['start', 'reihen', 'spiel', 'ergebnis']) $(m).hidden = m !== id; scrollTo(0, 0); };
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

  function zeichneSpieler() {
    const liste = aktive();
    $('spielerliste').replaceChildren(...liste.map(([id, p]) => {
      const k = document.createElement('button');
      k.textContent = p.pokale ? `${p.name} · ${p.pokale} ${p.pokale > 1 ? 'Pokale' : 'Pokal'}` : p.name; k.dataset.id = id; k.setAttribute('aria-pressed', id === wer);
      return k;
    }));
    const plus = document.createElement('button');
    plus.textContent = '+ Neu'; plus.dataset.neu = '1';
    $('spielerliste').append(plus);
    $('neu').hidden = liste.length > 0 && !neuOffen;
    $('weg').hidden = !wer;
  }

  function zeichneStart() {
    zeichneSpieler();
    for (const b of $('schiffe').children) {
      b.setAttribute('aria-pressed', b.dataset.schiff === einst.schiff);
      const { c, b: w, h } = leinwand(b.firstElementChild);
      if (w) Spiele.maleSchiff(c, w, h, b.dataset.schiff);
    }
    $('sitzt-titel').textContent = wer ? `Was bei ${spieler[wer].name} schon sitzt` : 'Was schon sitzt';
    for (const b of $('themen').children) b.setAttribute('aria-pressed', b.dataset.thema === einst.thema);
    for (const b of $('tempi').children) b.setAttribute('aria-pressed', b.dataset.tempo === einst.tempo);
    for (const name of ['jagd', 'turbo', 'teilen', 'auto']) { const { c, b, h } = leinwand($('bild-' + name)); if (b) Spiele.bilder[name](c, b, h); }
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

  // Löschen braucht zweimal Tippen.
  let offen = null;
  function resetFrage(welche) {
    offen = welche || null;
    $('reset').textContent = offen === 'reset' ? 'Wirklich alles löschen? Nochmal tippen' : 'Fortschritt zurücksetzen';
    $('weg').textContent = offen === 'weg' ? `${spieler[wer].name} wirklich entfernen? Nochmal tippen` : 'Spieler entfernen';
  }
  $('reset').onclick = () => {
    if (!wer) return;
    if (offen !== 'reset') return resetFrage('reset');
    stand = spieler[wer].stand = Lernen.leer(); trainer = new Lernen.Trainer(stand);
    speichern(); zeichneStart();
  };
  $('weg').onclick = () => {
    if (offen !== 'weg') return resetFrage('weg');
    spieler[wer] = { geloescht: true };
    speichern();
    waehle(aktive()[0]?.[0] ?? null); zeichneStart();
  };
  let neuOffen = false;
  $('spielerliste').onclick = (e) => {
    if (e.target.dataset.neu) { neuOffen = true; zeichneSpieler(); $('name').focus(); }
    else if (e.target.dataset.id) { neuOffen = false; waehle(e.target.dataset.id); zeichneStart(); }
  };
  $('neu').onsubmit = (e) => {
    e.preventDefault();
    const name = $('name').value.trim();
    if (!name) return $('name').focus();
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    spieler[id] = { name, stand: Lernen.leer(), thema: einst.thema, tempo: einst.tempo };
    $('name').value = ''; neuOffen = false;
    waehle(id); speichern(); zeichneStart();
  };
  $('schiffe').onclick = (e) => { const k = e.target.closest('button'); if (k) stelle('schiff', k.dataset.schiff); };
  const stelle = (feld, wert) => { einst[feld] = wert; if (wer) { spieler[wer][feld] = wert; speichern(); } zeichneStart(); };
  $('themen').onclick = (e) => { const t = e.target.dataset.thema; if (t) stelle('thema', t); };
  $('tempi').onclick = (e) => { const t = e.target.dataset.tempo; if (t) stelle('tempo', t); };

  // ---------- Runde ----------
  let lauf = null; // { name, spiel, nr, richtig, punkte, serie, fehler, aufgabe }
  const tasten = new Set();
  let massstab = 1, groesse = { B: 800, H: 600 };

  function messen() {
    const r = $('buehne').getBoundingClientRect();
    if (!r.width || !r.height) return;
    // Mindestens 340 × 470 Spieleinheiten; größere Bühnen zeigen mehr statt nur größer.
    massstab = Math.min(r.width / 340, r.height / 470, Math.max(1, r.height / 620)) * (lauf?.spiel.constructor.ZOOM || 1);
    groesse = { B: r.width / massstab, H: r.height / massstab };
  }

  const kopfzeile = () => { $('stand').textContent = `${Math.min(RUNDEN[lauf.name], lauf.nr)} von ${RUNDEN[lauf.name]} · ${lauf.punkte} Punkte`; };

  // Sichtbar zeichnet das Spiel das Schild; #tafel liest nur der Screenreader.
  function tafel(frage, hinweis, falsch) {
    lauf.tafel = { frage, hinweis, falsch };
    $('frage').textContent = frage; $('hinweis').textContent = hinweis; $('tafel').classList.toggle('falsch', falsch);
  }

  // Teilen: erst alle Schritte einer Aufgabe, dann wird sie gewertet und die nächste gestellt.
  function naechsterSchritt() {
    const teil = lauf.teil;
    let vorher = '';
    if (!teil || teil.i >= teil.schritte.length) {
      if (teil) {
        if (!teil.falsch) { trainer.antwort(teil.key, true); lauf.richtig++; lauf.serie++; }
        lauf.beantwortet++; speichern(); kopfzeile();
        vorher = `✓ ${teil.ergebnis}`;
      }
      if (lauf.nr >= RUNDEN[lauf.name]) return abschluss();
      lauf.nr++;
      lauf.teil = { ...Lernen.teilAufgabe(trainer.naechste('teilen')), i: 0, falsch: false };
    }
    lauf.aufgabe = { ...lauf.teil.schritte[lauf.teil.i++], vorher };
    tafel(lauf.aufgabe.frage, '', false);
    lauf.spiel.neu(lauf.aufgabe);
    kopfzeile();
  }

  // ---------- Reihen-Rallye: Reihe wählen, Bestenliste je Reihe ----------
  // Die besten Zeiten aller Spieler für eine Reihe
  const bestenliste = (reihe) => aktive().flatMap(([id, p]) => (p.zeiten?.[reihe] || []).map((t) => ({ id, name: p.name, t })))
    .sort((a, b) => a.t - b.t).slice(0, 5);
  function zeigeBesten(ziel, reihe, neu) {
    const liste = bestenliste(reihe);
    ziel.replaceChildren(...(liste.length ? liste : [null]).map((e) => {
      const li = document.createElement('li');
      if (!e) { li.textContent = 'Noch keine Zeit. Fahr die erste!'; li.className = 'leer'; return li; }
      const name = document.createElement('span'), zeit = document.createElement('b');
      name.textContent = e.name; zeit.textContent = Spiele.sek(e.t);
      li.append(name, zeit);
      if (e.id === wer && e.t === neu) li.className = 'neu';
      return li;
    }));
  }
  function zeichneReihen() {
    $('reihenwahl').replaceChildren(...Array.from({ length: 19 }, (_, i) => {
      const r = i + 2, k = document.createElement('button'), beste = bestenliste(r)[0];
      k.dataset.reihe = r; k.setAttribute('aria-pressed', r === einst.reihe);
      k.innerHTML = `<b>${r}</b><em aria-label="Stufe ${Spiele.welt(r).stufe + 1} von 5">${'★'.repeat(Spiele.welt(r).stufe + 1)}</em><small>${beste ? Spiele.sek(beste.t) : '–'}</small>`;
      return k;
    }));
    $('besten-titel').textContent = `Bestenliste ${einst.reihe}er-Reihe`;
    zeigeBesten($('besten'), einst.reihe);
    $('rallye-los').textContent = `${einst.reihe}er-Reihe fahren: ${Spiele.welt(einst.reihe).name}`;
  }
  function waehleReihe() {
    if (!wer) return starte('auto');
    zeige('reihen'); zeichneReihen();
  }
  $('reihenwahl').onclick = (e) => { const k = e.target.closest('button'); if (k) { einst.reihe = Number(k.dataset.reihe); zeichneReihen(); } };

  function naechsteRallye() {
    if (lauf.nr >= RUNDEN.auto) return abschluss();
    lauf.nr++;
    const r = lauf.reihe, key = `m:${Math.min(lauf.nr, r)}:${Math.max(lauf.nr, r)}`;
    lauf.aufgabe = Lernen.aufgabe(key, 3, Math.random, r);
    tafel(lauf.aufgabe.frage, '', false);
    lauf.spiel.neu(lauf.aufgabe);
    kopfzeile();
  }

  function naechsteAufgabe() {
    if (lauf.name === 'auto') return naechsteRallye();
    if (lauf.name === 'teilen') return naechsterSchritt();
    if (lauf.nr >= RUNDEN[lauf.name]) return abschluss();
    lauf.nr++;
    const key = trainer.naechste(einst.thema);
    lauf.aufgabe = Lernen.aufgabe(key, lauf.spiel.optionen(), Math.random, trainer.inReihe);
    tafel(lauf.aufgabe.frage, lauf.nr === 1 ? Spiele[lauf.name].anleitung(touch) : lauf.serie >= 3 ? `${lauf.serie} richtig in Folge` : '', false);
    lauf.spiel.neu(lauf.aufgabe);
    kopfzeile();
  }

  const api = {
    groesse: () => groesse,
    tempo: () => einst.tempo,
    schiff: () => einst.schiff,
    tafel: () => lauf?.tafel,
    touch,
    ton,
    reihe: () => lauf?.reihe,
    rekord: () => lauf?.rekord,
    punkte(n) { lauf.punkte += n; kopfzeile(); },
    antwort(ok, sekunden, grund = '', wahl = null) {
      const a = lauf.aufgabe;
      if (lauf.name === 'auto') {
        // Nach einem Fehler wird dieselbe Aufgabe wiederholt: gewertet wird nur der erste Versuch
        if (lauf.versucht === lauf.nr) {
          if (ok) lauf.punkte += 50;
          ton(ok ? 'richtig' : 'falsch'); kopfzeile();
          return;
        }
        lauf.versucht = lauf.nr;
      }
      lauf.protokoll.push({ frage: a.protokoll || a.frage, optionen: a.optionen, wahl, ok });
      if (lauf.teil) {
        // Ein Fehler in irgendeinem Schritt: dieser Teiler zählt als noch wackelig
        if (ok) lauf.punkte += 50;
        else {
          if (!lauf.teil.falsch) { trainer.antwort(a.key, false); lauf.fehler.add(a.key); }
          lauf.teil.falsch = true; lauf.serie = 0;
        }
        speichern(); ton(ok ? 'richtig' : 'falsch'); kopfzeile();
        return;
      }
      lauf.beantwortet++;
      trainer.antwort(a.key, ok, sekunden > LANGSAM[lauf.name]);
      speichern();
      ton(ok ? 'richtig' : 'falsch');
      if (ok) {
        lauf.richtig++; lauf.serie++; lauf.punkte += 100 + 20 * Math.min(5, lauf.serie - 1);
        tafel(a.frage.replace('?', a.loesung), 'Richtig!', false);
      } else {
        lauf.serie = 0; lauf.fehler.add(a.key);
        tafel(a.erklaerung, lauf.name === 'jagd' ? grund : '', true);
      }
      kopfzeile();
    },
    fertig: () => naechsteAufgabe(),
    verloren: () => abschluss(true),
    // Endgegner: Aufgaben zählen für den Lernstand, aber nicht für die 15 der Runde.
    bossAufgabe(umgedreht, ausser) {
      const key = trainer.schwerste(einst.thema, ausser);
      if (umgedreht) return Lernen.umgekehrt(key, Lernen.THEMEN[einst.thema], 3);
      const a = Lernen.aufgabe(key, 3);
      return { ...a, kopf: a.frage, loesung: a.frage.replace('?', a.loesung) };
    },
    bossAntwort(ok, f, umgedreht, wahl) {
      lauf.protokoll.push({ frage: umgedreht ? `? = ${f.kopf}` : f.kopf, optionen: f.optionen, wahl, ok });
      trainer.antwort(f.key, ok);
      if (ok) lauf.punkte += 100; else lauf.fehler.add(f.key);
      speichern(); kopfzeile();
    },
    pokal() { spieler[wer].pokale = (spieler[wer].pokale || 0) + 1; speichern(); },
  };

  function starte(name) {
    if (!wer) { zeige('start'); neuOffen = true; zeichneSpieler(); $('name').focus(); return; }
    zeige('spiel'); messen(); tasten.clear();
    lauf = { name, nr: 0, beantwortet: 0, richtig: 0, punkte: 0, serie: 0, fehler: new Set(), protokoll: [], pause: false };
    trainer.neueRunde();
    if (name === 'auto') { lauf.reihe = einst.reihe; lauf.rekord = bestenliste(einst.reihe)[0]?.t; }
    lauf.spiel = new Spiele[name](api);
    messen();
    pausiere(false);
    naechsteAufgabe();
    $('feld').focus({ preventScroll: true });
    letzte = performance.now();
    cancelAnimationFrame(bild); bild = requestAnimationFrame(takt);
  }

  function pausiere(an) {
    if (!lauf) return;
    lauf.pause = an; $('pause').hidden = !an; tasten.clear(); Object.assign(lauf.spiel, { halten: false, griff: null, feuerFinger: null });
    (an ? $('weiter') : $('feld')).focus({ preventScroll: true });
  }

  // Was muss man eintippen? Eine Zahl, eine Potenz (Grundzahl, Hochzahl) oder zwei Faktoren.
  const HOCHZAHLEN = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  function eingabeArt(text) {
    const t = text.replace(/\u202f/g, '');
    let m;
    if (/^\d+$/.test(t)) return { werte: [Number(t)] };
    if ((m = t.match(/^(\d+)([⁰¹²³⁴⁵⁶⁷⁸⁹]+)$/))) return { zeichen: '^', werte: [Number(m[1]), Number([...m[2]].map((z) => HOCHZAHLEN.indexOf(z)).join(''))] };
    if ((m = t.match(/^(\d+) · (\d+)$/))) return { zeichen: '·', werte: [Number(m[1]), Number(m[2])] };
    return null;
  }
  function stimmt({ zeichen, werte }, [a, b], jedeSchreibweise) {
    const [x, y] = werte;
    if (!zeichen) return a === x;
    if (zeichen === '^') return jedeSchreibweise ? b > 1 && a ** b === x ** y : a === x && b === y;
    if (jedeSchreibweise) return a > 1 && b > 1 && a * b === x * y;
    return (a === x && b === y) || (a === y && b === x);
  }

  // Endbildschirm: Fehler stehen rot mit der eigenen Wahl da und müssen antippend korrigiert werden,
  // vorher geht es nicht weiter. Die Lösung wird dabei nicht verraten.
  function zeigeListe(protokoll) {
    const richtig = (p) => p.optionen.find((o) => o.ok).text;
    const offen = () => protokoll.filter((p) => !p.ok && !p.korrigiert).length;
    const sperren = () => {
      const n = offen();
      for (const id of ['nochmal', 'anderes', 'heim']) $(id).disabled = n > 0;
      $('offen').hidden = !n;
      $('offen').textContent = `Tipp die roten Aufgaben an und löse sie richtig (noch ${n}). Dann geht es weiter.`;
    };
    const eintrag = (p, li) => {
      const gut = p.ok || p.korrigiert;
      const text = gut ? p.frage.replace('?', richtig(p)) : p.wahl === null ? `${p.frage} verpasst` : p.frage.replace('?', p.wahl);
      li.className = p.ok ? 'gut' : p.korrigiert ? 'korrigiert' : 'daneben';
      const inhalt = `<b aria-label="${gut ? 'richtig' : 'falsch'}">${gut ? '✓' : '✗'}</b> ${text}`;
      li.innerHTML = gut ? inhalt : `<button type="button">${inhalt}</button>`;
      if (!gut) li.firstChild.onclick = () => frage(p, li);
    };
    const geschafft = (p, li) => { p.korrigiert = true; ton('richtig'); eintrag(p, li); $('korrektur').hidden = true; sperren(); };
    // Zweiter Anlauf: Auswahlknöpfe
    function auswahl(p, li) {
      const falsche = p.optionen.filter((o) => !o.ok).sort(() => Math.random() - 0.5).slice(0, 3);
      const wahl = [...falsche, p.optionen.find((o) => o.ok)].sort(() => Math.random() - 0.5);
      $('k-eingabe').hidden = true;
      $('k-optionen').replaceChildren(...wahl.map((o) => {
        const b = document.createElement('button');
        b.type = 'button'; b.textContent = o.text;
        b.onclick = () => {
          if (!o.ok) { b.disabled = true; b.classList.add('nein'); ton('falsch'); return; }
          geschafft(p, li);
        };
        return b;
      }));
    }
    // Erster Anlauf: selbst eintippen (Ziffernblock). Potenzen und Malaufgaben haben zwei Felder.
    function frage(p, li) {
      $('korrektur').hidden = false;
      $('k-frage').textContent = p.frage;
      $('k-optionen').replaceChildren();
      const art = eingabeArt(richtig(p));
      if (!art) return auswahl(p, li);
      const feld = (name) => Object.assign(document.createElement('input'), { type: 'text', inputMode: 'numeric', pattern: '[0-9]*', autocomplete: 'off', required: true, ariaLabel: name });
      const felder = art.zeichen ? [feld(art.zeichen === '^' ? 'Grundzahl' : 'erste Zahl'), feld(art.zeichen === '^' ? 'Hochzahl' : 'zweite Zahl')] : [feld('Ergebnis')];
      const teile = [...felder];
      if (art.zeichen === '^') felder[1].className = 'hoch';
      if (art.zeichen === '·') teile.splice(1, 0, '·');
      const los = Object.assign(document.createElement('button'), { type: 'submit', textContent: 'Prüfen' });
      const form = $('k-eingabe');
      form.hidden = false;
      form.replaceChildren(...teile, los);
      form.onsubmit = (e) => {
        e.preventDefault();
        const zahlen = felder.map((f) => Number(f.value.replace(/\D/g, '')));
        // „? = 81“ hat mehrere richtige Schreibweisen; sonst zählt genau die gesuchte
        if (stimmt(art, zahlen, p.frage.startsWith('?'))) return geschafft(p, li);
        ton('falsch'); auswahl(p, li);
      };
      felder[0].focus({ preventScroll: true });
      $('korrektur').scrollIntoView({ block: 'nearest' });
    }
    $('korrektur').hidden = true;
    $('liste').replaceChildren(...protokoll.map((p) => { const li = document.createElement('li'); eintrag(p, li); return li; }));
    sperren();
  }

  function abschluss(verloren = false) {
    const { name, richtig, punkte, spiel, fehler, beantwortet, protokoll } = lauf;
    const von = verloren ? beantwortet : RUNDEN[name];
    const { reihe, rekord } = lauf, zeit = name === 'auto' ? Math.round(spiel.zeit * 10) / 10 : 0;
    if (name === 'auto') {
      const zeiten = ((spieler[wer].zeiten ??= {})[reihe] ??= []);
      zeiten.push(zeit); zeiten.sort((a, b) => a - b); zeiten.splice(5);
      speichern();
    }
    lauf = null;
    $('rallye').hidden = name !== 'auto';
    if (name === 'auto') {
      $('rallye-zeit').textContent = `${reihe}er-Reihe in ${Spiele.sek(zeit)}${!rekord || zeit < rekord ? ' – neuer Rekord!' : ''}`;
      zeigeBesten($('rallye-besten'), reihe, zeit);
    }
    $('lob').textContent = verloren ? `${name === 'jagd' ? 'Raumschiff kaputt' : 'Abgestürzt'}, ${spieler[wer].name}!` : `${richtig === von && !verloren ? 'Alles richtig' : richtig >= RUNDEN[name] * 0.7 ? 'Starke Runde' : 'Geschafft'}, ${spieler[wer].name}!`;
    $('quote').textContent = `${richtig} von ${von}`;
    $('punkte').textContent = `beim ersten Versuch richtig, ${punkte} Punkte${name === 'turbo' || name === 'teilen' ? `, Etage ${spiel.stufe} erreicht` : ''}`;
    $('nochmal-block').hidden = !fehler.size;
    $('fehler').innerHTML = [...fehler].map((k) => feldHtml(k, Lernen.kurz(k))).join('');
    // Alle gerechneten Aufgaben in der Reihenfolge, in der sie kamen (Boss-Fragen eingeschlossen)
    const treffer = protokoll.filter((p) => p.ok).length;
    $('liste-block').hidden = !protokoll.length;
    $('liste-titel').textContent = `Deine Aufgaben: ${protokoll.length} gerechnet, ${treffer} richtig, ${protokoll.length - treffer} falsch`;
    zeigeListe(protokoll);
    const anderes = name === 'jagd' ? 'turbo' : 'jagd';
    $('nochmal').onclick = () => starte(name);
    $('reihe-neu').onclick = waehleReihe;
    $('anderes').textContent = NAMEN[anderes] + ' spielen';
    $('anderes').onclick = () => starte(anderes);
    zeige('ergebnis'); $('ergebnis').scrollIntoView(); if (!$('nochmal').disabled) $('nochmal').focus();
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
  $('los-jagd').onclick = () => starte('jagd');
  $('los-turbo').onclick = () => starte('turbo');
  $('los-teilen').onclick = () => starte('teilen');
  $('los-auto').onclick = waehleReihe;
  $('rallye-los').onclick = () => starte('auto');
  $('reihen-heim').onclick = () => heim();
  $('ende').onclick = heim;
  $('heim').onclick = heim;
  $('halt').onclick = () => pausiere(true);
  $('weiter').onclick = () => pausiere(false);
  const zeigeTon = () => { $('ton').textContent = einst.ton ? 'Ton an' : 'Ton aus'; $('ton').setAttribute('aria-pressed', einst.ton); };
  $('ton').onclick = () => { einst.ton = !einst.ton; merke('lernspiele.ton', einst.ton); zeigeTon(); $('feld').focus(); };
  zeigeTon();

  const SPIELTASTEN = ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD', 'KeyW', 'KeyS'];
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
    lauf.spiel.zeiger(art, (e.clientX - r.left) / massstab, (e.clientY - r.top) / massstab, e.pointerType, e.pointerId);
  };
  $('feld').addEventListener('pointerdown', zeiger('runter'));
  $('feld').addEventListener('pointermove', zeiger('zieh'));
  $('feld').addEventListener('pointerup', zeiger('los'));
  $('feld').addEventListener('pointercancel', zeiger('ab'));

  const beobachter = new ResizeObserver(() => { if (lauf) messen(); else if (!$('start').hidden) zeichneStart(); });
  beobachter.observe(document.body);
  beobachter.observe($('buehne'));
  document.fonts?.ready.then(() => { if (!$('start').hidden) zeichneStart(); });
  zeichneStart();
  window.lernspiele = { get lauf() { return lauf; } }; // zum Testen in der Konsole
}
