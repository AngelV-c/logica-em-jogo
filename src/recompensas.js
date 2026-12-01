// Recompensas do jogo: medalhas e cores do robo liberadas pelas estrelas.
// Tudo fica so no navegador (src/progresso.js).
import { MUNDOS, NIVEIS, niveisDoMundo } from './niveis.js';
import { estrelasDe, ganharMedalha, preferencia, temMedalha, totalDeEstrelas } from './progresso.js';

const NOMES_DE_MUNDO = {
  1: 'Mestre da sequência',
  2: 'Mestre da repetição',
  3: 'Mestre das condições',
  4: 'Mestre do "repita até"',
  5: 'Mestre das funções',
  6: 'Campeão do desafio final',
};

export const MEDALHAS = [
  { id: 'primeira', icone: '👣', nome: 'Primeiros passos', descricao: 'Vencer a primeira fase.' },
  { id: 'de-primeira', icone: '🎯', nome: 'De primeira!', descricao: 'Vencer uma fase sem errar antes.' },
  { id: 'curioso', icone: '💡', nome: 'Curioso', descricao: 'Pedir uma dica e vencer a fase.' },
  { id: 'capricho', icone: '⭐', nome: 'Capricho', descricao: 'Ganhar 3 estrelas numa fase.' },
  { id: 'persistente', icone: '💪', nome: 'Não desisto!', descricao: 'Vencer uma fase depois de errar 3 vezes nela.' },
  { id: 'detetive', icone: '🔍', nome: 'Detetive', descricao: 'Usar o botão "Um passo" para ver o robô bem devagar.' },
  ...MUNDOS.map((mundo) => ({
    id: `mundo-${mundo.numero}`,
    icone: '🏅',
    nome: NOMES_DE_MUNDO[mundo.numero],
    descricao: `Vencer as 4 fases do Mundo ${mundo.numero}.`,
  })),
  { id: 'colecionador', icone: '🌟', nome: 'Colecionador', descricao: 'Ganhar 3 estrelas em todas as fases de um mundo.' },
  { id: 'campeao', icone: '🏆', nome: 'Campeão de lógica', descricao: `Ganhar todas as ${NIVEIS.length * 3} estrelas.` },
];

export function medalha(id) {
  return MEDALHAS.find((m) => m.id === id) ?? null;
}

// Confere as medalhas depois de uma vitoria. Devolve as medalhas NOVAS.
// `estrelas` ja deve estar registrado em progresso.js antes de chamar.
export function medalhasDaVitoria({ nivel, estrelas, usouDica, errosAntes }) {
  const novas = [];
  const tentar = (id, condicao) => {
    if (condicao && ganharMedalha(id)) novas.push(medalha(id));
  };
  tentar('primeira', true);
  tentar('de-primeira', errosAntes === 0);
  tentar('curioso', usouDica);
  tentar('capricho', estrelas === 3);
  tentar('persistente', errosAntes >= 3);
  const fasesDoMundo = niveisDoMundo(nivel.mundo);
  tentar(`mundo-${nivel.mundo}`, fasesDoMundo.every((n) => estrelasDe(n.id) > 0));
  tentar('colecionador', fasesDoMundo.every((n) => estrelasDe(n.id) === 3));
  tentar('campeao', totalDeEstrelas(NIVEIS.map((n) => n.id)) === NIVEIS.length * 3);
  return novas;
}

export function ganharMedalhaAvulsa(id) {
  return ganharMedalha(id) ? medalha(id) : null;
}

export function medalhasGanhas() {
  return MEDALHAS.filter((m) => temMedalha(m.id));
}

// ---------------------------------------------------------------- cores do robo
// Cores escuras: contraste de pelo menos 3:1 com o chao da grade (#F6EFD9).

export const CORES_DO_ROBO = [
  { id: 'azul', nome: 'Azul', cor: '#1565C0', borda: '#0B3570', estrelas: 0 },
  { id: 'verde', nome: 'Verde', cor: '#2E7D32', borda: '#1B4D1F', estrelas: 6 },
  { id: 'roxo', nome: 'Roxo', cor: '#6A1B9A', borda: '#3E0F5A', estrelas: 12 },
  { id: 'laranja', nome: 'Laranja', cor: '#B33F00', borda: '#6E2700', estrelas: 20 },
  { id: 'vermelho', nome: 'Vermelho', cor: '#B71C1C', borda: '#6F1010', estrelas: 30 },
  { id: 'rosa', nome: 'Rosa', cor: '#AD1457', borda: '#680C34', estrelas: 40 },
  { id: 'grafite', nome: 'Grafite', cor: '#37474F', borda: '#1C2529', estrelas: 55 },
  { id: 'dourado', nome: 'Dourado', cor: '#8A6D00', borda: '#4F3E00', estrelas: 72 },
];

export function estrelasTotais() {
  return totalDeEstrelas(NIVEIS.map((n) => n.id));
}

export function corLiberada(cor, total = estrelasTotais()) {
  return total >= cor.estrelas;
}

// Cor escolhida, se ainda estiver liberada; senao, azul.
export function corDoRobo() {
  const escolhida = CORES_DO_ROBO.find((c) => c.id === preferencia('corRobo', 'azul'));
  return escolhida && corLiberada(escolhida) ? escolhida : CORES_DO_ROBO[0];
}

// Cores que a crianca acabou de liberar ao passar de `antes` para `depois` estrelas.
export function coresNovas(antes, depois) {
  return CORES_DO_ROBO.filter((c) => c.estrelas > antes && c.estrelas <= depois);
}

// Proxima fase a jogar: a primeira ainda sem estrelas (ou null se todas foram feitas).
export function proximaFaseParaJogar() {
  const ordem = [...NIVEIS].sort((a, b) => a.mundo - b.mundo || a.fase - b.fase);
  return ordem.find((n) => estrelasDe(n.id) === 0) ?? null;
}
