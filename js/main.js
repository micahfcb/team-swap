import { askToKeepStorage, prefersReducedMotion } from './shell.js';
import { createStore } from './store.js';
import { LEAGUES, TEAMS } from './teams.js';
import { MAX_COUNT, MIN_COUNT, countCorrect, isSolved, newGame, swap, validateState } from './game.js';
import { sounds, unlock } from './sound.js';

askToKeepStorage();

const store = createStore(
  { league: 'soccer', count: 5, sound: true, best: {}, game: null },
  { validate: (s) => validateState(s, TEAMS) },
);
const state = store.load();
let picked = null; // the place of the first tapped team

const $ = (id) => document.getElementById(id);
const teamName = (id) => TEAMS[state.league].find((t) => t.id === id).name;
const bestKey = () => `${state.league}-${state.count}`;
const play = (name) => { if (state.sound) sounds[name](); };

function start() {
  state.game = newGame(TEAMS[state.league].map((t) => t.id), state.count);
  picked = null;
  buildLine();
  render();
  store.save(state);
}

const stickerUrl = (id) => `stickers/${state.league}/${id}.webp`;

function stickerImage(id) {
  const img = new Image(384, 384);
  img.src = stickerUrl(id);
  img.alt = '';
  img.draggable = false;
  return img;
}

/** A small fixed tilt for each team, so the stickers look placed by hand. */
const tilt = (id) => ([...id].reduce((sum, c) => sum * 31 + c.charCodeAt(0), 7) % 9) - 4;

/** One slot per place. The slot stays; the sticker button moves between slots. */
function buildLine() {
  const n = state.count;
  $('line').style.setProperty('--n', n);
  $('line').style.setProperty('--half', n > 5 ? Math.ceil(n / 2) : n);
  $('line').replaceChildren(...state.game.order.map((id, i) => {
    const slot = document.createElement('li');
    slot.style.setProperty('--i', i);
    const place = document.createElement('span');
    place.className = 'place';
    place.textContent = i + 1;
    const team = document.createElement('button');
    team.type = 'button';
    team.className = 'team';
    team.dataset.id = id;
    team.style.setProperty('--tilt', `${tilt(id)}deg`);
    const sticker = document.createElement('span');
    sticker.className = 'sticker';
    sticker.style.setProperty('--cut', `url("${new URL(stickerUrl(id), document.baseURI)}")`);
    sticker.append(stickerImage(id));
    team.append(sticker);
    slot.append(place, team);
    return slot;
  }));
  $('tries').replaceChildren(...[...state.game.tried, currentTry()].map(tryRow).reverse());
}

/** The order on the line right now. It is always the top row of the list. */
const currentTry = () => ({ order: state.game.order, correct: countCorrect(state.game.order, state.game.answer) });

function tryRow({ order, correct }) {
  const row = document.createElement('li');
  const score = document.createElement('b');
  score.textContent = correct;
  const label = document.createElement('span');
  label.className = 'sr-only';
  label.textContent = `correct: ${order.map(teamName).join(', ')}`;
  const strip = document.createElement('span');
  strip.className = 'strip';
  strip.append(...order.map(stickerImage));
  row.append(strip, score, label);
  return row;
}

/** Colors and artwork follow the league. */
function applyLeague() {
  document.documentElement.dataset.league = state.league;
  $('leagues').style.setProperty('--at', Object.keys(LEAGUES).indexOf(state.league));
  const probe = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
  for (const meta of document.querySelectorAll('meta[name="theme-color"]')) meta.content = probe;
}

const teamButtons = () => [...$('line').querySelectorAll('.team')];

function render() {
  applyLeague();
  const { game } = state;
  const correct = countCorrect(game.order, game.answer);
  const solved = isSolved(game);
  document.body.classList.toggle('solved', solved);
  teamButtons().forEach((el, i) => {
    el.setAttribute('aria-pressed', String(i === picked));
    el.setAttribute('aria-label', `Place ${i + 1}: ${teamName(el.dataset.id)}`);
    el.disabled = solved;
  });

  $('correct').textContent = correct;
  $('total').textContent = `of ${state.count} in the right place`;
  const swaps = `${game.swaps} ${game.swaps === 1 ? 'swap' : 'swaps'}`;
  const best = state.best[bestKey()];
  $('swaps').textContent = best ? `${swaps} · best ${best}` : swaps;

  let hint = 'Tap two teams to swap.';
  if (solved) hint = `Solved in ${swaps}!`;
  else if (picked !== null) hint = `Swap ${teamName(game.order[picked])} with…`;
  else if (game.change > 0) hint = `Up ${game.change}. Good swap.`;
  else if (game.change < 0) hint = `Down ${-game.change}. One was right before.`;
  else if (game.change === 0) hint = 'No change.';
  if (game.change === -2 && picked === null) hint = 'Down 2. Both were right before.';
  $('hint').textContent = hint;

  $('count').textContent = state.count;
  $('fewer').disabled = state.count === MIN_COUNT;
  $('more').disabled = state.count === MAX_COUNT;
  $('new').textContent = solved ? 'Play again' : 'New game';
  $('sound').setAttribute('aria-pressed', String(state.sound));
  for (const input of document.querySelectorAll('[name="league"]')) input.checked = input.value === state.league;
}

function tapTeam(place) {
  if (picked === null) { picked = place; play('pick'); render(); return; }
  if (picked === place) { picked = null; render(); return; }

  const buttons = teamButtons();
  const pair = [buttons[picked], buttons[place]];
  const before = pair.map((el) => el.getBoundingClientRect());
  const rows = pair.map((el) => el.parentElement);
  state.game = swap(state.game, picked, place);
  picked = null;
  rows[0].append(pair[1]);
  rows[1].append(pair[0]);

  $('tries').prepend(tryRow(currentTry()));
  $('tries').scrollTop = 0;

  if (isSolved(state.game)) {
    const best = state.best[bestKey()];
    state.best[bestKey()] = best ? Math.min(best, state.game.swaps) : state.game.swaps;
  }
  render();
  store.save(state);
  play(isSolved(state.game) ? 'win' : ['down', 'same', 'up'][Math.sign(state.game.change) + 1]);

  if (prefersReducedMotion()) return;
  // The two stickers trade places on opposite arcs, so they never pass through each other.
  pair.forEach((el, i) => {
    const now = el.getBoundingClientRect();
    const x = before[i].left - now.left;
    const y = before[i].top - now.top;
    const arc = (i === 0 ? -0.34 : 0.26) * now.height;
    el.animate(
      [
        { transform: `translate(${x}px, ${y}px)`, zIndex: 3 - i },
        { transform: `translate(${x / 2}px, ${y / 2 + arc}px) scale(${i === 0 ? 1.14 : 0.96})`, zIndex: 3 - i },
        { transform: 'none', zIndex: 3 - i },
      ],
      { duration: 340, easing: 'cubic-bezier(.3, .7, .3, 1)' },
    );
  });
}

$('line').addEventListener('click', (event) => {
  const team = event.target.closest('.team');
  if (team) tapTeam(teamButtons().indexOf(team));
});
document.addEventListener('click', () => { if (state.sound) unlock(); }, true);
$('new').addEventListener('click', start);
$('fewer').addEventListener('click', () => { state.count--; start(); });
$('more').addEventListener('click', () => { state.count++; start(); });
$('leagues').addEventListener('change', (event) => { state.league = event.target.value; start(); });
$('sound').addEventListener('click', () => {
  state.sound = !state.sound;
  if (state.sound) { unlock(); play('pick'); }
  render();
  store.save(state);
});

$('leagues').append(...Object.entries(LEAGUES).map(([value, label]) => {
  const el = document.createElement('label');
  const input = Object.assign(document.createElement('input'), { type: 'radio', name: 'league', value });
  const text = document.createElement('span');
  text.textContent = label;
  if (value === 'soccer') input.setAttribute('aria-label', 'Champions League');
  el.append(input, text);
  return el;
}));

if (state.game) { buildLine(); render(); } else start();
