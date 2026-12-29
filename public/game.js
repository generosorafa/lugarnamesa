import { CHARACTERS, DIFFICULTIES, HANDS_PER_TABLE, PLAYER, TABLES } from './tables.js';

export const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
export const LEGACY_RULES = 1;
export const CURRENT_RULES = 2;
export const SUITS = ['♣', '♦', '♠', '♥'];
const SUIT_NAMES = ['paus', 'ouros', 'espadas', 'copas'];
const RANDOM_WORD = new Uint32Array(1);

export function uniformInteger(size) {
  const limit = Math.floor(2 ** 32 / size) * size;
  do {
    crypto.getRandomValues(RANDOM_WORD);
  } while (RANDOM_WORD[0] >= limit);
  return RANDOM_WORD[0] % size;
}

export function rankOf(card, rules = CURRENT_RULES) {
  // Keep physical card IDs compatible with saved hands from beta 0.001.
  const originalRank = card % RANKS.length;
  return rules === LEGACY_RULES ? originalRank : (originalRank + 1) % RANKS.length;
}

export function cardFace(card) {
  const suit = Math.floor(card / RANKS.length) % SUITS.length;
  return { rank: RANKS[rankOf(card)], symbol: SUITS[suit], suit: SUIT_NAMES[suit], red: suit % 2 === 1 };
}

export function deckSize(seats) {
  return seats >= 6 ? 104 : 52;
}

export function deal(seats, dealer, random = uniformInteger) {
  const deck = Array.from({ length: deckSize(seats) }, (_, card) => card);
  for (let index = deck.length - 1; index > 0; index--) {
    const other = random(index + 1);
    [deck[index], deck[other]] = [deck[other], deck[index]];
  }
  const hands = Array.from({ length: seats }, () => []);
  deck.forEach((card, offset) => hands[(dealer + 1 + offset) % seats].push(card));
  return hands;
}

function exchangePairs(order) {
  const seats = order.length;
  const pairs = [[order[0], order[seats - 1], 2]];
  if (seats >= 4) pairs.push([order[1], order[seats - 2], 2]);
  if (seats === 7) pairs.push([order[2], order[4], 1]);
  return pairs;
}

export function sortedHand(hand, rules) {
  return [...hand].sort((a, b) => rankOf(a, rules) - rankOf(b, rules) || a - b);
}

function exchangePlan(hands, order, rules) {
  const strength = card => rankOf(card, rules);
  return exchangePairs(order).map(([upper, lower, count]) => {
    const gift = [...hands[lower]].sort((a, b) => strength(b) - strength(a)).slice(0, count);
    const holding = new Map();
    for (const card of [...hands[upper], ...gift]) {
      const rank = strength(card);
      holding.set(rank, (holding.get(rank) ?? 0) + 1);
    }
    const returned = upper === PLAYER ? [] : [...hands[upper]].sort((a, b) => {
      const score = card => strength(card) + (holding.get(strength(card)) > 1 ? 5 : 0);
      return score(a) - score(b);
    }).slice(0, count);
    return { upper, lower, count, gift, returned };
  });
}

function beginHand(game, random) {
  const seats = TABLES[game.stage].roles.length;
  const previous = game.history.at(-1);
  game.rules = CURRENT_RULES;
  game.hands = deal(seats, game.dealer, random);
  game.turn = previous ? previous[0] : (game.dealer + 1) % seats;
  game.finished = [];
  game.passed = [];
  game.discard = [];
  game.pile = null;
  game.last = null;
  game.exchange = previous ? exchangePlan(game.hands, previous, game.rules) : [];
  game.phase = previous ? 'exchange' : 'playing';
}

export function newGame(stage, difficulty, random = uniformInteger) {
  const seats = TABLES[stage].roles.length;
  const game = { stage, difficulty, dealer: random(seats), history: [] };
  beginHand(game, random);
  return game;
}

export function nextHand(game, random = uniformInteger) {
  if (game.phase !== 'hand-end') return false;
  game.dealer = (game.dealer + 1) % game.hands.length;
  beginHand(game, random);
  return true;
}

export function playerExchange(game) {
  return game.exchange.find(pair => pair.upper === PLAYER || pair.lower === PLAYER);
}

export function roleFor(game, seat) {
  const order = game.phase === 'hand-end' || game.phase === 'stage-end' ? game.finished : game.history.at(-1);
  return order ? TABLES[game.stage].roles[order.indexOf(seat)] : '';
}

export function completeExchange(game, selection = []) {
  if (game.phase !== 'exchange') return false;
  const choice = playerExchange(game);
  if (choice?.upper === PLAYER && (selection.length !== choice.count || new Set(selection).size !== selection.length || selection.some(card => !game.hands[PLAYER].includes(card)))) return false;
  for (const pair of game.exchange) {
    const { upper, lower, gift } = pair;
    const returned = upper === PLAYER ? [...selection] : pair.returned;
    pair.returned = returned;
    game.hands[upper] = game.hands[upper].filter(card => !returned.includes(card)).concat(gift);
    game.hands[lower] = game.hands[lower].filter(card => !gift.includes(card)).concat(returned);
  }
  game.phase = 'playing';
  game.last = { type: 'exchange' };
  return true;
}

export function playIssue(hand, pile, selection, rules) {
  if (!selection.length) return pile ? '' : 'Escolha cartas para abrir.';
  if (selection.length > 4) return 'Jogue até quatro cartas.';
  if (new Set(selection).size !== selection.length || selection.some(card => !hand.includes(card))) return 'Escolha cartas da sua mão.';
  const rank = rankOf(selection[0], rules);
  if (selection.some(card => rankOf(card, rules) !== rank)) return 'Escolha cartas do mesmo valor.';
  if (pile && selection.length !== pile.cards.length) return `A mesa pede ${pile.cards.length === 1 ? 'uma carta' : `${pile.cards.length} cartas`}.`;
  if (pile && rank <= rankOf(pile.cards[0], rules)) return 'Escolha um valor mais alto.';
  return '';
}

function nextSeat(game, after, predicate) {
  for (let step = 1; step <= game.hands.length; step++) {
    const seat = (after + step) % game.hands.length;
    if (predicate(seat)) return seat;
  }
  return -1;
}

function closeSequence(game) {
  const author = game.pile.seat;
  game.turn = game.hands[author].length ? author : nextSeat(game, author, seat => game.hands[seat].length);
  game.pile = null;
  game.passed = [];
  game.last.cleared = true;
}

export function settleHighestPile(game) {
  if (game.phase !== 'playing' || !game.pile || rankOf(game.pile.cards[0], game.rules) !== RANKS.length - 1) return false;
  const { seat, cards } = game.pile;
  game.last = { type: 'play', seat, count: cards.length, wentOut: !game.hands[seat].length, highest: true };
  closeSequence(game);
  return true;
}

export function takeTurn(game, actor, selection) {
  if (game.phase !== 'playing' || game.turn !== actor) return 'Aguarde a sua vez.';
  const hand = game.hands[actor];
  const issue = playIssue(hand, game.pile, selection, game.rules);
  if (issue) return issue;

  if (selection.length) {
    game.hands[actor] = hand.filter(card => !selection.includes(card));
    game.pile = { seat: actor, cards: [...selection] };
    game.discard.push(...selection);
    const wentOut = game.hands[actor].length === 0;
    game.last = { type: 'play', seat: actor, count: selection.length, wentOut };
    if (wentOut) game.finished.push(actor);
    if (game.finished.length === game.hands.length - 1) {
      game.finished.push(game.hands.findIndex(cards => cards.length > 0));
      game.history.push([...game.finished]);
      game.pile = null;
      game.turn = null;
      game.phase = game.history.length === HANDS_PER_TABLE ? 'stage-end' : 'hand-end';
      return '';
    }
    if (settleHighestPile(game)) return '';
  } else {
    game.passed.push(actor);
    game.last = { type: 'pass', seat: actor };
  }

  const author = game.pile.seat;
  const next = nextSeat(game, actor, seat => seat !== author && game.hands[seat].length && !game.passed.includes(seat));
  if (next !== -1) game.turn = next;
  else closeSequence(game);
  return '';
}

export function qualified(game) {
  return game.history.some(order => order[0] === PLAYER);
}

export function handNumber(game) {
  return Math.min(HANDS_PER_TABLE, game.history.length + (game.phase === 'hand-end' || game.phase === 'stage-end' ? 0 : 1));
}

function legalChoices(hand, pile, rules) {
  const byRank = RANKS.map(() => []);
  for (const card of hand) byRank[rankOf(card, rules)].push(card);
  return byRank.flatMap((cards, rank) => {
    const min = pile ? pile.cards.length : 1;
    const max = Math.min(cards.length, pile ? pile.cards.length : 4);
    if (pile && rank <= rankOf(pile.cards[0], rules)) return [];
    const moves = [];
    for (let count = min; count <= max; count++) moves.push({ cards: cards.slice(0, count), rank, group: cards.length });
    return moves;
  });
}

export function canCover(hand, pile, rules) {
  return !!pile && legalChoices(hand, pile, rules).length > 0;
}

export function computerTurn(game, random = uniformInteger) {
  const seat = game.turn;
  const table = TABLES[game.stage];
  const rival = table.players[seat - 1];
  const profile = CHARACTERS[rival];
  const view = {
    hand: game.hands[seat], pile: game.pile, difficulty: game.difficulty,
    counts: game.hands.map(hand => hand.length), history: game.discard,
  };
  const moves = legalChoices(view.hand, view.pile, game.rules);
  if (!moves.length) return [];
  const close = moves.find(move => move.cards.length === view.hand.length);
  if (close) return close.cards;

  const opponentNear = view.counts.some((count, index) => index !== seat && count > 0 && count <= 2);
  const level = view.difficulty;
  const seen = RANKS.map(() => 0);
  for (const card of view.history) seen[rankOf(card, game.rules)]++;
  function score(move) {
    const splitsGroup = move.cards.length < Math.min(4, move.group);
    const removal = move.cards.length * (7 + profile.bold * 3);
    const reserve = splitsGroup ? 3 + level * 3 + profile.reserve * 2 : 0;
    const cardCost = move.rank * (0.5 + profile.reserve * 0.25);
    const pressure = level && opponentNear && view.pile ? move.rank * (level + profile.bold) * 0.8 : 0;
    const remembered = level === 2 ? seen.slice(move.rank + 1).reduce((sum, count) => sum + count, 0) * 0.16 : 0;
    const kitchenStyle = table.scene === 'kitchen'
      ? (rival === 'lia' ? -move.rank * 0.6 : (move.cards.length - 1) * 1.3)
      : 0;
    return removal - reserve - cardCost + pressure + remembered + kitchenStyle;
  }
  const ranked = moves.map(move => ({ move, score: score(move) })).sort((a, b) => b.score - a.score);
  if (view.pile && !opponentNear && ranked[0].move.rank > 8 && random(100) < 14 + profile.reserve * 19 - level * 4) return [];
  return ranked[level === 0 ? random(Math.min(3, ranked.length)) : 0].move.cards;
}

export function restorableGame(game) {
  if (!game || !Number.isInteger(game.stage) || !TABLES[game.stage] || !Number.isInteger(game.difficulty) || !DIFFICULTIES[game.difficulty]) return false;
  if (![LEGACY_RULES, CURRENT_RULES].includes(game.rules)) return false;
  if (!['playing', 'exchange', 'hand-end', 'stage-end'].includes(game.phase)) return false;
  const seats = TABLES[game.stage].roles.length;
  const total = deckSize(seats);
  const validCard = card => Number.isInteger(card) && card >= 0 && card < total;
  const validSeat = seat => Number.isInteger(seat) && seat >= 0 && seat < seats;
  const validSeats = list => Array.isArray(list) && list.every(validSeat) && new Set(list).size === list.length;
  const validCards = list => Array.isArray(list) && list.every(validCard) && new Set(list).size === list.length;
  if (!Array.isArray(game.hands) || game.hands.length !== seats || !game.hands.every(validCards) || !validCards(game.discard)) return false;
  const all = [...game.hands.flat(), ...game.discard];
  if (all.length !== total || new Set(all).size !== total || !validSeat(game.dealer)) return false;
  if (!validSeats(game.passed) || !validSeats(game.finished) || !Array.isArray(game.history) || game.history.length > HANDS_PER_TABLE || !game.history.every(order => validSeats(order) && order.length === seats)) return false;
  if (!Array.isArray(game.exchange) || !game.exchange.every(pair => pair && validSeat(pair.upper) && validSeat(pair.lower) && [1, 2].includes(pair.count) && validCards(pair.gift) && validCards(pair.returned))) return false;
  if (game.pile !== null && (!game.pile || !validSeat(game.pile.seat) || !validCards(game.pile.cards) || !game.pile.cards.length || game.pile.cards.length > 4 || !game.pile.cards.every(card => game.discard.includes(card) && rankOf(card) === rankOf(game.pile.cards[0])))) return false;
  if (game.phase === 'playing' || game.phase === 'exchange') {
    if (!validSeat(game.turn) || !game.hands[game.turn].length || game.passed.includes(game.turn) || game.history.length >= HANDS_PER_TABLE) return false;
    if (game.finished.length >= seats - 1 || game.hands.some((hand, seat) => (hand.length === 0) !== game.finished.includes(seat))) return false;
    if (game.passed.some(seat => !game.hands[seat].length) || (game.pile ? (game.pile.seat === game.turn || game.passed.includes(game.pile.seat)) : game.passed.length)) return false;
    if (game.phase === 'exchange') {
      const order = game.history.at(-1);
      const opener = game.rules === LEGACY_RULES ? (game.dealer + 1) % seats : order?.[0];
      if (!order || game.turn !== opener || game.discard.length || game.finished.length || JSON.stringify(game.exchange) !== JSON.stringify(exchangePlan(game.hands, order, game.rules))) return false;
    }
  } else if (game.turn !== null || game.pile !== null || game.finished.length !== seats || !game.history.length || !game.history.at(-1).every((seat, index) => seat === game.finished[index] && (game.hands[seat].length > 0) === (index === seats - 1)) || (game.phase === 'stage-end') !== (game.history.length === HANDS_PER_TABLE)) return false;
  if (game.last?.highest && (game.last.type !== 'play' || !Number.isInteger(game.last.count) || game.last.count < 1 || game.last.count > 4 || game.discard.length < game.last.count || rankOf(game.discard.at(-1), game.rules) !== RANKS.length - 1)) return false;
  return game.last === null || (game.last && ['exchange', 'play', 'pass'].includes(game.last.type) && (game.last.type === 'exchange' || validSeat(game.last.seat)));
}
