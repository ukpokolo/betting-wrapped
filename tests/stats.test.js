import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeBets, computeStats, isCashout } from '../extension/stats.js';
import { demoBets } from '../extension/demo.js';
test('the original stats renderer accepts its deterministic demo', () => {
  const demo = normalizeBets(demoBets());
  const stats = computeStats(demo, 'Africa/Lagos');
  assert.equal(stats.n, 64);
  assert.equal(stats.net, stats.returned - stats.staked);
  assert.ok(stats.leagues.length);
  assert.ok(stats.teams.length);
});
test('original stored historical records normalize and compute without a browser', () => {
  const bets = normalizeBets([{id:'sample',t:Date.UTC(2026,0,1),stake:100,win:0,status:30,sel:[]}]);
  const stats = computeStats(bets, 'Africa/Lagos');
  assert.equal(stats.n,1);
  assert.equal(stats.net,-100);
  assert.equal(isCashout(bets[0]),false);
});
