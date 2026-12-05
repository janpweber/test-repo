/* Bausteine für alle Lektionen. Einbinden mit <script src="../assets/kurs.js"></script> am Ende von <body>.
   data-quiz     – Auswahlfrage. Buttons in .optionen, der richtige hat data-richtig, falsche optional data-tipp="…".
   data-rechnen  – Eingabeaufgabe. Inputs mit data-loesung, optional data-tipps='{"6":"Hinweis"}' am Container.
   data-maschine – Potenz-Maschine. Optional data-basis, data-exponent.
   data-blitz    – Blitzrunde mit zufälligen Potenz-Aufgaben. Optional data-anzahl.
   data-check    – Kurztest mit Zeitmessung. data-aufgaben='[["6 · 7","42"],…]' oder je Person '{"Kind M":[…],…}',
                   data-personen='["Kind M","Kind P","Erwachsene"]', data-titel, data-schnell (Sekunden, Standard 4),
                   data-ziel='{"name":"Papa","punkte":250}'. Am Ende Auswertung und Text zum Kopieren für Claude.
   data-quadrat  – Quadrat-Baukasten: n·n Kästchen, n mit Knöpfen 1 bis 10. Optional data-n.
   data-zehner   – Zehner-Maschine: 10 hoch n (1 bis 9), Malaufgabe, Zahl mit roten Nullen und Zahlwort. Optional data-n. */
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

  /* Kurztest mit Zeitmessung */
  for (const box of document.querySelectorAll('[data-check]')) {
    const alle = JSON.parse(box.dataset.aufgaben);
    const personen = JSON.parse(box.dataset.personen || '["Kind M","Kind P","Erwachsene"]');
    const ziel = box.dataset.ziel ? JSON.parse(box.dataset.ziel) : null;
    const titel = box.dataset.titel || 'Check';
    const schnell = +box.dataset.schnell || 4;
    const sek = ms => (ms / 1000).toLocaleString('de-DE', { maximumFractionDigits: 1 });
    let wer, liste, i, t0, log, punkte;
    const startbild = () => {
      box.innerHTML = `<p class="frage">Wer macht den Test?</p>
        <div class="optionen">${personen.map(p => `<button type="button" data-wer="${p}">${p}</button>`).join('')}</div>
        <p class="quelle">Jedes Kind macht den Test allein, ohne Zettel und ohne Hilfe.</p>`;
    };
    const zeige = () => {
      const [frage] = liste[i];
      box.innerHTML = `<p class="stand">${wer} · Aufgabe ${i + 1} von ${liste.length} · ${punkte} Punkte</p>
        <div class="zeile"><span class="term check-term">${frage} =</span><input type="text" inputmode="numeric" aria-label="Ergebnis" autocomplete="off"><button type="button" class="pruef">OK</button></div>
        <p class="rueck"></p>`;
      const inp = box.querySelector('input');
      inp.focus({ preventScroll: true });
      t0 = performance.now();
    };
    const antwort = () => {
      const inp = box.querySelector('input');
      const w = inp.value.trim().replace(/[.\s]/g, '');
      if (!w) return;
      const ms = performance.now() - t0;
      const [frage, loesung] = liste[i];
      const ok = w === loesung;
      if (ok) punkte += 10 + (ms <= schnell * 1000 ? 5 : 0);
      log.push({ frage, loesung, w, ok, ms });
      i++;
      if (i < liste.length) zeige(); else auswertung();
    };
    const auswertung = () => {
      const richtig = log.filter(x => x.ok);
      const falsch = log.filter(x => !x.ok);
      const langsam = richtig.filter(x => x.ms > schnell * 1000).sort((a, b) => b.ms - a.ms);
      const sitzt = richtig.length - langsam.length;
      const schnitt = log.reduce((s, x) => s + x.ms, 0) / log.length;
      const reko = (() => { try { return +localStorage.getItem('rekord:' + titel + ':' + wer) || 0; } catch { return 0; } })();
      const neu = punkte > reko;
      try { if (neu) localStorage.setItem('rekord:' + titel + ':' + wer, punkte); } catch {}
      const nb = t => t.replace(/ /g, '\u00a0');
      const text = `${titel}, ${wer}: ${richtig.length} von ${log.length} richtig, ${sitzt} davon schnell (bis ${schnell} s), Durchschnitt ${sek(schnitt)} s.`
        + (falsch.length ? ` Falsch: ${falsch.map(x => `${nb(x.frage)} = ${x.loesung} (getippt ${x.w})`).join('; ')}.` : ' Nichts falsch.')
        + (langsam.length ? ` Richtig, aber langsam: ${langsam.map(x => `${nb(x.frage)} (${sek(x.ms)}\u00a0s)`).join('; ')}.` : '');
      const max = log.length * 15;
      const zielText = ziel && wer !== 'Erwachsene'
        ? (punkte > ziel.punkte ? `Du hast ${ziel.name} geschlagen (${ziel.punkte} Punkte)!` : punkte === ziel.punkte ? `Gleichstand mit ${ziel.name}!` : `${ziel.name} hat ${ziel.punkte} Punkte. Dir fehlen noch ${ziel.punkte - punkte}.`)
        : '';
      box.innerHTML = `<p class="hand blau">${punkte} von ${max} Punkten${neu && reko ? ' – neuer Rekord!' : ''}${reko && !neu ? ` (dein Rekord: ${reko})` : ''}</p>
        ${zielText ? `<p><b>${zielText}</b></p>` : ''}
        <div class="check-balken" aria-hidden="true">
          <span style="flex:${sitzt}" class="b-ok"></span><span style="flex:${langsam.length}" class="b-langsam"></span><span style="flex:${falsch.length}" class="b-falsch"></span></div>
        <ul class="check-legende">
          <li><span class="punkt b-ok"></span>${sitzt} sitzen sicher (richtig und schnell)</li>
          <li><span class="punkt b-langsam"></span>${langsam.length} richtig, aber noch langsam</li>
          <li><span class="punkt b-falsch"></span>${falsch.length} falsch</li></ul>
        <p><b>Für Claude:</b> Kopiere diesen Text und schick ihn im Chat.</p>
        <p class="check-text"></p>
        <div class="zeile"><button type="button" class="kopie">Text kopieren</button><button type="button" class="nochmal">Nächstes Kind</button></div>
        <p class="rueck"></p>`;
      box.querySelector('.check-text').textContent = text;
      box.querySelector('.kopie').addEventListener('click', async () => {
        const r = box.querySelector('.rueck');
        try { await navigator.clipboard.writeText(text); melde(r, true, 'Kopiert!'); }
        catch { melde(r, false, 'Kopieren ging nicht. Markiere den Text oben und kopiere ihn selbst.'); }
      });
      box.querySelector('.nochmal').addEventListener('click', startbild);
    };
    box.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (b?.dataset.wer) {
        wer = b.dataset.wer; i = 0; log = []; punkte = 0;
        liste = (Array.isArray(alle) ? alle : alle[wer] || Object.values(alle)[0]).slice().sort(() => Math.random() - .5);
        zeige();
      } else if (b?.classList.contains('pruef')) antwort();
    });
    box.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('input')) antwort(); });
    startbild();
  }

  /* Quadrat-Baukasten */
  for (const box of document.querySelectorAll('[data-quadrat]')) {
    let n = +box.dataset.n || 4;
    box.classList.add('maschine');
    box.innerHTML = `<div class="q-kopf"><div class="m-regler"><button type="button" data-d="-" aria-label="kleiner">−</button><button type="button" data-d="+" aria-label="größer">+</button></div>
      <div class="m-ergebnis q-formel" aria-live="polite"></div></div>
      <div class="q-feld" aria-hidden="true"></div><p class="m-satz"></p>`;
    const zeichne = () => {
      const f = box.querySelector('.q-feld');
      f.style.gridTemplateColumns = `repeat(${n}, 1fr)`;
      f.innerHTML = Array.from({ length: n * n }, (_, k) => `<span class="${(Math.floor(k / n) === n - 1 || k % n === n - 1) ? 'q-neu' : ''}"></span>`).join('');
      box.querySelector('.q-formel').innerHTML = `${pot(n, 2)} = ${n} · ${n} = ${n * n}`;
      box.querySelector('.m-satz').textContent = n === 1 ? 'Ein einziges Kästchen ist auch ein Quadrat.'
        : `${n} Reihen mit je ${n} Kästchen. Die hellen Kästchen sind neu dazugekommen: ${2 * n - 1} Stück.`;
    };
    box.addEventListener('click', e => {
      const d = e.target.closest('button')?.dataset.d;
      if (d === '-') n = Math.max(1, n - 1);
      if (d === '+') n = Math.min(10, n + 1);
      if (d) zeichne();
    });
    zeichne();
  }

  /* Zehner-Maschine */
  const zahlwort = ['', 'zehn', 'hundert', 'tausend', 'zehntausend', 'hunderttausend', 'eine Million', 'zehn Millionen', 'hundert Millionen', 'eine Milliarde'];
  for (const box of document.querySelectorAll('[data-zehner]')) {
    let n = +box.dataset.n || 3;
    box.classList.add('maschine');
    box.innerHTML = `<div class="q-kopf"><div class="m-regler"><button type="button" data-d="-" aria-label="Exponent kleiner">−</button><button type="button" data-d="+" aria-label="Exponent größer">+</button></div>
      <div class="m-potenz z-potenz" aria-live="polite"></div></div>
      <div class="m-faktoren"></div><div class="z-zahl"></div><p class="m-satz"></p>`;
    const zeichne = () => {
      box.querySelector('.z-potenz').innerHTML = pot(10, n);
      box.querySelector('.m-faktoren').innerHTML = Array.from({ length: n }, () => '<span class="m-faktor">10</span>').join('<span class="m-mal">·</span>');
      const txt = de(10 ** n);
      box.querySelector('.z-zahl').innerHTML = '= ' + [...txt].map(c => c === '0' ? '<span class="rot">0</span>' : c).join('');
      box.querySelector('.m-satz').textContent = `${n} ${n === 1 ? 'Null' : 'Nullen'}, gesprochen: ${zahlwort[n]}.`;
    };
    box.addEventListener('click', e => {
      const d = e.target.closest('button')?.dataset.d;
      if (d === '-') n = Math.max(1, n - 1);
      if (d === '+') n = Math.min(9, n + 1);
      if (d) zeichne();
    });
    zeichne();
  }

  /* Aufklapper: <button data-zeige="id"> */
  for (const b of document.querySelectorAll('[data-zeige]')) {
    b.addEventListener('click', () => { document.getElementById(b.dataset.zeige).hidden = false; b.hidden = true; });
  }
}
