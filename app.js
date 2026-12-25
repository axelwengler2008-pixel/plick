(function () {
  'use strict';
  const C = window.Core, app = document.getElementById('app'), dlg = document.getElementById('dlg');
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem('nordhavn.' + k)) || d; } catch { return d; } };
  const save = (k, v) => localStorage.setItem('nordhavn.' + k, JSON.stringify(v));
  const time = (t) => new Date(t).toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' });
  const link = (h) => location.href.split('#')[0] + '#' + h;
  let cards = load('cards', []), stream = null, clock = null;

  const crest = `<svg class="crest" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="M27 42l2-22h6l2 22zM26 20h12l-6-7z" fill="currentColor"/><path d="M8 24l16 0M40 24h16M12 17l13 4M39 21l13-4" stroke="currentColor" stroke-width="2.5"/><path d="M8 45q6-6 12 0t12 0 12 0 12 0M14 52q5-5 9 0t9 0 9 0 9 0" fill="none" stroke="currentColor" stroke-width="2.5"/></svg>`;

  function qr(text) {
    const q = qrcode(0, 'L'); q.addData(text, 'Byte'); q.make();
    return `<div class="qr" role="img" aria-label="QR-kod">${q.createSvgTag({ cellSize: 4, margin: 16, scalable: true })}</div>`;
  }

  // Tecknade figurer ur ett frö. Foton stöds medvetet inte.
  function avatar(seed) {
    const p = (a, d) => a[Math.floor(seed / d) % a.length];
    const skin = p(['#f3c9a5', '#d99e73', '#a86b45', '#6f4630', '#8fc7bd'], 1), hair = p(['#20343b', '#c65a2e', '#e8b84a', '#7b4b8a', '#f4efe2'], 5);
    const coat = p(['#e8573a', '#f0b83f', '#2f7f86', '#7b4b8a'], 25), bg = p(['#bfe0dc', '#ffd9a8', '#d8cdea'], 100);
    const hat = p([
      `<path d="M28 42q22-34 44 0z" fill="${hair}"/>`,
      `<path d="M26 40h48l-5-18H31z" fill="${coat}"/><path d="M22 40h56v6H22z" fill="#20343b"/>`,
      `<path d="M27 58V42q23-32 46 0v16l-7-14H34z" fill="${hair}"/>`,
      `<path d="M28 41q22-30 44 0z" fill="${coat}"/><circle cx="50" cy="21" r="6" fill="#f4efe2"/><path d="M27 38h46v7H27z" fill="#f4efe2"/>`], 300);
    const eyes = p([
      '<circle cx="42" cy="53" r="3"/><circle cx="58" cy="53" r="3"/>',
      '<g fill="none" stroke="#20343b" stroke-width="2.5"><circle cx="41" cy="53" r="7"/><circle cx="59" cy="53" r="7"/><path d="M48 53h4"/></g><circle cx="41" cy="53" r="2"/><circle cx="59" cy="53" r="2"/>',
      '<circle cx="42" cy="53" r="3"/><path d="M52 47h13v9q-7 6-13 0zM30 44l24 5" stroke="#20343b" stroke-width="2"/>'], 1200);
    const mouth = p(['<path d="M43 66q7 6 14 0" fill="none" stroke="#20343b" stroke-width="2.5"/>', '<path d="M38 65q6-6 12-1 6-5 12 1-6 5-12 1-6 4-12-1z"/>', '<path d="M44 67h12" stroke="#20343b" stroke-width="2.5"/>'], 3600);
    return `<svg class="avatar" viewBox="0 0 100 100" role="img" aria-label="Tecknad figur"><path fill="${bg}" d="M0 0h100v100H0z"/><path d="M14 100q4-24 36-24t36 24z" fill="${coat}"/><path d="M43 68h14v14q-7 5-14 0z" fill="${skin}"/><ellipse cx="50" cy="53" rx="21" ry="24" fill="${skin}"/>${hat}<g fill="#20343b">${eyes}${mouth}</g></svg>`;
  }

  const cardHtml = (c) => `<article class="card"><div class="ribbon">Spelkort <span>ej id-handling</span></div>
    <header>${crest}<div><b>Republiken Nordhavn</b><small>Påhittat land, riktigt äventyr</small></div></header>
    <div class="who">${avatar(c.seed)}<div><h2>${esc(c.name)}</h2><p>${esc(c.job)}</p></div></div>
    <dl><div><dt>Hemstad</dt><dd>${esc(c.town)}</dd></div><div><dt>Behörighet</dt><dd class="lvl" aria-label="Nivå ${c.level} av 5">${'<i class="on"></i>'.repeat(c.level)}${'<i></i>'.repeat(5 - c.level)}</dd></div>
    <div class="wide"><dt>Spelnummer</dt><dd class="num">${esc(c.id)}</dd></div></dl>
    ${qr(C.cardQr(c))}
    <div class="sea" aria-hidden="true"></div><p class="live">Uppdaterat <time id="clock"></time></p></article>`;

  function tick() {
    const el = document.getElementById('clock');
    if (el) el.textContent = new Date().toLocaleTimeString('sv-SE');
  }
  function show(html) {
    stopCamera(); clearInterval(clock);
    app.innerHTML = html; tick(); clock = setInterval(tick, 1000); scrollTo(0, 0);
  }

  const views = {
    home() {
      const me = load('me', null);
      show(`<section class="hero">${crest}<h1>Välkommen till Nordhavn</h1><p>Rollspelet där alla har ett kort, och någon har något att dölja.</p></section>
      <nav class="doors">${me ? '<a href="#kort"><b>Mitt spelkort</b><span>Visa kortet och din hemliga roll</span></a>' : ''}
      <a href="#kontroll"><b>Gränskontroll</b><span>Skanna och kontrollera kort</span></a>
      <a href="#ledare"><b>Spelledare</b><span>Skapa karaktärer och styr spelet</span></a></nav>
      ${me ? '' : '<p class="note">Ska du spela? Öppna länken eller skanna QR-koden du får av spelledaren.</p>'}`);
    },
    login(token) {
      show(`<section class="hero small">${crest}<h1>Logga in</h1><p>Skriv spelkoden du fick av spelledaren.</p></section>
      <form id="login" class="panel"><label>Spelkod<input name="code" maxlength="5" autocomplete="off" autocapitalize="characters" class="code" required></label>
      <p class="err" role="alert"></p><button class="main">Hämta mitt kort</button></form>`);
      document.getElementById('login').onsubmit = (e) => {
        e.preventDefault();
        const r = C.openPlayer(token, e.target.code.value);
        if (r.error) { e.target.querySelector('.err').textContent = r.error === 'kod' ? 'Fel spelkod. Kontrollera den och försök igen.' : 'Länken är trasig. Be spelledaren om en ny.'; return; }
        save('me', r.card); location.hash = 'kort';
      };
    },
    card() {
      const c = load('me', null);
      if (!c) { location.hash = ''; return; }
      show(`${cardHtml(c)}<details class="secret"><summary>Visa hemlig roll</summary><h3>${esc(C.ROLES[c.role][0])}</h3><p>${esc(c.mission)}</p></details>`);
    },
    control() {
      const reg = cards.length ? C.makeRegister(cards, Date.now()) : load('register', null);
      if (!reg) {
        show('<h1>Gränskontroll</h1><p class="note">Du behöver registret först. Öppna vaktlänken från spelledaren, eller skapa ett spel på den här enheten.</p><a class="btn" href="#ledare">Till spelledaren</a>');
        return;
      }
      show(`<h1>Gränskontroll</h1><p class="note">${reg.e.length} kort i registret, uppdaterat ${time(reg.t)}</p>
      <div id="result" aria-live="assertive"></div>
      <div class="scan"><video id="video" playsinline muted hidden></video><button class="main" data-act="camera">Starta kameran</button><p class="err" id="camerr" role="alert"></p></div>
      <form id="manual" class="panel"><label>Eller skriv spelnumret<input name="id" placeholder="NH-ABC-234" autocomplete="off" autocapitalize="characters" required></label><button>Kontrollera</button></form>
      <label class="file">Läs QR-kod från en bild<input type="file" accept="image/*" id="pic"></label>`);
      const result = (text) => {
        const r = C.check(text, reg), box = document.getElementById('result');
        if (!r) { box.innerHTML = '<div class="verdict okant"><h2>Inget spelkort</h2><p>Koden eller numret hör inte till spelet.</p></div>'; return; }
        const s = C.STATUS[r.status];
        box.innerHTML = `<div class="verdict ${r.status}">${r.card ? avatar(r.card.seed) : ''}<div><h2>${s[0]}</h2><p>${r.card ? `<b>${esc(r.card.name)}</b>, ${esc(r.card.job)}<br>` : ''}${esc(r.id)}</p><p>${s[1]}</p></div></div>`;
        box.scrollIntoView({ block: 'center' });
      };
      document.getElementById('manual').onsubmit = (e) => { e.preventDefault(); result(e.target.id.value ?? e.target.elements.id.value); };
      document.getElementById('pic').onchange = async (e) => {
        const f = e.target.files[0]; if (!f) return;
        try { const b = await createImageBitmap(f); const q = decode(b, b.width, b.height); result(q || ''); } catch { result(''); }
        e.target.value = '';
      };
      app.querySelector('[data-act=camera]').onclick = () => camera(result);
    },
    leader() {
      show(`<h1>Spelledare</h1>${location.protocol === 'file:' ? '<p class="note warn">Appen körs från en fil. Lägg den på en webbadress för att länkarna ska fungera på andras telefoner.</p>' : ''}
      ${cards.length ? `<div class="bar"><button class="main" data-act="add">Ny karaktär</button><button data-act="guard">Dela vaktregister</button><button data-act="reset">Nytt spel</button></div>
      <p class="note">Har du ändrat något? Dela vaktregistret igen så att vakten ser rätt status.</p>
      <ul class="list">${cards.map((c, i) => `<li><div class="row">${avatar(c.seed)}<div><b>${esc(c.name)}</b><small>${esc(C.ROLES[c.role][0])}, kod <span class="num">${esc(c.code)}</span></small></div></div>
        <div class="tools"><select data-status="${i}" aria-label="Status för ${esc(c.name)}">${statusOptions(c.status)}</select><button data-act="share" data-i="${i}">Dela</button><button data-act="edit" data-i="${i}">Ändra</button></div></li>`).join('')}</ul>`
      : `<form id="start" class="panel"><label>Hur många spelare är ni?<input type="number" name="n" min="2" max="30" value="6" required></label><p>Roller, uppdrag och kort slumpas fram. Du kan ändra allt efteråt.</p><button class="main">Skapa spelet</button></form>`}`);
      const f = document.getElementById('start');
      if (f) f.onsubmit = (e) => { e.preventDefault(); store(C.newGame(+f.n.value)); };
    },
  };
  const statusOptions = (cur) => Object.keys(C.STATUS).filter((k) => k !== 'okant').map((k) => `<option value="${k}"${k === cur ? ' selected' : ''}>${C.STATUS[k][0]}</option>`).join('');
  function store(list) { cards = list; save('cards', cards); views.leader(); }

  function modal(html) { dlg.innerHTML = html + '<button class="close" data-act="close">Stäng</button>'; dlg.showModal(); }
  function share(title, text, url) {
    modal(`<h2>${esc(title)}</h2><p>${text}</p>${qr(url)}<label>Länk<input readonly value="${esc(url)}"></label><button class="main" data-act="copy">Kopiera länk</button>`);
  }
  function edit(i) {
    const c = cards[i];
    const inp = (k, l) => `<label>${l}<input name="${k}" maxlength="40" value="${esc(c[k])}" required></label>`;
    modal(`<h2>Ändra karaktär</h2><form id="edit">${avatar(c.seed)}<button type="button" data-act="face">Byt figur</button>
      ${inp('name', 'Rollnamn')}${inp('job', 'Yrke')}${inp('town', 'Hemstad')}
      <label>Behörighetsnivå<input type="number" name="level" min="1" max="5" value="${c.level}" required></label>
      <label>Hemlig roll<select name="role">${Object.keys(C.ROLES).map((r) => `<option value="${r}"${r === c.role ? ' selected' : ''}>${C.ROLES[r][0]}</option>`).join('')}</select></label>
      <label>Uppdrag<textarea name="mission" maxlength="200" rows="3" required>${esc(c.mission)}</textarea></label>
      <p>Spelaren behöver en ny länk när du har ändrat kortet.</p><button class="main">Spara</button><button type="button" data-act="remove" data-i="${i}">Ta bort karaktären</button></form>`);
    const f = document.getElementById('edit'); let seed = c.seed;
    f.querySelector('[data-act=face]').onclick = () => { seed = C.newCard([]).seed; f.querySelector('.avatar').outerHTML = avatar(seed); };
    f.elements.role.onchange = () => { f.elements.mission.value = C.ROLES[f.elements.role.value][1]; };
    f.onsubmit = (e) => {
      e.preventDefault(); const v = Object.fromEntries(new FormData(f));
      cards[i] = { ...c, ...v, level: +v.level, seed }; dlg.close(); store(cards);
    };
  }

  document.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const i = +b.dataset.i, c = cards[i];
    switch (b.dataset.act) {
      case 'close': dlg.close(); break;
      case 'add': store(cards.concat(C.newCard(cards))); break;
      case 'share': share(c.name, `Låt spelaren skanna. Spelkod: <strong class="num">${esc(c.code)}</strong>`, link('spelare=' + C.playerToken(c))); break;
      case 'guard': share('Vaktregister', 'Låt bara gränsvakten skanna. Registret visar allas status.', link('register=' + C.pack(C.makeRegister(cards, Date.now())))); break;
      case 'edit': edit(i); break;
      case 'remove': if (confirm('Ta bort ' + c.name + '?')) { dlg.close(); store(cards.filter((_, j) => j !== i)); } break;
      case 'reset': if (confirm('Ta bort alla karaktärer och börja om?')) store([]); break;
      case 'copy': {
        const inp = dlg.querySelector('input[readonly]');
        try { await navigator.clipboard.writeText(inp.value); b.textContent = 'Kopierad'; } catch { inp.select(); b.textContent = 'Markerad, kopiera själv'; }
      }
    }
  });
  document.addEventListener('change', (e) => {
    const i = e.target.dataset.status; if (i === undefined) return;
    cards[i].status = e.target.value; save('cards', cards);
  });

  function decode(src, w, h) {
    const k = Math.min(1, 1000 / Math.max(w, h)), cv = document.createElement('canvas');
    cv.width = w * k; cv.height = h * k;
    const x = cv.getContext('2d'); x.drawImage(src, 0, 0, cv.width, cv.height);
    const q = jsQR(x.getImageData(0, 0, cv.width, cv.height).data, cv.width, cv.height);
    return q && q.data;
  }
  function stopCamera() { if (stream) stream.getTracks().forEach((t) => t.stop()); stream = null; }
  async function camera(done) {
    const v = document.getElementById('video'), err = document.getElementById('camerr'), btn = app.querySelector('[data-act=camera]');
    err.textContent = ''; stopCamera();
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (!v.isConnected) { s.getTracks().forEach((t) => t.stop()); return; }
      stream = s; v.srcObject = s; v.hidden = false; btn.hidden = true; await v.play();
    } catch { stopCamera(); err.textContent = 'Kameran gick inte att starta. Tillåt kameran och använd en https-adress, eller skriv numret nedan.'; return; }
    const mine = stream;
    (function loop() {
      if (stream !== mine || !v.isConnected) return;
      const text = v.videoWidth && decode(v, v.videoWidth, v.videoHeight);
      if (text) { stopCamera(); v.hidden = true; btn.hidden = false; btn.textContent = 'Skanna nästa'; done(text); return; }
      setTimeout(loop, 150);
    })();
  }

  function route() {
    if (dlg.open) dlg.close();
    const h = location.hash.slice(1);
    if (h.startsWith('spelare=')) return views.login(h.slice(8));
    if (h.startsWith('register=')) {
      const r = C.readRegister(h.slice(9));
      if (!r) return show('<h1>Trasig länk</h1><p>Be spelledaren om en ny vaktlänk.</p>');
      save('register', r); location.replace('#kontroll'); return;
    }
    (({ kort: views.card, kontroll: views.control, ledare: views.leader })[h] || views.home)();
  }
  addEventListener('hashchange', route); route();
})();
