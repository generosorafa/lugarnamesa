import { VERSION } from './version.js';
import { CHARACTERS, DIFFICULTIES, HANDS_PER_TABLE, PLAYER, TABLES, seatName } from './tables.js';
import { LEGACY_RULES, cardFace, completeExchange, computerTurn, handNumber, newGame, nextHand, playIssue, playerExchange, qualified, restorableGame, roleFor, sortedHand, takeTurn } from './game.js';

const STORAGE = 'lugar-a-mesa:1';
const el = id => document.getElementById(id);
const selected = new Set();
let state = readProgress();
let timer;
let tableToOpen;
let handMarkup = '';
let lastShownGame;
let lastShownRound;
let lastPile = '';
let note = '';
let openingPlayed = false;

document.title = `Lugar à Mesa · beta ${VERSION}`;
el('version').textContent = `Beta ${VERSION}`;
renderSound();

function readProgress() {
  const initial = { stage: 0, level: 1, unlocked: 0, won: [], sound: true, game: null };
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE));
    if (!saved || saved.schema !== 1) return initial;
    const unlocked = Number.isInteger(saved.unlocked) && TABLES[saved.unlocked] ? saved.unlocked : 0;
    const stage = Number.isInteger(saved.stage) && saved.stage >= 0 && saved.stage <= unlocked ? saved.stage : 0;
    const level = Number.isInteger(saved.level) && DIFFICULTIES[saved.level] ? saved.level : 1;
    const won = Array.isArray(saved.won) ? [...new Set(saved.won.filter(entry => Number.isInteger(entry) && entry >= 0 && entry <= unlocked))] : [];
    const storedGame = saved.game?.stage === stage ? { ...saved.game, rules: saved.game.rules ?? LEGACY_RULES } : null;
    const game = restorableGame(storedGame) ? storedGame : null;
    return { stage, level, unlocked, won, sound: saved.sound !== false, game };
  } catch {
    return initial;
  }
}

function renderSound() {
  const button = el('sound-toggle');
  button.setAttribute('aria-pressed', String(state.sound));
  button.title = state.sound ? 'Desativar som' : 'Ativar som';
}

function playOpening() {
  if (!state.sound || openingPlayed) return;
  const clip = el('opening-audio');
  openingPlayed = true;
  clip.play().catch(() => { openingPlayed = false; });
}

function saveProgress() {
  try {
    localStorage.setItem(STORAGE, JSON.stringify({ schema: 1, ...state }));
  } catch {
    el('save-status').textContent = 'O navegador está sem acesso ao armazenamento local.';
  }
}

function portrait(character) {
  const first = character.name.split(' ').map(word => word[0]).slice(0, 2).join('');
  return `<span class="portrait portrait-${character.portrait}" style="--portrait-color:${character.color}" aria-hidden="true"><span>${first}</span></span>`;
}

function cardMarkup(card, select = false) {
  const face = cardFace(card);
  const figure = `<span class="card-corner"><b>${face.rank}</b><span>${face.symbol}</span></span><span class="card-symbol" aria-hidden="true">${face.symbol}</span><span class="card-corner card-corner-bottom" aria-hidden="true"><b>${face.rank}</b><span>${face.symbol}</span></span>`;
  const color = face.red ? 'card-red' : 'card-black';
  const name = `${face.rank} de ${face.suit}`;
  return select
    ? `<button type="button" class="card ${color}" data-card="${card}" aria-label="${name}" aria-pressed="false">${figure}</button>`
    : `<span class="card ${color}" role="img" aria-label="${name}">${figure}</span>`;
}

function renderOpponents() {
  const { game, stage } = state;
  const players = TABLES[stage].players;
  el('opponents').classList.toggle('crowded', players.length > 3);
  el('opponents').innerHTML = players.map((person, index) => {
    const seat = index + 1;
    const character = CHARACTERS[person];
    const active = game?.phase === 'playing' && game.turn === seat;
    const isOut = game?.finished.includes(seat) && game.hands[seat].length === 0;
    const count = game?.hands[seat].length;
    const role = game ? roleFor(game, seat) : character.detail;
    const countLabel = isOut ? 'Bateu' : count === 1 ? '1 carta' : `${count} cartas`;
    return `<div class="opponent${active ? ' opponent-active' : ''}${isOut ? ' opponent-out' : ''}">
      <div class="opponent-portrait">${portrait(character)}${game ? `<span class="opponent-count">${countLabel}</span>` : ''}</div>
      <strong>${character.name}</strong><small>${role || 'Sem cargo'}</small>
    </div>`;
  }).join('');
}

function aroundTable(names) {
  return new Intl.ListFormat('pt-BR').format(names);
}

function displayReady() {
  const people = TABLES[state.stage].players.map(person => CHARACTERS[person].name);
  return `<div class="deck-illustration" aria-hidden="true"><span class="deck-shadow"></span><span class="deck-back"><span>♣</span></span></div>
    <div class="center-copy"><h2>A mesa está posta</h2><p>Sente-se com ${aroundTable(people)}. Bata em uma das três mãos para avançar.</p></div>
    <button class="button button-gold button-start" data-action="start" type="button">Começar partida <span aria-hidden="true">→</span></button>`;
}

function displayExchange(game) {
  const pair = playerExchange(game);
  const opener = `${seatName(game.stage, game.turn)} abre a mão.`;
  if (!pair) return `<div class="center-copy"><h2>Troca de cargos</h2><p>Você está Neutro. ${opener}</p></div><button type="button" class="button button-gold" data-action="exchange">Continuar</button>`;
  const receives = pair.upper === PLAYER;
  const partner = seatName(game.stage, receives ? pair.lower : pair.upper);
  const cards = receives ? pair.gift : pair.returned;
  const out = receives ? '' : `<p>Você entrega ${pair.gift.map(card => { const face = cardFace(card); return `${face.rank}${face.symbol}`; }).join(' e ')}.</p>`;
  return `<div class="center-copy"><h2>Troca de cargos</h2><p>${partner} entrega ${receives ? 'as cartas abaixo para você' : 'as cartas de devolução'}.</p>${out}<p>${opener}</p></div>
    <div class="pile exchange-pile">${cards.map(card => cardMarkup(card)).join('')}</div>
    ${receives ? '' : '<button type="button" class="button button-gold" data-action="exchange">Confirmar troca</button>'}`;
}

function displayResult(game) {
  const complete = game.phase === 'stage-end';
  const advanced = complete && qualified(game);
  const final = game.stage === TABLES.length - 1;
  const title = complete ? (advanced ? (final ? 'Campanha concluída' : 'Próxima mesa liberada') : 'Hora da revanche?') : 'Fim da mão';
  const ordering = game.finished.map((seat, index) => `<li><span>${index + 1}º</span><strong>${seatName(game.stage, seat)}</strong><span>${TABLES[game.stage].roles[index]}</span></li>`).join('');
  const text = complete ? (advanced ? (final ? 'Você bateu na última fase do bairro.' : 'Tem uma cadeira esperando na próxima mesa.') : 'Bata em uma das três mãos para avançar.') : 'Os cargos definem a troca da próxima mão.';
  const button = advanced && !final ? ['next-table', 'Próxima mesa'] : complete ? ['replay', 'Revanche'] : ['next-hand', 'Próxima mão'];
  return `<div class="center-copy"><h2>${title}</h2><p>${text}</p></div><ol class="standings">${ordering}</ol><button type="button" class="button button-gold" data-action="${button[0]}">${button[1]} <span aria-hidden="true">→</span></button>`;
}

function displayPlay(game) {
  const human = game.turn === PLAYER;
  const title = human ? 'Sua vez' : `Vez de ${seatName(game.stage, game.turn)}`;
  const pile = game.pile;
  const demand = pile ? (pile.cards.length === 1 ? 'Cubra com uma carta mais alta.' : `Cubra com ${pile.cards.length} cartas de valor maior.`) : 'A mesa está aberta.';
  const last = pile ? `<div class="pile">${pile.cards.map(card => cardMarkup(card)).join('')}</div><p class="pile-label">${seatName(game.stage, pile.seat)} na mesa</p>` : '<span class="open-table" aria-hidden="true">♣</span>';
  const finished = game.finished.includes(PLAYER);
  return `<div class="center-copy"><h2>${title}</h2><p>${human ? demand : finished ? 'Você bateu. A mesa decide os outros cargos.' : demand}</p></div>${last}
    ${finished ? '<button type="button" class="button button-quiet" data-action="finish">Ver resultado</button>' : ''}`;
}

function renderTable() {
  const { game } = state;
  el('game-surface').dataset.phase = game?.phase ?? 'ready';
  el('round').textContent = game ? `Mão ${handNumber(game)} de ${HANDS_PER_TABLE}` : 'Partida solo';
  renderOpponents();
  el('table-center').innerHTML = !game ? displayReady()
    : game.phase === 'exchange' ? displayExchange(game)
    : game.phase === 'playing' ? displayPlay(game)
    : displayResult(game);
  const pileKey = game?.pile ? `${handNumber(game)}:${game.pile.cards.join(',')}` : '';
  if (pileKey && pileKey !== lastPile) animateCards(el('table-center').querySelectorAll('.pile .card'), 0);
  lastPile = pileKey;
  el('toast').textContent = tableNote(game);
}

function animateCards(cards, stagger) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  cards.forEach((card, index) => card.animate([
    { opacity: 0.45, transform: 'translateY(9px) scale(.96)' },
    { opacity: 1, transform: 'translateY(0) scale(1)' },
  ], { duration: 170, delay: Math.min(index, 8) * stagger, easing: 'cubic-bezier(.2,.7,.3,1)' }));
}

function tableNote(game) {
  if (note) return note;
  if (game?.rules === LEGACY_RULES && (game.phase === 'playing' || game.phase === 'exchange')) return 'A ordem nova vale na próxima mão. Esta conserva as regras da beta 0.001.';
  if (game?.phase !== 'playing' || !game.last) return '';
  if (game.last.type === 'exchange') return 'Trocas concluídas.';
  const subject = seatName(game.stage, game.last.seat);
  if (game.last.cleared) return `${subject} ${game.last.type === 'pass' ? 'passou' : 'bateu'}. Nova sequência.`;
  if (game.last.wentOut) return `${subject} bateu.`;
  return game.last.type === 'pass' ? `${subject} passou.` : '';
}

function renderHand() {
  const { game } = state;
  const hand = el('hand');
  const cards = game ? sortedHand(game.hands[PLAYER], game.rules) : [];
  const betweenHands = game && ['hand-end', 'stage-end'].includes(game.phase);
  const myExchange = game?.phase === 'exchange' && playerExchange(game)?.upper === PLAYER;
  const canSelect = game?.phase === 'playing' || myExchange;
  const role = game ? roleFor(game, PLAYER) : '';
  el('player-role').textContent = role || 'Sem cargo';
  el('game-surface').classList.toggle('human-turn', game?.phase === 'playing' && game.turn === PLAYER);
  el('hand-meta').textContent = cards.length ? `${cards.length} ${cards.length === 1 ? 'carta' : 'cartas'}` : game ? 'Mão vazia' : '';
  const markup = cards.length && !betweenHands
    ? cards.map(card => cardMarkup(card, canSelect)).join('')
    : `<p class="hand-empty">${!game ? 'Suas cartas aparecem aqui.' : betweenHands && cards.length ? 'As cartas restantes voltam ao baralho.' : 'Você bateu.'}</p>`;
  if (markup !== handMarkup) {
    const scroll = hand.scrollLeft;
    const focus = hand.contains(document.activeElement) ? document.activeElement.dataset.card : null;
    hand.innerHTML = markup;
    handMarkup = markup;
    hand.scrollLeft = scroll;
    if (focus) hand.querySelector(`[data-card="${focus}"]`)?.focus({ preventScroll: true });
    if (game && (game !== lastShownGame || handNumber(game) !== lastShownRound)) animateCards(hand.querySelectorAll('.card'), 13);
  }
  lastShownGame = game;
  lastShownRound = game ? handNumber(game) : null;
  hand.classList.toggle('many-cards', cards.length > 10);
  for (const button of hand.querySelectorAll('[data-card]')) button.setAttribute('aria-pressed', String(selected.has(Number(button.dataset.card))));

  const moveBar = el('move-bar');
  moveBar.hidden = game?.phase !== 'playing' && !myExchange;
  if (moveBar.hidden) return;
  const passButton = el('pass');
  const playButton = el('play');
  const onTurn = game.turn === PLAYER && game.phase === 'playing';
  const issue = onTurn && selected.size ? playIssue(game.hands[PLAYER], game.pile, [...selected], game.rules) : '';
  passButton.hidden = myExchange;
  passButton.disabled = !onTurn || !game.pile;
  playButton.textContent = myExchange ? 'Devolver' : 'Jogar';
  playButton.disabled = myExchange ? selected.size !== playerExchange(game).count : !onTurn || !selected.size || !!issue;
  el('move-hint').textContent = myExchange ? `Escolha ${playerExchange(game).count} ${playerExchange(game).count === 1 ? 'carta sua' : 'cartas suas'} para devolver.`
    : issue || (onTurn ? (selected.size ? `${selected.size} ${selected.size === 1 ? 'selecionada' : 'selecionadas'}` : 'Toque nas cartas para selecionar.') : game.finished.includes(PLAYER) ? 'Sua mão terminou.' : 'Aguarde sua vez.');
}

function renderSidebar() {
  const { game, stage, level, unlocked, won } = state;
  el('stage-counter').textContent = `Campanha solo · Fase ${stage + 1} de ${TABLES.length}`;
  el('table-name').textContent = TABLES[stage].name;
  el('table-meta').textContent = `${TABLES[stage].roles.length} lugares · ${stage >= 3 ? '2 baralhos' : '1 baralho'}`;
  el('campaign').innerHTML = TABLES.map((table, index) => `<li>
    <button type="button" class="campaign-entry" data-stage="${index}" ${index > unlocked ? 'disabled' : ''} ${index === stage ? 'aria-current="step"' : ''}>
      <span class="campaign-index" aria-hidden="true">${won.includes(index) ? '✓' : String(index + 1).padStart(2, '0')}</span>
      <span class="campaign-label"><strong>${table.name}</strong><small>${table.roles.length} lugares${index > unlocked ? ' · bloqueada' : ''}</small></span>
      ${index === stage ? '<span class="campaign-current">Atual</span>' : index <= unlocked ? '<span aria-hidden="true">›</span>' : '<span class="campaign-locked" aria-hidden="true">·</span>'}
    </button></li>`).join('');
  el('difficulty').innerHTML = DIFFICULTIES.map((name, index) => `<button type="button" data-level="${index}" aria-pressed="${level === index}">${name}</button>`).join('');
  el('difficulty-note').textContent = game && game.phase !== 'stage-end'
    ? `Em jogo: ${DIFFICULTIES[game.difficulty]}. A seleção vale na próxima partida.`
    : ['Rivais fazem jogadas mais diretas.', 'Rivais guardam combinações e leem a mesa.', 'Rivais acompanham cartas jogadas e disputam a saída.'][level];
}

function render() {
  renderTable();
  renderHand();
  renderSidebar();
  queueComputer();
}

function updateProgress() {
  const game = state.game;
  if (game.phase === 'stage-end' && qualified(game)) {
    if (!state.won.includes(game.stage)) state.won.push(game.stage);
    state.unlocked = Math.max(state.unlocked, Math.min(TABLES.length - 1, game.stage + 1));
  }
  saveProgress();
}

function botPending() {
  return state.game?.phase === 'playing' && state.game.turn !== PLAYER;
}

function queueComputer() {
  clearTimeout(timer);
  if (!botPending() || document.hidden || document.querySelector('dialog[open]')) return;
  const game = state.game;
  timer = setTimeout(() => {
    if (state.game !== game || !botPending()) return;
    note = '';
    takeTurn(game, game.turn, computerTurn(game));
    updateProgress();
    renderTable();
    renderHand();
    if (game.phase === 'stage-end') renderSidebar();
    queueComputer();
  }, game.finished.includes(PLAYER) ? 230 : 440);
}

function openTable(stage) {
  state.stage = stage;
  state.game = null;
  selected.clear();
  note = '';
  saveProgress();
  render();
  el('table-name').scrollIntoView({ block: 'start' });
  el('table-center').querySelector('button')?.focus({ preventScroll: true });
}

function start() {
  playOpening();
  state.game = newGame(state.stage, state.level);
  selected.clear();
  note = '';
  saveProgress();
  render();
  el('hand').querySelector('[data-card]')?.focus({ preventScroll: true });
}

function submitTurn(cards) {
  const game = state.game;
  const error = takeTurn(game, PLAYER, cards);
  if (error) {
    el('move-hint').textContent = error;
    return;
  }
  selected.clear();
  note = '';
  updateProgress();
  render();
}

function submitExchange() {
  const game = state.game;
  if (!completeExchange(game, [...selected])) return;
  const pair = playerExchange(game);
  note = pair ? 'Sua troca foi concluída.' : 'Trocas concluídas.';
  selected.clear();
  saveProgress();
  render();
  el('hand').querySelector('[data-card]')?.focus({ preventScroll: true });
}

el('hand').addEventListener('click', event => {
  const button = event.target.closest('[data-card]');
  if (!button) return;
  const card = Number(button.dataset.card);
  if (selected.has(card)) selected.delete(card);
  else {
    const limit = state.game.phase === 'exchange' ? playerExchange(state.game).count : 4;
    if (selected.size === limit) {
      el('move-hint').textContent = `Você pode escolher até ${limit} ${limit === 1 ? 'carta' : 'cartas'}.`;
      return;
    }
    selected.add(card);
  }
  renderHand();
});

el('play').addEventListener('click', () => state.game.phase === 'exchange' ? submitExchange() : submitTurn([...selected]));
el('pass').addEventListener('click', () => submitTurn([]));
el('table-center').addEventListener('click', event => {
  const action = event.target.closest('[data-action]')?.dataset.action;
  if (action === 'start' || action === 'replay') start();
  if (action === 'exchange') submitExchange();
  if (action === 'next-hand' && nextHand(state.game)) {
    note = '';
    selected.clear();
    saveProgress();
    render();
    (el('table-center').querySelector('button') || el('hand').querySelector('[data-card]'))?.focus({ preventScroll: true });
  }
  if (action === 'next-table') openTable(state.stage + 1);
  if (action === 'finish') {
    while (botPending()) takeTurn(state.game, state.game.turn, computerTurn(state.game));
    updateProgress();
    render();
    el('table-center').querySelector('button')?.focus({ preventScroll: true });
  }
});

el('campaign').addEventListener('click', event => {
  const button = event.target.closest('[data-stage]');
  if (!button || button.disabled) return;
  const stage = Number(button.dataset.stage);
  if (stage === state.stage) return;
  if (state.game && state.game.phase !== 'stage-end') {
    tableToOpen = stage;
    el('switch-table').returnValue = 'cancel';
    el('switch-table').showModal();
    queueComputer();
  } else openTable(stage);
});

el('switch-table').addEventListener('close', () => {
  if (el('switch-table').returnValue === 'switch') openTable(tableToOpen);
  tableToOpen = undefined;
  queueComputer();
});

el('difficulty').addEventListener('click', event => {
  const level = event.target.closest('[data-level]')?.dataset.level;
  if (level === undefined) return;
  state.level = Number(level);
  saveProgress();
  renderSidebar();
  el('difficulty').querySelector(`[data-level="${level}"]`)?.focus({ preventScroll: true });
});

el('help-open').addEventListener('click', () => {
  el('help').showModal();
  queueComputer();
});
el('sound-toggle').addEventListener('click', () => {
  state.sound = !state.sound;
  const clip = el('opening-audio');
  if (state.sound) playOpening();
  else {
    clip.pause();
    clip.currentTime = 0;
    openingPlayed = false;
  }
  renderSound();
  saveProgress();
});
el('help').addEventListener('close', queueComputer);
document.addEventListener('visibilitychange', queueComputer);

render();
