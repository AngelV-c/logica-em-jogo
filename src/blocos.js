// Definicao dos blocos do jogo e da caixa de ferramentas de cada mundo.
// Usa o Blockly global carregado por vendor/blockly/blockly_compressed.js.

const Blockly = globalThis.Blockly;

// Cores escuras o bastante para o texto branco ter contraste AA (4,5:1 ou mais).
const COR_ANDAR = '#1565C0';
const COR_VIRAR = '#6A1B9A';

const DEFINICOES = [
  {
    type: 'andar',
    message0: 'andar para frente ↑',
    previousStatement: null,
    nextStatement: null,
    colour: COR_ANDAR,
    tooltip: 'O robô anda uma casa para frente.',
  },
  {
    type: 'virar_esquerda',
    message0: 'virar à esquerda ↺',
    previousStatement: null,
    nextStatement: null,
    colour: COR_VIRAR,
    tooltip: 'O robô gira para a esquerda, sem sair da casa.',
  },
  {
    type: 'virar_direita',
    message0: 'virar à direita ↻',
    previousStatement: null,
    nextStatement: null,
    colour: COR_VIRAR,
    tooltip: 'O robô gira para a direita, sem sair da casa.',
  },
];

// Blocos que entram na caixa de ferramentas de cada mundo.
// Os mundos 2 a 6 ganham seus blocos nas proximas fases do plano.
export const BLOCOS_DO_MUNDO = {
  1: ['andar', 'virar_esquerda', 'virar_direita'],
};

let registrados = false;

export function registrarBlocos() {
  if (registrados) return;
  Blockly.common.defineBlocksWithJsonArray(DEFINICOES);
  registrados = true;
}

// Monta uma caixa de ferramentas sempre aberta (flyout) com os tipos pedidos.
export function caixaDeFerramentas(tipos) {
  return {
    kind: 'flyoutToolbox',
    contents: tipos.map((type) => ({ kind: 'block', type })),
  };
}
