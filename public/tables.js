export const PLAYER = 0;
export const HANDS_PER_TABLE = 3;
export const DIFFICULTIES = ['Fácil', 'Médio', 'Difícil'];

export const CHARACTERS = {
  lia: { name: 'Lia', detail: 'A carteira', portrait: 0, color: '#9c793a', reserve: 1.1, bold: 0.1 },
  beto: { name: 'Beto', detail: 'O apressado', portrait: 1, color: '#a85f49', reserve: 0.2, bold: 0.9 },
  nair: { name: 'Dona Nair', detail: 'De olho na mesa', portrait: 2, color: '#765047', reserve: 0.7, bold: 0.4 },
  cida: { name: 'Cida', detail: 'Da bicicletaria', portrait: 3, color: '#386665', reserve: 0.4, bold: 0.7 },
  rui: { name: 'Rui', detail: 'O chaveiro', portrait: 4, color: '#82734a', reserve: 0.9, bold: 0.3 },
  jana: { name: 'Jana', detail: 'Da costura', portrait: 5, color: '#736682', reserve: 1, bold: 0.3 },
  dito: { name: 'Seu Dito', detail: 'Da venda', portrait: 6, color: '#8b6354', reserve: 0.6, bold: 0.6 },
  nina: { name: 'Nina', detail: 'Da rádio', portrait: 7, color: '#a37b43', reserve: 0.3, bold: 0.8 },
};

export const TABLES = [
  { name: 'Cozinha da Lia', scene: 'kitchen', players: ['lia', 'beto'], roles: ['Presidente', 'Neutro', 'Miserável'] },
  { name: 'Mesa da Padaria', players: ['lia', 'beto', 'nair'], roles: ['Presidente', 'Vice-Presidente', 'Pobre', 'Miserável'] },
  { name: 'Mesa do Salão', players: ['lia', 'nair', 'cida', 'rui'], roles: ['Presidente', 'Vice-Presidente', 'Neutro', 'Pobre', 'Miserável'] },
  { name: 'Mesa da Praça', players: ['beto', 'nair', 'cida', 'jana', 'dito'], roles: ['Presidente', 'Vice-Presidente', 'Neutro', 'Neutro', 'Pobre', 'Miserável'] },
  { name: 'Mesa do Bairro', players: ['lia', 'nair', 'rui', 'jana', 'dito', 'nina'], roles: ['Presidente', 'Vice-Presidente', 'Governador', 'Neutro', 'Apertado', 'Pobre', 'Miserável'] },
];

export function seatName(stage, seat) {
  return seat === PLAYER ? 'Você' : CHARACTERS[TABLES[stage].players[seat - 1]].name;
}
