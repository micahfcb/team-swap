import { askToKeepStorage, prefersReducedMotion, showBuildLabel } from './shell.js';
import { createStore } from './store.js';
import { LEAGUES, TEAMS } from './teams.js';
import { MAX_COUNT, MIN_COUNT, countCorrect, isSolved, newGame, swap, validateState } from './game.js';
import { sounds, unlock } from './sound.js';

showBuildLabel();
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
  buildTable();
  render();
  store.save(state);
}

/** One row per place. The place number stays; the team button moves between rows. */
function buildTable() {
  $('table').style.setProperty('--n', state.count);
  $('table').replaceChildren(...state.game.order.map((id, i) => {
    const row = document.createElement('li');
    const place = document.createElement('span');
    place.className = 'place';
    place.textContent = i + 1;
    const team = document.createElement('button');
    team.type = 'button';
    team.className = 'team';
    team.dataset.id = id;
    const logo = document.createElement('img');
    logo.src = `logos/${state.league}/${id}.png`;
    logo.alt = '';
    logo.width = logo.height = 200;
    logo.draggable = false;
    const name = document.createElement('span');
    name.className = 'name';
    name.textContent = teamName(id);
    team.append(logo, name);
    row.append(place, team);
    return row;
  }));
}

const teamButtons = () => [...$('table').querySelectorAll('.team')];

function render() {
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
  $('total').textContent = `of ${state.count} correct`;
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
  const before = pair.map((el) => el.getBoundingClientRect().top);
  const rows = pair.map((el) => el.parentElement);
  state.game = swap(state.game, picked, place);
  picked = null;
  rows[0].append(pair[1]);
  rows[1].append(pair[0]);

  if (isSolved(state.game)) {
    const best = state.best[bestKey()];
    state.best[bestKey()] = best ? Math.min(best, state.game.swaps) : state.game.swaps;
  }
  render();
  store.save(state);
  play(isSolved(state.game) ? 'win' : ['down', 'same', 'up'][Math.sign(state.game.change) + 1]);

  if (prefersReducedMotion()) return;
  pair.forEach((el, i) => {
    const distance = before[i] - el.getBoundingClientRect().top;
    el.animate(
      [{ transform: `translateY(${distance}px)`, zIndex: 2 }, { transform: 'none', zIndex: 2 }],
      { duration: 260, easing: 'cubic-bezier(.2, .8, .2, 1)' },
    );
  });
}

$('table').addEventListener('click', (event) => {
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
  el.append(input, text);
  return el;
}));

if (state.game) { buildTable(); render(); } else start();
