import { VERSION } from './version.js';
import { CHARACTERS, DIFFICULTIES, HANDS_PER_TABLE, PLAYER, TABLES, seatName } from './tables.js';
import { LEGACY_RULES, cardFace, completeExchange, computerTurn, handNumber, newGame, nextHand, playIssue, playerExchange, qualified, restorableGame, roleFor, settleHighestPile, sortedHand, takeTurn } from './game.js';
import { FAST_RATE, flyCards } from './motion.js';
import { restoreTutorial, tutorialEnabled, tutorialFinished, tutorialTip } from './tutorial.js';
import { kitchenDialogue, kitchenPause, kitchenReaction } from './kitchen.js';
import { cardEffect, muteEffects, unlockEffects } from './effects.js';

const STORAGE = 'lugar-a-mesa:1';
const el = id => document.getElementById(id);
const selected = new Set();
const singleColumn = matchMedia('(max-width: 740px)');
let state = readProgress();
let timer;
let tableToOpen;
let handMarkup = '';
let lastShownGame;
let lastShownRound;
let lastPile = '';
let note = '';
let openingPlayed = false;
let presentation;
let dialogueTimer;
let pointerCard;

document.title = `Lugar à Mesa · beta ${VERSION}`;
el('version').textContent = `Beta ${VERSION}`;
renderSound();
renderPace();

function readProgress() {
  const initial = { stage: 0, level: 1, unlocked: 0, won: [], sound: true, fast: false, tutorial: 'ask', game: null };
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE));
    if (!saved || saved.schema !== 1) return initial;
    const unlocked = Number.isInteger(saved.unlocked) && TABLES[saved.unlocked] ? saved.unlocked : 0;
    const stage = Number.isInteger(saved.stage) && saved.stage >= 0 && saved.stage <= unlocked ? saved.stage : 0;
    const level = Number.isInteger(saved.level) && DIFFICULTIES[saved.level] ? saved.level : 1;
    const won = Array.isArray(saved.won) ? [...new Set(saved.won.filter(entry => Number.isInteger(entry) && entry >= 0 && entry <= unlocked))] : [];
    const storedGame = saved.game?.stage === stage ? { ...saved.game, rules: saved.game.rules ?? LEGACY_RULES } : null;
    const game = restorableGame(storedGame) ? storedGame : null;
    if (game) settleHighestPile(game);
    const tutorial = restoreTutorial(saved.tutorial, game, unlocked);
    return { stage, level, unlocked, won, sound: saved.sound !== false, fast: saved.fast === true, tutorial, game };
  } catch {
    return initial;
  }
}

function renderSound() {
  const button = el('sound-toggle');
  button.setAttribute('aria-pressed', String(state.sound));
  button.title = state.sound ? 'Desativar som' : 'Ativar som';
  muteEffects(!state.sound);
}

function renderPace() {
  el('pace').setAttribute('aria-pressed', String(state.fast));
  el('pace-label').textContent = state.fast ? 'Ritmo rápido' : 'Ritmo normal';
}

function togglePace() {
  state.fast = !state.fast;
  const flights = el('card-flights').getAnimations?.({ subtree: true }) ?? [];
  for (const animation of flights) animation.updatePlaybackRate(state.fast ? FAST_RATE : 1);
  renderPace();
  saveProgress();
  queueComputer();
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
    const active = !presentation && game?.phase === 'playing' && game.turn === seat;
    const isOut = game?.finished.includes(seat) && game.hands[seat].length === 0;
    const count = game?.hands[seat].length;
    const role = game ? roleFor(game, seat) : character.detail;
    const countLabel = isOut ? 'Bateu' : count === 1 ? '1 carta' : `${count} cartas`;
    if (TABLES[stage].scene === 'kitchen') {
      const countShown = game && presentation?.kind !== 'deal';
      const reaction = kitchenReaction(game, seat, !!presentation);
      const place = reaction === 'won' ? game.finished.indexOf(seat) + 1 : 0;
      const status = active ? 'Na vez' : reaction === 'passed' ? 'Passou' : place ? `Bateu · ${place}º` : '';
      const acted = !presentation && game?.last?.seat === seat;
      return `<div class="opponent character-seat${active ? ' opponent-active' : ''}" data-seat="${seat}" data-character="${person}" data-reaction="${reaction}" data-acted="${acted}">
        <span class="seat-anchor" aria-hidden="true"></span>
        <div class="character-card">
          <span class="character-portrait" aria-hidden="true"></span>
          ${status ? `<span class="character-badge">${status}</span>` : ''}
          <div class="seat-label">
            <strong>${character.name}</strong>
            <div class="seat-status">${game && role ? `<span class="seat-role">${role}</span>` : ''}${countShown ? `<span class="seat-count"${count === 1 ? ' data-last-card' : ''}>${isOut ? '0 cartas' : countLabel}</span>` : ''}</div>
          </div>
        </div>
      </div>`;
    }
    return `<div class="opponent${active ? ' opponent-active' : ''}${isOut ? ' opponent-out' : ''}" data-seat="${seat}">
      <div class="opponent-portrait">${portrait(character)}${game && presentation?.kind !== 'deal' ? `<span class="opponent-count">${countLabel}</span>` : ''}</div>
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
    <div class="center-copy"><h2>A mesa está posta</h2><p>${TABLES[state.stage].scene === 'kitchen' ? 'Bata em uma das três mãos para liberar a próxima mesa.' : `Sente-se com ${aroundTable(people)}. Bata em uma das três mãos para avançar.`}</p></div>
    <button class="button button-gold button-start" data-action="start" type="button">Começar partida <span aria-hidden="true">→</span></button>`;
}

function displayExchange(game) {
  const pair = playerExchange(game);
  const opener = `${seatName(game.stage, game.turn)} abre a mão.`;
  if (!pair) return `<div class="center-copy"><h2>Troca de cargos</h2><p>Você está Neutro. ${opener}</p></div><button type="button" class="button button-gold" data-action="exchange">Continuar</button>`;
  const receives = pair.upper === PLAYER;
  const partner = seatName(game.stage, receives ? pair.lower : pair.upper);
  const explanation = receives ? 'Escolha na sua mão as cartas que quer devolver.' : `Você entrega ${pair.gift.length === 1 ? 'a carta mais alta' : 'as cartas mais altas'} a ${partner}.`;
  return `<div class="center-copy"><h2>Troca de cargos</h2><p class="exchange-instruction">${explanation}</p><p>${opener}</p></div>
    <div class="exchange-preview"><p>${receives ? `De ${partner} para você` : `De você para ${partner}`}</p><div class="pile exchange-pile">${pair.gift.map(card => cardMarkup(card)).join('')}</div></div>
    ${receives ? '' : '<button type="button" class="button button-gold" data-action="exchange">Confirmar troca</button>'}`;
}

function displayResult(game) {
  const complete = game.phase === 'stage-end';
  const advanced = complete && qualified(game);
  const final = game.stage === TABLES.length - 1;
  const title = complete ? (advanced ? (final ? 'Campanha concluída' : 'Próxima mesa liberada') : 'Hora da revanche?') : 'Fim da mão';
  const ordering = game.finished.map((seat, index) => `<li style="--place:${index}"><span>${index + 1}º</span><strong>${seatName(game.stage, seat)}</strong><span>${TABLES[game.stage].roles[index]}</span></li>`).join('');
  const text = complete ? (advanced ? (final ? 'Você bateu na última fase do bairro.' : 'Tem uma cadeira esperando na próxima mesa.') : 'Bata em uma das três mãos para avançar.') : 'Os cargos definem a troca da próxima mão.';
  const button = advanced && !final ? ['next-table', 'Próxima mesa'] : complete ? ['replay', 'Revanche'] : ['next-hand', 'Próxima mão'];
  const count = game.last?.type === 'play' ? game.last.count : 0;
  const last = TABLES[game.stage].scene === 'kitchen' && count >= 1 && count <= 4 && game.discard.length >= count
    ? displayPile(game.discard.slice(-count), `Última jogada · ${seatName(game.stage, game.last.seat)}`) : '';
  return `<div class="center-copy"><h2>${title}</h2><p>${text}</p></div>${last}<ol class="standings">${ordering}</ol><button type="button" class="button button-gold" data-action="${button[0]}">${button[1]} <span aria-hidden="true">→</span></button>`;
}

const combinationNames = ['', 'Carta', 'Par', 'Trinca', 'Quadra'];
const coverPrompts = ['', 'Cubra com uma carta mais alta.', 'Jogue um par de valor maior.', 'Jogue uma trinca de valor maior.', 'Jogue uma quadra de valor maior.'];

function displayPile(cards, label, closed = false) {
  return `<div class="played-cards"><div class="pile${closed ? ' pile-closed' : ''}">${cards.map(card => cardMarkup(card)).join('')}</div><p class="pile-label">${label}</p></div>`;
}

function displayPlay(game) {
  const human = game.turn === PLAYER;
  const title = human ? 'Sua vez' : `Vez de ${seatName(game.stage, game.turn)}`;
  const pile = game.pile;
  const kitchen = TABLES[game.stage].scene === 'kitchen';
  const demand = pile ? coverPrompts[pile.cards.length] : 'A mesa está aberta.';
  const recent = pile ?? (game.last?.highest ? { seat: game.last.seat, cards: game.discard.slice(-game.last.count) } : null);
  let label = 'Sequência encerrada';
  if (pile) {
    const owner = seatName(game.stage, pile.seat);
    const { rank, suit } = cardFace(pile.cards[0]);
    const name = pile.cards.length === 1 ? `${rank} de ${suit}` : `${combinationNames[pile.cards.length]} de ${rank}`;
    label = kitchen ? `${name} · ${owner}` : `${owner} na mesa`;
  }
  const last = recent ? displayPile(recent.cards, label, !pile) : '';
  const finished = game.finished.includes(PLAYER);
  const copy = `<div class="center-copy"><h2>${title}</h2><p class="turn-hint">${human ? demand : finished ? 'Você bateu. A mesa decide os outros cargos.' : demand}</p></div>`;
  return kitchen ? last + copy : copy + (last || '<span class="open-table" aria-hidden="true">♣</span>');
}

function renderTable(flight) {
  const { game, stage } = state;
  el('game-surface').dataset.scene = TABLES[stage].scene ?? '';
  renderOptions();
  el('game-surface').dataset.phase = game?.phase ?? 'ready';
  el('game-surface').dataset.presentation = presentation?.kind ?? '';
  el('round').textContent = game ? `Mão ${handNumber(game)} de ${HANDS_PER_TABLE}` : 'Partida solo';
  renderOpponents();
  renderDialogue();
  el('table-center').innerHTML = presentation
    ? `<div class="center-copy"><h2>${presentation.title}</h2></div><span id="presentation-center" class="open-table" aria-hidden="true">♣</span>
      <div id="transfer-route" class="transfer-route" aria-hidden="true" hidden><b id="transfer-from"></b><span>→</span><b id="transfer-to"></b></div>`
    : !game ? displayReady()
    : game.phase === 'exchange' ? displayExchange(game)
    : game.phase === 'playing' ? displayPlay(game)
    : displayResult(game);
  const cards = el('table-center').querySelectorAll('.played-cards .pile .card');
  const pileKey = cards.length ? `${handNumber(game)}:${game.discard.length}` : '';
  if (pileKey && pileKey !== lastPile) {
    if (flight) animatePlay(cards, flight);
    else animateCards(cards, 0);
  }
  lastPile = pileKey;
  const finish = TABLES[stage].scene === 'kitchen' && !presentation && game?.last?.wentOut;
  const toast = el('toast');
  const message = finish ? finishNote(game) : tableNote(game);
  toast.toggleAttribute('data-finish', !!finish);
  const opponentPass = TABLES[stage].scene === 'kitchen' && !presentation && game?.last?.type === 'pass'
    && game.last.seat !== PLAYER && !game.last.cleared;
  toast.toggleAttribute('data-quiet', !!opponentPass);
  if (toast.textContent !== message) toast.textContent = message;
  renderTutorial();
}

function renderDialogue(transfer) {
  clearTimeout(dialogueTimer);
  const kitchen = TABLES[state.stage].scene === 'kitchen';
  const bar = el('table-dialogue');
  bar.hidden = !kitchen;
  if (!kitchen) return;
  const line = !presentation || transfer ? kitchenDialogue(state.game, transfer) : null;
  const bubble = el('dialogue-line');
  bubble.style.visibility = line ? 'visible' : 'hidden';
  bar.dataset.speaker = line?.person ?? '';
  if (!line) return;
  const name = CHARACTERS[line.person].name;
  if (el('dialogue-who').textContent !== name) el('dialogue-who').textContent = name;
  if (el('dialogue-words').textContent !== line.text) el('dialogue-words').textContent = line.text;
  if (state.game) dialogueTimer = setTimeout(() => { bubble.style.visibility = 'hidden'; }, 3500);
}

function renderTutorial() {
  const enabled = tutorialEnabled(state.tutorial);
  el('tutorial-toggle').textContent = enabled ? 'Encerrar tutorial' : 'Ativar tutorial';
  el('tutorial-tip').hidden = !enabled || !!presentation;
  if (el('tutorial-tip').hidden) return;
  const { title, message } = tutorialTip(state.game);
  if (el('tutorial-tip-title').textContent !== title) el('tutorial-tip-title').textContent = title;
  if (el('tutorial-tip-message').textContent !== message) el('tutorial-tip-message').textContent = message;
}

function setTutorial(mode) {
  state.tutorial = mode;
  saveProgress();
  renderTutorial();
}

function animateCards(cards, stagger) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const duration = TABLES[state.stage].scene === 'kitchen' && !state.fast ? 255 : 170;
  cards.forEach((card, index) => card.animate([
    { opacity: 0.45, transform: 'translateY(9px) scale(.96)' },
    { opacity: 1, transform: 'translateY(0) scale(1)' },
  ], { duration, delay: Math.min(index, 8) * stagger, easing: 'cubic-bezier(.2,.7,.3,1)' }));
}

function finishNote(game) {
  const { seat, highest } = game.last;
  const place = game.finished.indexOf(seat) + 1;
  const name = seatName(game.stage, seat);
  return `${name} bateu em ${place}º lugar.${highest ? ' A maior carta encerrou a sequência.' : ''}`;
}

function tableNote(game) {
  if (presentation) return presentation.message;
  if (note) return note;
  if (game?.phase === 'playing' && game.last?.highest) return `${cardFace(game.discard.at(-1)).rank === 'A' ? 'O Ás' : 'O 2'} encerrou a sequência.`;
  if (game?.rules === LEGACY_RULES && (game.phase === 'playing' || game.phase === 'exchange')) return 'A ordem nova vale na próxima mão. Esta conserva a ordem da beta 0.001.';
  if (game?.phase !== 'playing' || !game.last) return '';
  if (game.last.type === 'exchange') return 'Trocas concluídas.';
  const subject = seatName(game.stage, game.last.seat);
  if (game.last.cleared) return `${subject} ${game.last.type === 'pass' ? 'passou' : 'bateu'}. Nova sequência.`;
  if (game.last.wentOut) return `${subject} bateu.`;
  return game.last.type === 'pass' ? `${subject} passou.` : '';
}

function renderHand() {
  const { game } = state;
  const kitchen = TABLES[state.stage].scene === 'kitchen';
  const hand = el('hand');
  const dealing = presentation?.kind === 'deal';
  const cards = game && !dealing ? sortedHand(presentation?.hand ?? game.hands[PLAYER], game.rules) : [];
  const betweenHands = game && ['hand-end', 'stage-end'].includes(game.phase);
  const myExchange = !presentation && game?.phase === 'exchange' && playerExchange(game)?.upper === PLAYER;
  const canSelect = !presentation && (game?.phase === 'playing' || myExchange);
  const role = game ? roleFor(game, PLAYER) : '';
  const place = kitchen && game?.phase === 'playing' ? game.finished.indexOf(PLAYER) + 1 : 0;
  const playerRole = el('player-role');
  playerRole.textContent = place ? `Bateu · ${place}º` : role || 'Sem cargo';
  playerRole.classList.toggle('player-finished', !!place);
  el('game-surface').classList.toggle('human-turn', !presentation && game?.phase === 'playing' && game.turn === PLAYER);
  el('hand-meta').textContent = dealing ? '' : cards.length ? `${cards.length} ${cards.length === 1 ? 'carta' : 'cartas'}` : game ? 'Mão vazia' : '';
  const markup = cards.length && !betweenHands
    ? cards.map(card => cardMarkup(card, canSelect)).join('')
    : `<p class="hand-empty">${dealing ? 'Recebendo as cartas…' : !game ? 'Suas cartas aparecem aqui.' : betweenHands && cards.length ? 'As cartas restantes voltam ao baralho.' : 'Você bateu.'}</p>`;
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
  moveBar.hidden = !!presentation || (game?.phase !== 'playing' && !myExchange);
  if (moveBar.hidden) return;
  const passButton = el('pass');
  const playButton = el('play');
  const onTurn = game.turn === PLAYER && game.phase === 'playing';
  const watching = game.phase === 'playing' && game.finished.includes(PLAYER);
  const issue = onTurn && selected.size ? playIssue(game.hands[PLAYER], game.pile, [...selected], game.rules) : '';
  el('finish-hand').hidden = !watching;
  passButton.hidden = watching || myExchange || !game.pile;
  passButton.disabled = !onTurn || !game.pile;
  playButton.hidden = watching;
  el('play-label').textContent = myExchange ? (kitchen ? `Devolver ${playerExchange(game).count}` : 'Devolver')
    : kitchen && onTurn && selected.size && !issue ? `Jogar ${combinationNames[selected.size].toLowerCase()}` : 'Jogar';
  playButton.title = myExchange ? 'Devolver (Enter ou A)' : 'Jogar (Enter ou A)';
  playButton.disabled = myExchange ? selected.size !== playerExchange(game).count : !onTurn || !selected.size || !!issue;
  el('move-hint').textContent = myExchange ? `Escolha ${playerExchange(game).count} ${playerExchange(game).count === 1 ? 'carta sua' : 'cartas suas'} para devolver.`
    : issue || (onTurn ? (selected.size ? `${selected.size} ${selected.size === 1 ? 'selecionada' : 'selecionadas'}` : 'Toque nas cartas para selecionar.') : game.finished.includes(PLAYER) ? 'Sua mão terminou.' : 'Aguarde sua vez.');
}

function renderOptions() {
  const menu = TABLES[state.stage].scene === 'kitchen' || singleColumn.matches;
  const options = el('table-options');
  const controls = el('settings-controls');
  const destination = menu ? controls : document.querySelector('.game-layout');
  const closing = !menu && el('settings').open;
  if (closing) el('settings').close();
  if (options.parentElement !== destination) destination.append(options);
  const sound = el('sound-toggle');
  if (menu && sound.parentElement !== controls) controls.prepend(sound);
  if (!menu && sound.parentElement === controls) el('settings-open').before(sound);
  el('settings-open').hidden = !menu;
  if (closing) options.querySelector('[aria-current="step"]')?.focus({ preventScroll: true });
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

function render(flight) {
  renderTable(flight);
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
  if (presentation || !botPending() || document.hidden || document.querySelector('dialog[open]')) return;
  const game = state.game;
  const kitchen = TABLES[game.stage].scene === 'kitchen';
  const pause = kitchen ? kitchenPause(game) : game.finished.includes(PLAYER) ? 430 : 720;
  const fastFloor = kitchen && game.last?.wentOut ? 1050 : 0;
  timer = setTimeout(() => {
    if (state.game !== game || !botPending()) return;
    note = '';
    const cards = computerTurn(game);
    const flight = playOrigins(game.turn, cards);
    takeTurn(game, game.turn, cards);
    cardEffect(cards.length ? 'play' : 'pass');
    updateProgress();
    renderTable(flight);
    renderHand();
    if (game.phase === 'stage-end') renderSidebar();
    queueComputer();
  }, state.fast ? Math.max(fastFloor, Math.round(pause / FAST_RATE)) : pause);
}

function seatElement(seat) {
  return el('game-surface').querySelector(`[data-seat="${seat}"]`);
}

function seatRect(seat) {
  return seatElement(seat).querySelector('.seat-anchor, .portrait, .player-marker').getBoundingClientRect();
}

function visibleSelectionRects() {
  const hand = el('hand');
  const area = hand.getBoundingClientRect();
  const rects = new Map();
  for (const button of hand.querySelectorAll('[data-card][aria-pressed="true"]')) {
    const rect = button.getBoundingClientRect();
    const center = rect.left + rect.width / 2;
    if (center >= area.left && center <= area.right) rects.set(Number(button.dataset.card), rect);
  }
  return rects;
}

function playOrigins(seat, cards) {
  if (!cards.length || TABLES[state.stage].scene !== 'kitchen' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const origin = seatRect(seat);
  const own = seat === PLAYER ? visibleSelectionRects() : new Map();
  return cards.map(card => own.get(card) ?? origin);
}

function animatePlay(cards, origins) {
  cards.forEach((card, index) => {
    const from = origins[index];
    if (!from) return;
    const to = card.getBoundingClientRect();
    const x = from.left + from.width / 2 - to.left - to.width / 2;
    const y = from.top + from.height / 2 - to.top - to.height / 2;
    const size = Math.max(.52, Math.min(1, from.width / to.width));
    card.animate([
      { transform: `translate(${x}px, ${y}px) rotate(-7deg) scale(${size})`, opacity: .36 },
      { transform: 'translate(0, 0) rotate(0deg) scale(1)', opacity: 1 },
    ], { duration: state.fast ? 205 : 390, delay: index * 30, fill: 'backwards', easing: 'cubic-bezier(.18,.75,.28,1)' });
  });
}

function focusNextAction() {
  if (document.querySelector('dialog[open]')) return;
  const center = el('table-center');
  (center.querySelector('button') || center).focus({ preventScroll: true });
}

async function presentTransfers(game, returning, ownCards = new Map()) {
  const layer = el('card-flights');
  const kitchen = TABLES[game.stage].scene === 'kitchen';
  for (const pair of game.exchange) {
    const from = returning ? pair.upper : pair.lower;
    const to = returning ? pair.lower : pair.upper;
    const cards = returning ? pair.returned : pair.gift;
    const seeFaces = from === PLAYER || to === PLAYER;
    const source = seatElement(from);
    const target = seatElement(to);
    source.dataset.transfer = 'from';
    target.dataset.transfer = 'to';
    const quantity = cards.length === 1 ? '1 carta' : `${cards.length} cartas`;
    const destination = to === PLAYER ? 'você' : seatName(game.stage, to);
    const origin = seatName(game.stage, from);
    el('toast').textContent = `${origin} ${returning ? 'devolve' : 'entrega'} ${quantity} a ${destination}.`;
    if (kitchen) {
      const route = el('transfer-route');
      el('presentation-center').hidden = true;
      el('transfer-from').textContent = origin;
      el('transfer-to').textContent = seatName(game.stage, to);
      route.hidden = false;
      renderDialogue({ seat: from, type: returning ? 'return' : 'gift' });
    }
    cardEffect('exchange');
    try {
      const fromRect = seatRect(from);
      const toRect = seatRect(to);
      await flyCards(layer, cards.map((card, index) => ({
        from: from === PLAYER ? ownCards.get(card) ?? fromRect : fromRect,
        to: toRect,
        face: seeFaces ? cardMarkup(card) : '',
        delay: index * (kitchen ? 175 : 95),
        duration: kitchen ? 1050 : undefined,
        offset: (index - (cards.length - 1) / 2) * 18,
      })), state.fast);
    } finally {
      delete source.dataset.transfer;
      delete target.dataset.transfer;
    }
  }
}

async function presentHand(deal, focus) {
  const { game } = state;
  try {
    if (deal) {
      presentation = { kind: 'deal', title: 'Distribuindo as cartas', message: '' };
      render();
      const from = el('presentation-center').getBoundingClientRect();
      const seats = game.hands.length;
      const kitchen = TABLES[game.stage].scene === 'kitchen';
      const flights = Array.from({ length: seats * 2 }, (_, index) => ({
        from,
        to: seatRect((game.dealer + 1 + index) % seats),
        delay: index * (kitchen ? 106 : 85),
        duration: kitchen ? 625 : undefined,
      }));
      cardEffect('deal');
      await flyCards(el('card-flights'), flights, state.fast);
    }
    if (game.phase === 'exchange') {
      presentation = { kind: 'receiving', title: 'Entrega das cartas fortes', message: '' };
      render();
      await presentTransfers(game, false);
    }
  } finally {
    presentation = null;
    render();
    if (focus) focusNextAction();
  }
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
  if (state.tutorial === 'ask') {
    const dialog = el('tutorial-choice');
    dialog.returnValue = '';
    dialog.showModal();
    return;
  }
  playOpening();
  state.game = newGame(state.stage, state.level);
  selected.clear();
  note = '';
  saveProgress();
  void presentHand(true, true);
}

function submitTurn(cards) {
  if (presentation) return;
  const game = state.game;
  const focused = document.activeElement;
  const usedHand = el('hand').contains(focused) || el('move-bar').contains(focused);
  const flight = playOrigins(PLAYER, cards);
  const error = takeTurn(game, PLAYER, cards);
  if (error) {
    el('move-hint').textContent = error;
    return;
  }
  cardEffect(cards.length ? 'play' : 'pass');
  selected.clear();
  note = '';
  updateProgress();
  render(flight);
  if (usedHand) el('table-center').focus({ preventScroll: true });
}

function showHandResult() {
  if (presentation || !botPending() || !state.game.finished.includes(PLAYER)) return;
  while (botPending()) takeTurn(state.game, state.game.turn, computerTurn(state.game));
  updateProgress();
  render();
  el('table-center').querySelector('button')?.focus({ preventScroll: true });
}

async function submitExchange() {
  if (presentation) return;
  const game = state.game;
  const pair = playerExchange(game);
  const leaving = pair?.lower === PLAYER ? pair.gift : [...selected];
  const hand = game.hands[PLAYER].filter(card => !leaving.includes(card));
  const ownCards = visibleSelectionRects();
  if (!completeExchange(game, [...selected])) return;
  if (tutorialFinished(state.tutorial, game)) state.tutorial = 'off';
  selected.clear();
  presentation = { kind: 'returning', title: 'Devolução das cartas', message: '', hand };
  saveProgress();
  render();
  try {
    await presentTransfers(game, true, ownCards);
  } finally {
    presentation = null;
    note = pair ? 'Sua troca foi concluída.' : 'Trocas concluídas.';
    render();
    focusNextAction();
  }
}

el('hand').addEventListener('click', event => {
  const button = event.target.closest('[data-card]');
  if (!button || presentation) return;
  pointerCard = event.detail ? button : undefined;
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
el('hand').addEventListener('focusout', () => { pointerCard = undefined; });

el('hand').addEventListener('wheel', event => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
  const hand = event.currentTarget;
  const page = document.scrollingElement;
  const forward = event.deltaY > 0;
  const pageSpace = forward ? page.scrollHeight - page.clientHeight - page.scrollTop : page.scrollTop;
  const handSpace = forward ? hand.scrollWidth - hand.clientWidth - hand.scrollLeft : hand.scrollLeft;
  if (pageSpace > 1 || handSpace <= 1) return;
  const unit = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16
    : event.deltaMode === WheelEvent.DOM_DELTA_PAGE ? hand.clientWidth : 1;
  event.preventDefault();
  hand.scrollLeft += event.deltaY * unit;
}, { passive: false });

el('hand').addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  const current = event.target.closest('[data-card]');
  if (!current || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
  const next = event.key === 'ArrowLeft' ? current.previousElementSibling : current.nextElementSibling;
  if (!next) return;
  event.preventDefault();
  next.focus();
});

el('play').addEventListener('click', () => state.game.phase === 'exchange' ? submitExchange() : submitTurn([...selected]));
el('pass').addEventListener('click', () => submitTurn([]));
el('finish-hand').addEventListener('click', showHandResult);
el('table-center').addEventListener('click', event => {
  if (presentation) return;
  const action = event.target.closest('[data-action]')?.dataset.action;
  if (action === 'start' || action === 'replay') start();
  if (action === 'exchange') submitExchange();
  if (action === 'next-hand' && nextHand(state.game)) {
    note = '';
    selected.clear();
    saveProgress();
    void presentHand(true, true);
  }
  if (action === 'next-table') openTable(state.stage + 1);
});

el('campaign').addEventListener('click', event => {
  const button = event.target.closest('[data-stage]');
  if (!button || button.disabled || presentation) return;
  const stage = Number(button.dataset.stage);
  if (stage === state.stage) return;
  if (el('settings').open) el('settings').close();
  if (state.game && state.game.phase !== 'stage-end') {
    tableToOpen = stage;
    el('switch-table').returnValue = 'cancel';
    el('switch-table').showModal();
    queueComputer();
  } else openTable(stage);
});

el('settings-open').addEventListener('click', () => {
  el('settings').showModal();
  queueComputer();
});
el('settings').addEventListener('close', queueComputer);
singleColumn.addEventListener('change', renderOptions);

el('switch-table').addEventListener('close', () => {
  if (el('switch-table').returnValue === 'switch') openTable(tableToOpen);
  else if (!el('settings-open').hidden) el('settings-open').focus({ preventScroll: true });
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

el('tutorial-choice').addEventListener('close', () => {
  const choice = el('tutorial-choice').returnValue;
  if (choice !== 'guided' && choice !== 'off') return;
  setTutorial(choice);
  start();
});
el('help-open').addEventListener('click', () => {
  const dialog = el('help');
  dialog.returnValue = 'close';
  dialog.showModal();
  queueComputer();
});
el('help').addEventListener('close', () => {
  if (el('help').returnValue === 'tutorial') {
    const firstHand = state.stage === 0 && (!state.game || state.game.history.length === 0);
    setTutorial(tutorialEnabled(state.tutorial) ? 'off' : firstHand ? 'guided' : 'manual');
  }
  queueComputer();
});
el('tutorial-stop').addEventListener('click', () => {
  setTutorial('off');
  el('help-open').focus({ preventScroll: true });
});
el('sound-toggle').addEventListener('click', () => {
  state.sound = !state.sound;
  renderSound();
  const clip = el('opening-audio');
  if (state.sound) {
    unlockEffects();
    playOpening();
  }
  else {
    clip.pause();
    clip.currentTime = 0;
    openingPlayed = false;
  }
  saveProgress();
});
document.addEventListener('pointerdown', unlockEffects);
el('pace').addEventListener('click', togglePace);
document.addEventListener('keydown', event => {
  if (event.defaultPrevented || event.repeat || event.ctrlKey || event.altKey || event.metaKey) return;
  unlockEffects();
  const { key } = event;
  const target = event.target instanceof Element ? event.target : document.activeElement;
  if (document.querySelector('dialog[open]') || target?.closest('input, textarea, select, [contenteditable]')) return;
  if (key === 'Tab') pointerCard = undefined;
  if (key.toLowerCase() === 'r') {
    togglePace();
    return;
  }
  const playWithA = key.toLowerCase() === 'a';
  if (event.shiftKey || (key !== ' ' && key !== 'Enter' && !playWithA) || el('move-bar').hidden) return;
  const control = target?.closest('button, a[href], summary');
  if (control && control !== pointerCard) {
    const selectedByKeyboard = key === 'Enter' && control.matches('#hand [data-card][aria-pressed="true"]');
    if (!selectedByKeyboard && !(playWithA && control.matches('#hand [data-card], #play'))) return;
  }
  const button = el(key === ' ' ? 'pass' : 'play');
  if (button.hidden || button.disabled) return;
  event.preventDefault();
  button.click();
});
document.addEventListener('visibilitychange', queueComputer);

if (state.game?.phase === 'exchange') void presentHand(false, false);
else render();
