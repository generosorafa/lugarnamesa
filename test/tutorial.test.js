import assert from 'node:assert/strict';
import test from 'node:test';
import { completeExchange, newGame, nextHand } from '../public/game.js';
import { restoreTutorial, tutorialFinished, tutorialTip } from '../public/tutorial.js';

const fixed = size => size - 1;

test('a pergunta é só para novos jogadores e a escolha permanece ao recarregar', () => {
  const game = newGame(0, 1, fixed);
  assert.equal(restoreTutorial(undefined, null, 0), 'ask');
  assert.equal(restoreTutorial(undefined, game, 0), 'off');
  assert.equal(restoreTutorial(undefined, null, 1), 'off');
  assert.equal(restoreTutorial('off', null, 0), 'off');
  assert.equal(restoreTutorial('guided', game, 0), 'guided');
});

test('a orientação de cobrir ou passar usa as combinações que existem na mão', () => {
  const game = newGame(0, 1, fixed);
  game.turn = 0;
  game.pile = { seat: 1, cards: [4, 17] };
  game.discard = [...game.pile.cards];
  game.hands[0] = [5, 18];
  assert.equal(tutorialTip(game).title, 'Cubra ou passe');
  assert.match(tutorialTip(game).message, /2 cartas iguais de valor maior que 7/);
  game.hands[0] = [5, 6];
  assert.equal(tutorialTip(game).title, 'Pode passar');
  assert.match(tutorialTip(game).message, /dois 8 cobrem dois 7/);
});

test('o tutorial explica a troca de acordo com o cargo e a estreia termina após confirmar', () => {
  for (const [order, role, text] of [
    [[0, 1, 2], 'Presidente', /Escolha duas cartas suas/],
    [[1, 0, 2], 'Neutro', /Acompanhe a troca dos outros/],
    [[1, 2, 0], 'Miserável', /entrega as suas duas cartas mais fortes/],
  ]) {
    const game = newGame(0, 1, fixed);
    game.history = [order];
    game.finished = order;
    game.phase = 'hand-end';
    assert.equal(tutorialTip(game).title, `Você ficou ${role}`);
    nextHand(game, fixed);
    assert.equal(tutorialTip(game).title, `Seu cargo é ${role}`);
    assert.match(tutorialTip(game).message, text);
    assert.equal(tutorialFinished('guided', game), false);
    const cards = role === 'Presidente' ? game.hands[0].slice(0, 2) : [];
    assert.equal(completeExchange(game, cards), true);
    assert.equal(tutorialFinished('guided', game), true);
    assert.equal(restoreTutorial('guided', game, 0), 'off');
    assert.equal(restoreTutorial('manual', game, 0), 'manual');
  }
});
