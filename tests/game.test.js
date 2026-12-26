import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { countCorrect, isSolved, newGame, swap, validateState } from '../js/game.js';
import { TEAMS } from '../js/teams.js';

const ids = [...'abcdefghijkl'];

test('a new game holds the same teams in both orders and is never solved', () => {
  for (let count = 3; count <= 10; count++) {
    for (let run = 0; run < 200; run++) {
      const game = newGame(ids, count);
      assert.equal(new Set(game.answer).size, count);
      assert.deepEqual([...game.order].sort(), [...game.answer].sort());
      assert.equal(isSolved(game), false);
    }
  }
});

test('a swap moves two teams, counts, and reports the change', () => {
  const game = { answer: ['a', 'b', 'c'], order: ['b', 'a', 'c'], swaps: 0, change: null, tried: [] };
  const next = swap(game, 0, 1);
  assert.deepEqual(next, { answer: ['a', 'b', 'c'], order: ['a', 'b', 'c'], swaps: 1, change: 2, tried: [{ order: ['b', 'a', 'c'], correct: 1 }] });
  assert.equal(countCorrect(game.order, game.answer), 1);
  assert.equal(swap(next, 0, 1), next);
});

test('saved games that do not fit are dropped', () => {
  const answer = TEAMS.nba.slice(0, 3).map((t) => t.id);
  const good = { league: 'nba', count: 3, best: {}, game: { answer, order: [...answer].reverse(), swaps: 0, change: null } };
  assert.deepEqual(validateState(structuredClone(good), TEAMS).game.tried, []);
  assert.equal(validateState({ ...structuredClone(good), count: 4 }, TEAMS).game, null);
});

test('every team has a sticker', () => {
  for (const [league, teams] of Object.entries(TEAMS)) {
    assert.equal(new Set(teams.map((t) => t.id)).size, teams.length);
    for (const { id } of teams) assert.ok(existsSync(new URL(`../stickers/${league}/${id}.webp`, import.meta.url)), `${league}/${id}`);
  }
});
