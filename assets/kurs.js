/* Bausteine für alle Lektionen. Einbinden mit <script src="../assets/kurs.js"></script> am Ende von <body>.
   data-quiz     – Auswahlfrage. Buttons in .optionen, der richtige hat data-richtig, falsche optional data-tipp="…".
   data-rechnen  – Eingabeaufgabe. Inputs mit data-loesung, optional data-tipps='{"6":"Hinweis"}' am Container.
   data-maschine – Potenz-Maschine. Optional data-basis, data-exponent.
   data-blitz    – Blitzrunde mit zufälligen Potenz-Aufgaben. Optional data-anzahl. */
{
  const de = n => n.toLocaleString('de-DE');
  const pot = (a, n) => `${a}<sup>${n}</sup>`;
  const lob = ['Richtig!', 'Super!', 'Genau!', 'Stark!', 'Klasse!'];
  const zufall = l => l[Math.floor(Math.random() * l.length)];
  const melde = (el, ok, text) => { el.className = 'rueck ' + (ok ? 'ok' : 'nein'); el.textContent = text; };
  const rueckFeld = box => box.querySelector('.rueck') || box.appendChild(Object.assign(document.createElement('p'), { className: 'rueck' }));

  /* Auswahlfrage */
  for (const box of document.querySelectorAll('[data-quiz]')) {
    const r = rueckFeld(box);
    box.addEventListener('click', e => {
      const b = e.target.closest('.optionen button');
      if (!b || b.disabled) return;
      if (b.hasAttribute('data-richtig')) {
        b.classList.add('richtig');
        box.querySelectorAll('.optionen button').forEach(x => x.disabled = true);
        melde(r, true, zufall(lob) + (b.dataset.erklaerung ? ' ' + b.dataset.erklaerung : ''));
      } else {
        b.classList.add('falsch'); b.disabled = true;
        melde(r, false, b.dataset.tipp || 'Noch nicht. Versuch es nochmal!');
      }
    });
  }

  /* Eingabeaufgabe */
  for (const box of document.querySelectorAll('[data-rechnen]')) {
    const r = rueckFeld(box);
    const felder = [...box.querySelectorAll('input[data-loesung]')];
    const tipps = JSON.parse(box.dataset.tipps || '{}');
    let versuche = 0;
    const pruefe = () => {
      const werte = felder.map(f => f.value.trim().replace(/[.\s]/g, ''));
      if (werte.some(w => w === '')) { melde(r, false, 'Trag zuerst etwas ein.'); return; }
      if (felder.every((f, i) => werte[i] === f.dataset.loesung)) {
        melde(r, true, zufall(lob) + (box.dataset.erklaerung ? ' ' + box.dataset.erklaerung : ''));
        felder.forEach(f => f.readOnly = true);
        return;
      }
      versuche++;
      const t = tipps[werte.join('|')];
      melde(r, false, t || (versuche > 1 && box.dataset.hilfe ? box.dataset.hilfe : 'Noch nicht. Schreib es als Malaufgabe und rechne nochmal.'));
    };
    box.querySelector('button')?.addEventListener('click', pruefe);
    felder.forEach(f => f.addEventListener('keydown', e => { if (e.key === 'Enter') pruefe(); }));
  }

  /* Potenz-Maschine */
  for (const box of document.querySelectorAll('[data-maschine]')) {
    let a = +box.dataset.basis || 2, n = +box.dataset.exponent || 3;
    box.classList.add('maschine');
    box.innerHTML = `
      <div class="m-kopf">
        <div class="m-teil"><span class="hand blau">Basis</span>
          <div class="m-regler"><button type="button" data-d="a-" aria-label="Basis kleiner">−</button><button type="button" data-d="a+" aria-label="Basis größer">+</button></div></div>
        <div class="m-potenz" aria-live="polite"></div>
        <div class="m-teil"><span class="hand rot">Exponent</span>
          <div class="m-regler"><button type="button" data-d="n-" aria-label="Exponent kleiner">−</button><button type="button" data-d="n+" aria-label="Exponent größer">+</button></div></div>
      </div>
      <div class="m-faktoren"></div>
      <div class="m-ergebnis"></div>
      <p class="m-satz"></p>`;
    const zeichne = () => {
      box.querySelector('.m-potenz').innerHTML = pot(a, n);
      box.querySelector('.m-faktoren').innerHTML = Array.from({ length: n }, () => `<span class="m-faktor">${a}</span>`).join('<span class="m-mal">·</span>');
      box.querySelector('.m-ergebnis').innerHTML = `${pot(a, n)} = ${de(a ** n)}`;
      box.querySelector('.m-satz').textContent = n === 1
        ? `Die ${a} steht nur einmal da. Es gibt nichts malzunehmen, also bleibt es ${a}.`
        : `Die ${a} steht ${n}-mal als Faktor da.`;
    };
    box.addEventListener('click', e => {
      const d = e.target.closest('button')?.dataset.d;
      if (!d) return;
      if (d === 'a-') a = Math.max(1, a - 1);
      if (d === 'a+') a = Math.min(10, a + 1);
      if (d === 'n-') n = Math.max(1, n - 1);
      if (d === 'n+') n = Math.min(6, n + 1);
      zeichne();
    });
    zeichne();
  }

  /* Blitzrunde */
  const aufgabeNeu = () => {
    const paare = [];
    for (let a = 1; a <= 10; a++) for (let n = 1; n <= 5; n++) {
      if (a ** n > 1000 || (a === 10 && n > 4)) continue;
      if (a > 5 && a < 10 && n > 2) continue;
      paare.push([a, n]);
    }
    const [a, n] = zufall(paare.filter(([a, n]) => n > 1 || Math.random() < .3));
    const art = zufall(['wert', 'wert', 'wert', 'potenz']);
    if (art === 'wert') return {
      html: `<span class="term">${pot(a, n)} =</span> <input type="text" inputmode="numeric" aria-label="Ergebnis">`,
      loesung: [String(a ** n)],
      tipp: w => (w[0] === String(a * n) && n > 1) ? `Das wäre ${a}·${n}. Bei ${pot(a, n)} steht die ${a} ${n}-mal da.` : `${pot(a, n)} = ${Array(n).fill(a).join('·')}`
    };
    const m = Math.max(n, 2);
    return {
      html: `<span class="term">${Array(m).fill(a).join(' · ')} =</span> Basis <input type="text" class="klein" inputmode="numeric" aria-label="Basis"> Exponent <input type="text" class="klein" inputmode="numeric" aria-label="Exponent">`,
      loesung: [String(a), String(m)],
      tipp: () => `Welche Zahl wird malgenommen? Das ist die Basis. Wie oft steht sie da? Das ist der Exponent.`
    };
  };
  for (const box of document.querySelectorAll('[data-blitz]')) {
    const anzahl = +box.dataset.anzahl || 8;
    let nr, richtig, akt, erster, fertig, zuletzt = '';
    box.innerHTML = `<p class="stand"></p><div class="zeile feld"></div>
      <div class="zeile" style="margin-top:10px"><button type="button" class="pruef">Prüfen</button><button type="button" class="weiter" hidden>Nächste Aufgabe</button></div>
      <p class="rueck"></p>`;
    const [stand, feld, r, bP, bW] = ['.stand', '.feld', '.rueck', '.pruef', '.weiter'].map(s => box.querySelector(s));
    const start = () => { nr = 0; richtig = 0; fertig = false; neu(); };
    const neu = () => {
      if (nr === anzahl) {
        stand.textContent = '';
        feld.innerHTML = `<p class="hand blau">Fertig! ${richtig} von ${anzahl} beim ersten Versuch richtig.</p>`;
        melde(r, true, richtig === anzahl ? 'Alles richtig. Mach die Runde in zwei Tagen nochmal!' : 'Gut geübt! Morgen nochmal, dann sitzt es noch besser.');
        bP.hidden = true; bW.hidden = false; bW.textContent = 'Neue Runde'; fertig = true; return;
      }
      nr++; erster = true;
      do akt = aufgabeNeu(); while (akt.html === zuletzt);
      zuletzt = akt.html;
      stand.textContent = `Aufgabe ${nr} von ${anzahl} · ${richtig} richtig`;
      feld.innerHTML = akt.html; r.textContent = ''; r.className = 'rueck';
      bP.hidden = false; bW.hidden = true; bW.textContent = 'Nächste Aufgabe';
      if (nr > 1) feld.querySelector('input').focus({ preventScroll: true });
    };
    const pruefe = () => {
      const w = [...feld.querySelectorAll('input')].map(i => i.value.trim().replace(/[.\s]/g, ''));
      if (w.some(x => x === '')) { melde(r, false, 'Trag zuerst etwas ein.'); return; }
      if (w.join('|') === akt.loesung.join('|')) {
        if (erster) richtig++;
        melde(r, true, zufall(lob)); bP.hidden = true; bW.hidden = false; bW.focus();
        stand.textContent = `Aufgabe ${nr} von ${anzahl} · ${richtig} richtig`;
      } else { erster = false; r.className = 'rueck nein'; r.innerHTML = akt.tipp(w); }
    };
    bP.addEventListener('click', pruefe);
    bW.addEventListener('click', () => { if (fertig) start(); else neu(); });
    box.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('input')) pruefe(); });
    start();
  }

  /* Aufklapper: <button data-zeige="id"> */
  for (const b of document.querySelectorAll('[data-zeige]')) {
    b.addEventListener('click', () => { document.getElementById(b.dataset.zeige).hidden = false; b.hidden = true; });
  }
}
