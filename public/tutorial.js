import { LEGACY_RULES, RANKS, canCover, cardFace, playerExchange, roleFor } from './game.js';
import { PLAYER, seatName } from './tables.js';

export function tutorialEnabled(mode) {
  return mode === 'guided' || mode === 'manual';
}

export function tutorialFinished(mode, game) {
  if (mode !== 'guided' || !game) return false;
  return game.history.length > 1 || (game.history.length === 1 && game.phase === 'playing');
}

export function restoreTutorial(mode, game, unlocked) {
  if (mode === 'off' || mode === 'manual') return mode;
  if (mode === 'guided') return tutorialFinished(mode, game) ? 'off' : mode;
  return game || unlocked ? 'off' : 'ask';
}

export function tutorialTip(game) {
  if (!game) return { title: 'O objetivo', message: 'Livre-se das suas cartas antes dos outros para virar Presidente.' };

  if (game.phase === 'exchange') {
    const pair = playerExchange(game);
    if (!pair) return { title: `Seu cargo é ${roleFor(game, PLAYER)}`, message: 'Você fica com as cartas que recebeu na distribuição. Acompanhe a troca dos outros e toque em Continuar.' };
    if (pair.upper === PLAYER) return { title: `Seu cargo é ${roleFor(game, PLAYER)}`, message: `Você recebe ${pair.count === 1 ? 'a melhor carta' : 'as duas melhores cartas'} do outro cargo. Escolha ${pair.count === 1 ? 'uma carta sua' : 'duas cartas suas'} de qualquer valor e toque em Devolver.` };
    return { title: `Seu cargo é ${roleFor(game, PLAYER)}`, message: `Você entrega ${pair.count === 1 ? 'a sua carta mais forte' : 'as suas duas cartas mais fortes'} e recebe a mesma quantidade de volta. Toque em Confirmar troca.` };
  }

  if (game.phase === 'hand-end' || game.phase === 'stage-end') {
    const role = roleFor(game, PLAYER);
    return { title: `Você ficou ${role}`, message: game.phase === 'hand-end' ? 'A ordem em que cada pessoa bateu define os cargos. Na próxima mão, esses cargos determinam a troca de cartas.' : 'Para avançar na campanha, basta bater primeiro em uma das três mãos.' };
  }

  if (!game.discard.length) {
    const ranks = game.rules === LEGACY_RULES ? [...RANKS.slice(1), RANKS[0]] : RANKS;
    return { title: 'Bata primeiro', message: `Livre-se de todas as cartas. A ordem da menor à maior é ${ranks.join(', ')}.${game.turn === PLAYER ? ' Para abrir, escolha de uma a quatro cartas do mesmo valor e toque em Jogar.' : ''}` };
  }

  if (game.last?.highest) {
    const rank = cardFace(game.discard.at(-1)).rank === 'A' ? 'Ás' : '2';
    return { title: `O ${rank} fecha a sequência`, message: game.turn === PLAYER ? 'Agora a mesa está livre para você abrir com outro valor.' : `${seatName(game.stage, game.turn)} abre uma nova sequência. Quem passa volta a poder jogar.` };
  }

  if (game.passed.includes(PLAYER)) return { title: 'Você passou a vez', message: 'Você volta a jogar quando alguém abrir uma nova sequência.' };
  if (game.finished.includes(PLAYER)) return { title: 'Você bateu', message: 'A ordem de chegada define os cargos. Toque em Ver resultado para avançar.' };
  if (game.turn !== PLAYER) return { title: 'Acompanhe a mesa', message: 'Observe o valor e a quantidade de cartas da última jogada enquanto espera a sua vez.' };

  if (!game.pile) return { title: 'Abra uma sequência', message: 'Escolha de uma a quatro cartas do mesmo valor e toque em Jogar. O grupo que você abrir define quantas cartas cada pessoa deve jogar.' };
  const count = game.pile.cards.length;
  const quantity = count === 1 ? 'uma carta' : `${count} cartas iguais`;
  if (!canCover(game.hands[PLAYER], game.pile, game.rules)) {
    const example = count === 2 ? ' Por exemplo, dois 8 cobrem dois 7.' : '';
    return { title: 'Pode passar', message: `Você não tem ${quantity} de valor maior.${example} Toque em Passar e aguarde a próxima sequência.` };
  }
  return { title: 'Cubra ou passe', message: `Escolha ${quantity} de valor maior que ${cardFace(game.pile.cards[0]).rank}. Você também pode passar mesmo tendo uma jogada.` };
}
