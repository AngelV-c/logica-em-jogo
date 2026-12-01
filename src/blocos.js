// Definicao dos blocos do jogo, da caixa de ferramentas e da conversao das
// solucoes de referencia para o formato JSON do Blockly.
// Usa o Blockly global: no navegador vem de vendor/blockly/; nos testes, do node_modules.

const Blockly = globalThis.Blockly;

// Cores escuras o bastante para o texto branco ter contraste AA (4,5:1 ou mais).
export const CORES = {
  inicio: '#A63D00',
  andar: '#1565C0',
  virar: '#6A1B9A',
  repeticao: '#2E7D32',
  condicao: '#00695C',
  funcao: '#AD1457',
};

const VEZES_DO_REPITA = Array.from({ length: 19 }, (_, i) => [String(i + 2), String(i + 2)]);

const LADOS = [
  ['à frente', 'frente'],
  ['à esquerda', 'esquerda'],
  ['à direita', 'direita'],
];

const DEFINICOES = [
  {
    type: 'inicio',
    message0: '▶ ao começar',
    nextStatement: null,
    colour: CORES.inicio,
    tooltip: 'Encaixe os blocos aqui embaixo. O robô faz tudo o que estiver preso neste bloco.',
  },
  {
    type: 'andar',
    message0: 'andar para frente',
    previousStatement: null,
    nextStatement: null,
    colour: CORES.andar,
    tooltip: 'O robô anda uma casa para frente.',
  },
  {
    type: 'virar_esquerda',
    message0: 'virar à esquerda ↺',
    previousStatement: null,
    nextStatement: null,
    colour: CORES.virar,
    tooltip: 'O robô gira para a esquerda, sem sair da casa.',
  },
  {
    type: 'virar_direita',
    message0: 'virar à direita ↻',
    previousStatement: null,
    nextStatement: null,
    colour: CORES.virar,
    tooltip: 'O robô gira para a direita, sem sair da casa.',
  },
  {
    type: 'repita',
    message0: 'repita %1 vezes',
    // Lista de numeros (e nao campo de digitar): mais facil de tocar e nao deixa errar.
    args0: [{ type: 'field_dropdown', name: 'VEZES', options: VEZES_DO_REPITA }],
    message1: '%1',
    args1: [{ type: 'input_statement', name: 'FACA' }],
    previousStatement: null,
    nextStatement: null,
    colour: CORES.repeticao,
    tooltip: 'Faz os blocos de dentro várias vezes. Toque no número para mudar.',
  },
  {
    type: 'se',
    message0: 'se houver caminho %1',
    args0: [{ type: 'field_dropdown', name: 'LADO', options: LADOS }],
    message1: '%1',
    args1: [{ type: 'input_statement', name: 'FACA' }],
    previousStatement: null,
    nextStatement: null,
    colour: CORES.condicao,
    tooltip: 'O robô olha para o lado escolhido. Se o caminho estiver livre, faz os blocos de dentro.',
  },
  {
    type: 'se_senao',
    message0: 'se houver caminho %1',
    args0: [{ type: 'field_dropdown', name: 'LADO', options: LADOS }],
    message1: '%1',
    args1: [{ type: 'input_statement', name: 'FACA' }],
    message2: 'senão',
    message3: '%1',
    args3: [{ type: 'input_statement', name: 'SENAO' }],
    previousStatement: null,
    nextStatement: null,
    colour: CORES.condicao,
    tooltip: 'Se o caminho estiver livre, faz a primeira parte. Se não estiver, faz a parte do "senão".',
  },
  {
    type: 'repita_ate',
    message0: 'repita até chegar à estrela ★',
    message1: '%1',
    args1: [{ type: 'input_statement', name: 'FACA' }],
    previousStatement: null,
    nextStatement: null,
    colour: CORES.repeticao,
    tooltip: 'Faz os blocos de dentro de novo e de novo, até o robô chegar à estrela.',
  },
];

const NOME_NOVA_FUNCAO = 'minha função';

// Tipo do bloco -> nome usado na lista `blocos` dos niveis.
const NOME_NA_LISTA = {
  procedures_defnoreturn: 'funcao',
  procedures_callnoreturn: 'funcao',
};

export function nomeNaLista(tipo) {
  return NOME_NA_LISTA[tipo] ?? tipo;
}

let registrados = false;

export function registrarBlocos() {
  if (registrados) return;
  registrados = true;

  Blockly.common.defineBlocksWithJsonArray(DEFINICOES);

  // Textos das funcoes (blocos de procedimento do Blockly) para criancas.
  Object.assign(Blockly.Msg, {
    PROCEDURES_DEFNORETURN_TITLE: 'função',
    PROCEDURES_DEFNORETURN_PROCEDURE: NOME_NOVA_FUNCAO,
    PROCEDURES_DEFNORETURN_TOOLTIP: 'Dê um nome a um grupo de blocos. Depois use o nome para repetir esse grupo.',
    PROCEDURES_CALLNORETURN_TOOLTIP: 'Faz todos os blocos da função "%1".',
    PROCEDURES_CREATE_DO: 'Criar bloco "%1"',
    PROCEDURES_HIGHLIGHT_DEF: 'Mostrar a função',
  });

  // Tira a engrenagem de "entradas" da funcao: o jogo nao usa entradas.
  const definicao = Blockly.Blocks.procedures_defnoreturn;
  const initOriginal = definicao.init;
  definicao.init = function initSemEntradas() {
    initOriginal.call(this);
    if (this.hasIcon(Blockly.icons.MutatorIcon.TYPE)) {
      this.removeIcon(Blockly.icons.MutatorIcon.TYPE);
    }
    this.setColour(CORES.funcao);
  };
  // O bloco de usar a funcao mostra "usar degrau" (e nao so "degrau").
  const chamada = Blockly.Blocks.procedures_callnoreturn;
  const initChamada = chamada.init;
  chamada.init = function initChamadaColorida() {
    initChamada.call(this);
    this.getInput('TOPROW')?.insertFieldAt(0, 'usar');
    this.setColour(CORES.funcao);
  };
}

// Menu do botao direito (ou toque longo): so o que ajuda a crianca, com palavras simples.
const ITENS_DO_MENU = ['undoWorkspace', 'redoWorkspace', 'cleanWorkspace', 'blockDuplicate', 'blockDelete'];
let menuSimplificado = false;

export function simplificarMenu() {
  if (menuSimplificado) return;
  menuSimplificado = true;
  const registro = Blockly.ContextMenuRegistry.registry;
  const todos = ['collapseWorkspace', 'expandWorkspace', 'workspaceDelete', 'blockComment', 'blockInline',
    'blockCollapseExpand', 'blockDisable', 'blockHelp'];
  for (const id of todos) {
    if (ITENS_DO_MENU.includes(id)) continue;
    try {
      registro.unregister(id);
    } catch {
      // item ja nao existe nesta versao do Blockly
    }
  }
  Object.assign(Blockly.Msg, {
    UNDO: 'Desfazer',
    REDO: 'Refazer',
    CLEAN_UP: 'Organizar os blocos',
    DUPLICATE_BLOCK: 'Copiar',
    DELETE_BLOCK: 'Apagar bloco',
    DELETE_X_BLOCKS: 'Apagar %1 blocos',
  });
}

// Desenho dos blocos: o "zelos" do Blockly com campos (lista de numeros, nome da funcao)
// de pelo menos 44 px de altura, para dedos de criancas.
export const RENDERIZADOR = 'logicaEmJogo';
let renderizadorRegistrado = false;

export function registrarRenderizador() {
  if (renderizadorRegistrado || !Blockly.zelos) return;
  renderizadorRegistrado = true;
  class Constantes extends Blockly.zelos.ConstantProvider {
    // O Blockly recalcula a altura dos campos a partir da fonte do tema; ajusta depois disso.
    setFontConstants_(theme) {
      super.setFontConstants_(theme);
      this.FIELD_BORDER_RECT_HEIGHT = Math.max(this.FIELD_BORDER_RECT_HEIGHT, 44);
      this.FIELD_DROPDOWN_BORDER_RECT_HEIGHT = Math.max(this.FIELD_DROPDOWN_BORDER_RECT_HEIGHT, 44);
    }
  }
  class Renderizador extends Blockly.zelos.Renderer {
    makeConstants_() {
      return new Constantes();
    }
  }
  Blockly.blockRendering.register(RENDERIZADOR, Renderizador);
}

let tema = null;

// Tema dos blocos: texto grande e chapeu no bloco "ao comecar".
export function temaDoJogo() {
  tema ??= Blockly.Theme.defineTheme('logicaEmJogo', {
    name: 'logicaEmJogo',
    base: Blockly.Themes.Classic,
    startHats: true,
    // Tamanho em pontos: 14pt fica perto de 19 px, acima do minimo de 18 px.
    fontStyle: { family: 'system-ui, "Segoe UI", Roboto, sans-serif', weight: 'bold', size: 14 },
  });
  return tema;
}

// Caixa de ferramentas sempre aberta (flyout) com os blocos permitidos no nivel.
// `funcoes` sao os nomes das funcoes ja criadas, para oferecer o bloco de usar cada uma.
// `novos` (blocos que o mundo apresenta) vem primeiro, para a crianca achar logo.
export function caixaDeFerramentas(permitidos, funcoes = [], novos = []) {
  const contents = [];
  const ordem = [...novos.filter((n) => permitidos.includes(n)), ...permitidos.filter((n) => !novos.includes(n))];
  for (const nome of ordem) {
    if (nome === 'funcao') {
      // Sem o nome aqui, o Blockly 13 mostra a funcao com o campo de nome vazio.
      contents.push({ kind: 'block', type: 'procedures_defnoreturn', fields: { NAME: NOME_NOVA_FUNCAO } });
      for (const funcao of funcoes) {
        contents.push({ kind: 'block', type: 'procedures_callnoreturn', extraState: { name: funcao } });
      }
    } else {
      contents.push({ kind: 'block', type: nome });
    }
  }
  return { kind: 'flyoutToolbox', contents };
}

// ---------------------------------------------------------------------------
// Conversao da forma curta usada em src/niveis.js para o JSON do Blockly.

const SIMPLES = { andar: 'andar', esquerda: 'virar_esquerda', direita: 'virar_direita' };

function paraBloco(item) {
  if (typeof item === 'string') {
    const type = SIMPLES[item];
    if (!type) throw new Error(`Passo desconhecido na solução: "${item}"`);
    return { type };
  }
  if ('repita' in item) {
    return { type: 'repita', fields: { VEZES: String(item.repita) }, inputs: entrada('FACA', item.faca) };
  }
  if ('se' in item) {
    const comSenao = Array.isArray(item.senao);
    return {
      type: comSenao ? 'se_senao' : 'se',
      fields: { LADO: item.se },
      inputs: { ...entrada('FACA', item.faca), ...(comSenao ? entrada('SENAO', item.senao) : {}) },
    };
  }
  if ('ate' in item) {
    return { type: 'repita_ate', inputs: entrada('FACA', item.ate) };
  }
  if ('usar' in item) {
    return { type: 'procedures_callnoreturn', extraState: { name: item.usar } };
  }
  throw new Error(`Passo desconhecido na solução: ${JSON.stringify(item)}`);
}

function entrada(nome, lista) {
  const block = paraCadeia(lista ?? []);
  return block ? { [nome]: { block } } : {};
}

// Encadeia a lista de passos com "next", do ultimo para o primeiro.
function paraCadeia(lista) {
  let proximo = null;
  for (let i = lista.length - 1; i >= 0; i -= 1) {
    const bloco = paraBloco(lista[i]);
    if (proximo) bloco.next = { block: proximo };
    proximo = bloco;
  }
  return proximo;
}

export function blocoInicio(proximo = null) {
  const inicio = { type: 'inicio', x: 24, y: 24, deletable: false };
  if (proximo) inicio.next = { block: proximo };
  return inicio;
}

// Solucao curta -> estado de workspace do Blockly (Blockly.serialization.workspaces.load).
export function paraBlockly(solucao) {
  const { programa, funcoes = {} } = Array.isArray(solucao) ? { programa: solucao } : solucao;
  const blocks = [blocoInicio(paraCadeia(programa))];
  Object.entries(funcoes).forEach(([nome, corpo], i) => {
    blocks.push({
      type: 'procedures_defnoreturn',
      x: 24,
      y: 360 + i * 280,
      fields: { NAME: nome },
      inputs: entrada('STACK', corpo),
    });
  });
  return { blocks: { languageVersion: 0, blocks } };
}

// Workspace vazio, so com o bloco "ao comecar".
export function workspaceInicial() {
  return { blocks: { languageVersion: 0, blocks: [blocoInicio()] } };
}
