import { PLAYER, TABLES } from './tables.js';

const lines = {
  lia: {
    welcome: ['Puxa a cadeira. O Beto já tá querendo cortar.'],
    pass: ['Vou deixar essa passar.', 'Essa eu deixo com vocês.'],
    play: ['Vou gastar só o que precisa.', 'Essa eu jogo.'],
    open: ['Vamos por aqui.', 'Eu começo com essa.'],
    highest: ['Agora abre de novo.'],
    out: ['Pronto. Fiquei sem carta.'],
    gift: ['Toma. São as mais altas.'],
    return: ['Separei essas pra você.'],
  },
  beto: {
    pass: ['Passo. Mas me dá outra vez aí.', 'Essa eu passo. A próxima é minha.'],
    play: ['Vai, que essa eu já sei.', 'Essa eu tenho!'],
    group: ['Essas já vão juntas.', 'Vai tudo de uma vez!'],
    open: ['Bora. Eu abro.'],
    highest: ['Essa fechou, hein!'],
    out: ['Bati! Quer conferir?'],
    gift: ['Lá vão as minhas melhores…'],
    return: ['Toma. Já separei.'],
  },
};

export function kitchenReaction(game, seat, presenting) {
  if (!game || presenting) return 'idle';
  if (game.finished.includes(seat) && !game.hands[seat].length) return 'won';
  if (game.phase !== 'playing') return 'idle';
  const last = game.last?.seat === seat ? game.last.type : '';
  if (last === 'play') return 'played';
  if (last === 'pass' || game.passed.includes(seat)) return 'passed';
  return game.turn === seat ? 'thinking' : 'idle';
}

export function kitchenPause(game) {
  if (game.last?.wentOut) return 2150;
  if (game.last?.type === 'pass') return 1580;
  return game.finished.includes(PLAYER) ? 1050 : 1360;
}

export function kitchenDialogue(game, transfer) {
  if (!game) return { person: 'lia', text: lines.lia.welcome[0] };
  const shot = transfer ?? game.last;
  const person = TABLES[game.stage].players[shot?.seat - 1];
  if (!lines[person]) return null;
  const moment = transfer?.type ?? (
    shot.wentOut ? 'out' : shot.highest ? 'highest' : shot.type === 'pass' ? 'pass'
    : person === 'beto' && shot.count > 1 ? 'group'
    : game.discard.length === shot.count ? 'open' : 'play'
  );
  const options = lines[person][moment];
  return { person, text: options[(game.discard.length + game.passed.length + game.history.length) % options.length] };
}
