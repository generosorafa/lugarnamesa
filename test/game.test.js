import assert from 'node:assert/strict';
import test from 'node:test';
import { CURRENT_RULES, LEGACY_RULES, cardFace, completeExchange, computerTurn, deal, newGame, nextHand, playIssue, playerExchange, qualified, rankOf, restorableGame, settleHighestPile, takeTurn } from '../public/game.js';

const unchangedOrder = size => size - 1;

test('na cozinha, Lia guarda o par alto e Beto prefere baixar o par com a mesma mão', () => {
  const hand = [12, 8, 21];
  const game = { stage: 0, difficulty: 1, rules: CURRENT_RULES, hands: [[1, 2, 3], hand, hand], pile: null, discard: [] };
  assert.deepEqual(computerTurn({ ...game, turn: 1 }), [12]);
  assert.deepEqual(computerTurn({ ...game, turn: 2 }), [8, 21]);
});

test('distribui a ordem completa sem substituir cartas, com sobras após quem distribui', () => {
  const hands = deal(3, 0, unchangedOrder);
  assert.deepEqual(hands.map(cards => cards.length), [17, 18, 17]);
  assert.deepEqual(hands[1], Array.from({ length: 18 }, (_, index) => index * 3));
  for (const seats of [3, 4, 5, 6, 7]) {
    const dealt = deal(seats, 0);
    assert.equal(new Set(dealt.flat()).size, seats >= 6 ? 104 : 52);
    assert.ok(Math.max(...dealt.map(cards => cards.length)) - Math.min(...dealt.map(cards => cards.length)) <= 1);
  }
});

test('aceita cópias de baralhos distintos e exige uma combinação maior do mesmo tamanho', () => {
  const hand = [0, 13, 26, 39, 52, 1, 53];
  assert.equal(playIssue(hand, null, [0, 52]), '');
  assert.match(playIssue(hand, null, [0, 13, 26, 39, 52]), /quatro/);
  assert.match(playIssue(hand, { cards: [0, 13] }, [0, 52]), /mais alto/);
  assert.match(playIssue(hand, { cards: [0, 13] }, [1]), /2 cartas/);
  assert.equal(playIssue(hand, { cards: [0, 13] }, [1, 53]), '');
});

test('o 2 é o menor e o Ás é o maior, mantendo a face dos IDs salvos', () => {
  const two = 12;
  const three = 0;
  const ace = 11;
  assert.equal(cardFace(two).rank, '2');
  assert.equal(cardFace(ace).rank, 'A');
  assert.equal(playIssue([three, ace], { cards: [two] }, [three]), '');
  assert.match(playIssue([two, three], { cards: [ace] }, [two]), /mais alto/);
  assert.equal(playIssue([two], { cards: [ace] }, [two], LEGACY_RULES), '');
});

test('depois da troca o Presidente abre, mesmo quando não é o primeiro a receber', () => {
  const game = newGame(0, 1, unchangedOrder);
  game.rules = LEGACY_RULES;
  assert.equal(restorableGame(JSON.parse(JSON.stringify(game))), true);
  game.history = [[2, 0, 1]];
  game.phase = 'hand-end';
  assert.equal(nextHand(game, unchangedOrder), true);
  assert.equal(game.rules, CURRENT_RULES);
  assert.notEqual((game.dealer + 1) % game.hands.length, 2);
  assert.equal(game.turn, 2);
  assert.equal(completeExchange(game), true);
  assert.equal(game.turn, 2);
  assert.equal(restorableGame(JSON.parse(JSON.stringify(game))), true);
});

test('quando o autor bate e os outros passam, o próximo lugar com cartas abre', () => {
  const game = { phase: 'playing', hands: [[2], [0, 1], [13, 14]], turn: 0, finished: [], passed: [], discard: [], pile: null, history: [] };
  assert.equal(takeTurn(game, 0, [2]), '');
  assert.deepEqual(game.finished, [0]);
  assert.equal(takeTurn(game, 1, []), '');
  assert.equal(takeTurn(game, 2, []), '');
  assert.equal(game.turn, 1);
  assert.equal(game.pile, null);
  assert.deepEqual(game.passed, []);
  assert.equal(takeTurn(game, 1, [0]), '');
  assert.equal(takeTurn(game, 2, [14]), '');
  assert.equal(takeTurn(game, 1, []), '');
  assert.equal(takeTurn(game, 2, [13]), '');
  assert.deepEqual(game.finished, [0, 2, 1]);
  assert.equal(game.phase, 'hand-end');
});

test('o Ás encerra a sequência e devolve a abertura a quem o jogou', () => {
  const game = { phase: 'playing', rules: CURRENT_RULES, hands: [[11, 12], [0, 1], [2, 3]], turn: 0, finished: [], passed: [2], discard: [10], pile: { seat: 1, cards: [10] }, history: [] };
  assert.equal(takeTurn(game, 0, [11]), '');
  assert.equal(game.pile, null);
  assert.equal(game.turn, 0);
  assert.deepEqual(game.passed, []);
  assert.equal(game.last.highest, true);
  assert.match(takeTurn(game, 0, []), /abrir/);
  assert.equal(takeTurn(game, 0, [12]), '');
  assert.equal(game.turn, 1);
});

test('um par de Ases fecha a sequência e o próximo lugar abre se o autor bateu', () => {
  const game = { phase: 'playing', rules: CURRENT_RULES, hands: [[11, 24], [0, 13], [2, 15]], turn: 0, finished: [], passed: [1], discard: [10, 23], pile: { seat: 2, cards: [10, 23] }, history: [] };
  assert.equal(takeTurn(game, 0, [11, 24]), '');
  assert.equal(game.pile, null);
  assert.equal(game.turn, 1);
  assert.deepEqual(game.finished, [0]);
  assert.deepEqual(game.passed, []);
});

test('retomar um save com Ás na mesa resolve a espera sem mudar as cartas', () => {
  const game = newGame(0, 1, unchangedOrder);
  game.hands = game.hands.map(hand => hand.filter(card => card !== 11));
  game.discard = [11];
  game.turn = 1;
  game.pile = { seat: 0, cards: [11] };
  assert.equal(restorableGame(game), true);
  assert.equal(settleHighestPile(game), true);
  assert.equal(game.turn, 0);
  assert.deepEqual(game.discard, [11]);
  assert.equal(restorableGame(game), true);
});

test('troca de sete lugares respeita o Apertado e conserva cartas e tamanhos', () => {
  const game = newGame(4, 1, unchangedOrder);
  game.history = [[0, 1, 2, 3, 4, 5, 6]];
  game.phase = 'hand-end';
  assert.equal(nextHand(game, unchangedOrder), true);
  assert.equal(restorableGame(JSON.parse(JSON.stringify(game))), true);
  assert.deepEqual(game.exchange.map(({ upper, lower, count }) => [upper, lower, count]), [[0, 6, 2], [1, 5, 2], [2, 4, 1]]);
  const pair = playerExchange(game);
  const before = game.hands.map(hand => hand.length);
  const neutral = [...game.hands[3]];
  assert.equal(completeExchange(game, pair.gift), false);
  const returnCards = [...game.hands[0]].sort((a, b) => rankOf(b) - rankOf(a)).slice(0, 2);
  assert.equal(completeExchange(game, returnCards), true);
  assert.deepEqual(game.hands.map(hand => hand.length), before);
  assert.deepEqual(game.hands[3], neutral);
  assert.equal(new Set(game.hands.flat()).size, 104);
  assert.ok(pair.gift.every(card => game.hands[0].includes(card)));
  assert.equal(restorableGame(JSON.parse(JSON.stringify(game))), true);
});

test('todas as mesas encerram três mãos e salvam a classificação', () => {
  for (const stage of [0, 1, 2, 3, 4]) {
    for (const level of [0, 1, 2]) {
      const game = newGame(stage, level);
      for (let hand = 0; hand < 3; hand++) {
        if (game.phase === 'hand-end') nextHand(game);
        if (game.phase === 'exchange') {
          const humanChooses = playerExchange(game)?.upper === 0;
          assert.equal(completeExchange(game, humanChooses ? game.hands[0].slice(0, playerExchange(game).count) : []), true);
        }
        let turns = 0;
        while (game.phase === 'playing') {
          assert.ok(++turns < 750);
          const cards = game.turn === 0 ? (game.pile ? [] : [game.hands[0][0]]) : computerTurn(game);
          assert.equal(takeTurn(game, game.turn, cards), '');
        }
        assert.equal(restorableGame(JSON.parse(JSON.stringify(game))), true);
        assert.equal(game.finished.length, stage + 3);
      }
      assert.equal(game.phase, 'stage-end');
      assert.equal(game.history.length, 3);
      assert.equal(qualified(game), game.history.some(order => order[0] === 0));
    }
  }
});

test('rejeita uma partida salva com a vez em um lugar que já passou', () => {
  const game = newGame(0, 1, unchangedOrder);
  takeTurn(game, game.turn, [game.hands[game.turn][0]]);
  assert.equal(restorableGame(game), true);
  game.passed.push(game.turn);
  assert.equal(restorableGame(game), false);
});
