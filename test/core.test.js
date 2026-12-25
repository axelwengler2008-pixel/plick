const test = require('node:test'), assert = require('node:assert');
const C = require('../core.js');

test('nytt spel har unika nummer och de viktigaste rollerna', () => {
  const g = C.newGame(30);
  assert.equal(new Set(g.map((c) => c.id)).size, 30);
  for (const r of ['vakt', 'smugglare', 'detektiv']) assert.ok(g.some((c) => c.role === r));
});
test('spelarlänk kräver rätt kod och klarar å, ä, ö', () => {
  const c = { ...C.newCard([], 'spion'), name: 'Åsa Öman' }, t = C.playerToken(c);
  assert.equal(C.openPlayer(t, c.code.toLowerCase()).card.name, 'Åsa Öman');
  assert.equal(C.openPlayer(t, 'xxxx').error, 'kod');
  assert.equal(C.openPlayer('skräp', c.code).error, 'lank');
});
test('kontroll ger registrets status, avslöjar ändrade och okända kort', () => {
  const [a, b] = C.newGame(2); a.status = 'giltigt';
  const reg = (l) => C.readRegister(C.pack(C.makeRegister(l, 1)));
  assert.equal(C.check(C.cardQr(a), reg([a, b])).status, 'giltigt');
  assert.equal(C.check(a.id.toLowerCase(), reg([a])).status, 'giltigt');
  assert.equal(C.check(C.cardQr({ ...a, name: 'Fusk' }), reg([a])).status, 'forfalskat');
  assert.equal(C.check(C.cardQr(b), reg([a])).status, 'okant');
  a.status = 'sparrat';
  assert.equal(C.check(C.cardQr(a), reg([a])).status, 'sparrat');
  assert.equal(C.check('https://example.com', reg([a])), null);
});
