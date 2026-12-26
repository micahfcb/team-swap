// The rules of the game. No DOM access here, so tests/game.test.js can run it.

export const MIN_COUNT = 3;
export const MAX_COUNT = 10;

/** A shuffled copy of the list. */
export function shuffle(list, random = Math.random) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** How many teams sit in their hidden place. */
export const countCorrect = (order, answer) => order.filter((id, i) => id === answer[i]).length;

export const isSolved = (game) => countCorrect(game.order, game.answer) === game.answer.length;

/** A new game: `count` random teams, a hidden order, and a starting order that is not already solved. */
export function newGame(ids, count, random = Math.random) {
  const answer = shuffle(ids, random).slice(0, count);
  let order = shuffle(answer, random);
  if (countCorrect(order, answer) === count) order = [...answer.slice(1), answer[0]];
  return { answer, order, swaps: 0, change: null, tried: [] };
}

/** The game after swapping places i and j. `change` is how the number of correct teams moved. */
export function swap(game, i, j) {
  if (i === j || isSolved(game)) return game;
  const order = [...game.order];
  [order[i], order[j]] = [order[j], order[i]];
  const change = countCorrect(order, game.answer) - countCorrect(game.order, game.answer);
  const tried = [...game.tried, { order: game.order, correct: countCorrect(game.order, game.answer) }];
  return { ...game, order, swaps: game.swaps + 1, change, tried };
}

/** Cleans saved state: a game that no longer fits the team list is dropped. */
export function validateState(state, teams) {
  if (!teams[state.league]) state.league = 'soccer';
  if (!Number.isInteger(state.count) || state.count < MIN_COUNT || state.count > MAX_COUNT) state.count = 5;
  if (!state.best || typeof state.best !== 'object') state.best = {};
  const ids = new Set(teams[state.league].map((t) => t.id));
  const { answer, order } = state.game ?? {};
  const ok = Array.isArray(answer) && Array.isArray(order) && answer.length === state.count
    && new Set(answer).size === state.count && answer.every((id) => ids.has(id))
    && [...order].sort().join() === [...answer].sort().join();
  if (!ok) state.game = null;
  // Games saved before the list of tries existed start with an empty list.
  else if (!Array.isArray(state.game.tried)) state.game.tried = [];
  return state;
}
