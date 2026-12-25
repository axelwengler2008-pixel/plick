// Spellogik utan DOM, så att den kan testas i Node.
(function (root) {
  'use strict';
  const ROLES = {
    vakt: ['Gränsvakt', 'Kontrollera alla kort och avslöja minst två skyldiga innan spelet är slut.', 'giltigt'],
    smugglare: ['Smugglare', 'Ta dig förbi gränskontrollen utan att bli gripen. Du är redan efterlyst.', 'efterlyst'],
    forfalskare: ['Förfalskare', 'Ditt kort är förfalskat. Övertala vakten att släppa igenom dig ändå.', 'forfalskat'],
    spion: ['Spion', 'Ta reda på två andra spelares hemliga roller. Avslöja inte din egen.', 'giltigt'],
    detektiv: ['Detektiv', 'Lista ut vem som är smugglaren och tipsa gränsvakten.', 'giltigt'],
    kurir: ['Kurir', 'Lämna över ett hemligt föremål till en annan spelare utan att någon ser det.', 'giltigt'],
    medborgare: ['Medborgare', 'Kom igenom kontrollen och hjälp vakten att hitta de skyldiga.', 'giltigt'],
  };
  const STATUS = {
    giltigt: ['Giltigt', 'Släpp igenom resenären.'],
    efterlyst: ['Efterlyst', 'Grip resenären!'],
    forfalskat: ['Förfalskat', 'Kortet är inte äkta. Neka inresa.'],
    sparrat: ['Spärrat', 'Kortet har spärrats av spelledaren.'],
    okant: ['Okänt kort', 'Kortet finns inte i registret. Hämta det senaste registret från spelledaren.'],
  };
  const FIRST = ['Vilma', 'Aron', 'Signe', 'Malte', 'Tyra', 'Ivar', 'Elvira', 'Sixten', 'Runa', 'Folke', 'Alva', 'Tage', 'Ylva', 'Birk', 'Saga', 'Loke'];
  const LAST = ['Dimsköld', 'Ankarfjäll', 'Tångström', 'Saltvinge', 'Fyrbåk', 'Stormhatt', 'Måsklint', 'Kompassberg', 'Vågbrytare', 'Repslagare', 'Skeppsdal', 'Musselvik'];
  const JOBS = ['Fyrvaktare', 'Ubåtskock', 'Isbergsmätare', 'Måstämjare', 'Dimfångare', 'Kartritare', 'Ångbåtskapten', 'Bärnstenshandlare', 'Tidvattentolk', 'Repslagare'];
  const TOWNS = ['Gråhamn', 'Fyrudden', 'Sältinge', 'Dimvik', 'Yttre Ankaret', 'Tångby', 'Kap Klocka'];
  const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // utan I, O, 0, 1

  const rnd = (n) => crypto.getRandomValues(new Uint32Array(1))[0] % n;
  const pick = (a) => a[rnd(a.length)];
  const code = (n) => Array.from({ length: n }, () => pick(ALPHA)).join('');

  function hash(s) { // FNV-1a: upptäcker ändringar i spelet, är inte kryptografi
    let h = 0x811c9dc5;
    for (const b of new TextEncoder().encode(s)) h = Math.imul(h ^ b, 0x01000193) >>> 0;
    return h.toString(36);
  }
  function pack(v) {
    let s = '';
    for (const b of new TextEncoder().encode(JSON.stringify(v))) s += String.fromCharCode(b);
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function unpack(s) {
    try {
      const raw = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
      return JSON.parse(new TextDecoder().decode(Uint8Array.from(raw, (c) => c.charCodeAt(0))));
    } catch { return null; }
  }

  const FIELDS = ['id', 'name', 'job', 'town', 'level', 'seed'];
  const toRow = (c) => FIELDS.map((f) => c[f]);
  function fromRow(r) {
    if (!Array.isArray(r) || r.length !== FIELDS.length) return null;
    const c = Object.fromEntries(FIELDS.map((f, i) => [f, r[i]]));
    const text = ['id', 'name', 'job', 'town'].every((f) => typeof c[f] === 'string' && c[f].length <= 40);
    const nums = Number.isInteger(c.level) && c.level >= 1 && c.level <= 5 && Number.isInteger(c.seed) && c.seed >= 0;
    return text && nums ? c : null;
  }
  const print = (c) => hash(JSON.stringify(toRow(c)));

  function newCard(taken, role) {
    const used = new Set((taken || []).map((c) => c.id));
    const names = new Set((taken || []).map((c) => c.name));
    let id, name, tries = 0;
    do id = 'NH-' + code(3) + '-' + code(3); while (used.has(id));
    do name = pick(FIRST) + ' ' + pick(LAST); while (names.has(name) && ++tries < 50);
    const r = role || pick(Object.keys(ROLES));
    return { id, name, job: pick(JOBS), town: pick(TOWNS), level: 1 + rnd(5), seed: rnd(1e6),
      role: r, mission: ROLES[r][1], status: ROLES[r][2], code: code(5) };
  }
  function newGame(n) {
    const roles = ['vakt', 'smugglare', 'detektiv', 'forfalskare', 'spion', 'kurir'].slice(0, n);
    while (roles.length < n) roles.push('medborgare');
    for (let i = n - 1; i > 0; i--) { const j = rnd(i + 1); [roles[i], roles[j]] = [roles[j], roles[i]]; }
    return roles.reduce((all, r) => all.concat(newCard(all, r)), []);
  }

  // Spelarens länk. Koden hindrar tjuvkik av misstag, inte någon som läser källkoden.
  const playerToken = (c) => pack([toRow(c), c.role, c.mission, hash(c.id + c.code)]);
  function openPlayer(token, entered) {
    const v = unpack(token);
    if (!Array.isArray(v)) return { error: 'lank' };
    const c = fromRow(v[0]);
    if (!c || !Object.hasOwn(ROLES, v[1])) return { error: 'lank' };
    if (hash(c.id + String(entered).trim().toUpperCase()) !== v[3]) return { error: 'kod' };
    return { card: Object.assign(c, { role: v[1], mission: String(v[2]) }) };
  }

  const cardQr = (c) => 'SPELKORT.' + pack(toRow(c));
  const makeRegister = (cards, now) => ({ t: now, e: cards.map((c) => [c.id, c.status, print(c)]) });
  function readRegister(token) {
    const r = unpack(token);
    const ok = r && Number.isFinite(r.t) && Array.isArray(r.e) &&
      r.e.every((e) => Array.isArray(e) && e.length === 3 && Object.hasOwn(STATUS, e[1]));
    return ok ? r : null;
  }
  // text = inläst QR-kod eller ett id-nummer som skrivits för hand
  function check(text, register) {
    const t = String(text).trim();
    const card = t.startsWith('SPELKORT.') ? fromRow(unpack(t.slice(9))) : null;
    const id = card ? card.id : t.toUpperCase();
    if (!card && !/^NH-[A-Z2-9]{3}-[A-Z2-9]{3}$/.test(id)) return null;
    const e = register.e.find((x) => x[0] === id);
    if (!e) return { id, card, status: 'okant' };
    if (card && print(card) !== e[2] && e[1] === 'giltigt') return { id, card, status: 'forfalskat' };
    return { id, card, status: e[1] };
  }

  const api = { ROLES, STATUS, newCard, newGame, playerToken, openPlayer, cardQr, makeRegister, readRegister, check, pack, unpack, hash };
  if (typeof module !== 'undefined') module.exports = api; else root.Core = api;
})(this);
