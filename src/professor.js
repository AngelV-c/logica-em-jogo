// Modo professor: objetivos de cada mundo e, para cada fase, dicas e solucao de referencia
// (em texto e em blocos). As solucoes vem de src/niveis.js, as mesmas usadas no teste.
import { RENDERIZADOR, paraBlockly, registrarBlocos, registrarRenderizador, temaDoJogo } from './blocos.js';
import { MUNDOS, niveisDoMundo } from './niveis.js';

const Blockly = globalThis.Blockly;

// Objetivo de aprendizagem e ideias de pensamento computacional de cada mundo.
const OBJETIVOS = {
  1: {
    objetivo:
      'Entender que um programa é uma sequência de instruções feitas em ordem. Prever o que acontece em cada passo e diferenciar esquerda e direita do ponto de vista do robô.',
    ideias: 'Algoritmo, sequência, lateralidade.',
  },
  2: {
    objetivo:
      'Reconhecer partes que se repetem no caminho e usar "repita N vezes" para escrever programas mais curtos.',
    ideias: 'Reconhecimento de padrões, repetição (laço com contagem).',
  },
  3: {
    objetivo:
      'Usar condições ("se houver caminho") para o robô decidir o que fazer a partir do que está à sua volta. Combinar condição e repetição.',
    ideias: 'Condicional (se, senão), decisão, condições dentro de condições.',
  },
  4: {
    objetivo:
      'Usar uma repetição que para quando algo acontece ("repita até chegar à estrela"), sem precisar contar. Criar uma regra geral que serve para caminhos diferentes.',
    ideias: 'Laço com condição de parada, generalização.',
  },
  5: {
    objetivo:
      'Dar um nome a um grupo de instruções (função) e usar esse nome em pontos diferentes do programa.',
    ideias: 'Abstração, decomposição, reaproveitamento.',
  },
  6: {
    objetivo:
      'Juntar sequência, repetição, condições e funções com um limite de blocos. Resolver um labirinto com a regra da mão direita.',
    ideias: 'Combinação de conceitos, otimização, estratégia de busca.',
  },
};

const NOMES_DOS_PASSOS = {
  andar: 'andar para frente',
  esquerda: 'virar à esquerda',
  direita: 'virar à direita',
};
const LADOS = { frente: 'à frente', esquerda: 'à esquerda', direita: 'à direita' };

// Solucao curta -> linhas de texto com recuo, do jeito que os blocos aparecem.
function linhas(lista, recuo = 0) {
  const espaco = '    '.repeat(recuo);
  const saida = [];
  for (const item of lista) {
    if (typeof item === 'string') {
      saida.push(espaco + NOMES_DOS_PASSOS[item]);
    } else if ('repita' in item) {
      saida.push(`${espaco}repita ${item.repita} vezes`, ...linhas(item.faca, recuo + 1));
    } else if ('se' in item) {
      saida.push(`${espaco}se houver caminho ${LADOS[item.se]}`, ...linhas(item.faca, recuo + 1));
      if (Array.isArray(item.senao)) saida.push(`${espaco}senão`, ...linhas(item.senao, recuo + 1));
    } else if ('ate' in item) {
      saida.push(`${espaco}repita até chegar à estrela`, ...linhas(item.ate, recuo + 1));
    } else if ('usar' in item) {
      saida.push(`${espaco}${item.usar}`);
    }
  }
  return saida;
}

export function solucaoEmTexto(solucao) {
  const { programa, funcoes = {} } = Array.isArray(solucao) ? { programa: solucao } : solucao;
  // Mesma ordem dos blocos: primeiro "ao começar", depois as funcoes.
  const partes = [['ao começar', ...linhas(programa, 1)].join('\n')];
  for (const [nome, corpo] of Object.entries(funcoes)) partes.push([`função ${nome}`, ...linhas(corpo, 1)].join('\n'));
  return partes.join('\n\n');
}

function criar(tag, atributos = {}, ...filhos) {
  const elemento = document.createElement(tag);
  for (const [chave, valor] of Object.entries(atributos)) {
    if (chave === 'texto') elemento.textContent = valor;
    else elemento.setAttribute(chave, valor);
  }
  elemento.append(...filhos);
  return elemento;
}

// Mostra a solucao em blocos (so leitura). So monta quando o professor abre a fase.
function mostrarBlocos(container, nivel) {
  if (container.dataset.pronto) return;
  container.dataset.pronto = '1';
  const workspace = Blockly.inject(container, {
    readOnly: true,
    renderer: RENDERIZADOR,
    theme: temaDoJogo(),
    media: 'vendor/blockly/media/',
    move: { scrollbars: false, drag: false, wheel: false },
    zoom: { startScale: 0.8 },
  });
  Blockly.serialization.workspaces.load(paraBlockly(nivel.solucao), workspace);
  workspace.cleanUp();
  // Ajusta a altura da caixa ao tamanho dos blocos.
  const caixa = workspace.getBlocksBoundingBox();
  container.style.height = `${Math.ceil((caixa.bottom - caixa.top) * workspace.scale) + 48}px`;
  Blockly.svgResize(workspace);
}

function cartaoDaFase(nivel) {
  const meta = nivel.limite
    ? `Limite: ${nivel.maxBlocos} blocos (não dá para usar mais).`
    : `Meta para 3 estrelas: até ${nivel.maxBlocos} blocos.`;
  // O desenho em blocos e so para ver: fica fora do Tab e do leitor de tela (inert).
  // A versao em texto, logo acima, tem o mesmo conteudo.
  const blocos = criar('div', { class: 'solucao-blocos' });
  blocos.inert = true;
  const detalhes = criar(
    'details',
    { class: 'fase-professor' },
    criar('summary', {}, criar('h3', { texto: `Fase ${nivel.fase}: ${nivel.titulo}` })),
    criar('p', { texto: `Instrução: ${nivel.instrucao}` }),
    criar('p', { texto: meta }),
    criar('h4', { texto: 'Dicas (no jogo, aparecem uma por vez)' }),
    criar('ol', {}, ...nivel.dicas.map((dica) => criar('li', { texto: dica }))),
    criar('h4', { texto: 'Uma solução' }),
    criar('pre', { class: 'solucao-texto', texto: solucaoEmTexto(nivel.solucao) }),
    blocos,
    criar('p', {}, criar('a', {
      class: 'botao botao-secundario',
      href: `jogar.html?mundo=${nivel.mundo}&fase=${nivel.fase}&solucao=1`,
      texto: 'Abrir no jogo com a solução montada',
    }), ' ', criar('a', {
      class: 'botao botao-secundario',
      href: `jogar.html?mundo=${nivel.mundo}&fase=${nivel.fase}`,
      texto: 'Abrir a fase vazia',
    })),
  );
  detalhes.addEventListener('toggle', () => {
    if (detalhes.open) mostrarBlocos(blocos, nivel);
  });
  return detalhes;
}

function secaoDoMundo(mundo) {
  const { objetivo, ideias } = OBJETIVOS[mundo.numero];
  return criar(
    'section',
    { class: 'mundo-professor', 'aria-labelledby': `mundo-${mundo.numero}` },
    criar('h2', { id: `mundo-${mundo.numero}`, texto: `Mundo ${mundo.numero}: ${mundo.nome}` }),
    criar('p', {}, criar('strong', { texto: 'Objetivo: ' }), objetivo),
    criar('p', {}, criar('strong', { texto: 'Ideias trabalhadas: ' }), ideias),
    ...niveisDoMundo(mundo.numero).map(cartaoDaFase),
  );
}

registrarBlocos();
registrarRenderizador();
document.getElementById('mundos').replaceChildren(...MUNDOS.map(secaoDoMundo));
// Um botao so para abrir ou fechar todas as fases.
const botaoTudo = document.getElementById('abrir-tudo');
botaoTudo.addEventListener('click', () => {
  const abrir = botaoTudo.getAttribute('aria-expanded') !== 'true';
  document.querySelectorAll('.fase-professor').forEach((d) => {
    d.open = abrir;
  });
  botaoTudo.setAttribute('aria-expanded', String(abrir));
  botaoTudo.textContent = abrir ? 'Fechar todas as fases' : 'Abrir todas as fases';
});
