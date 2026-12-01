// Dados dos 24 niveis.
//
// Cada nivel tem um mapa em texto, uma linha por fileira da grade:
//   #  parede        .  caminho
//   R  robo (inicio)  *  estrela (objetivo)
// A direcao inicial do robo fica em `direcao` (norte, leste, sul, oeste).
//
// `solucao` e a solucao de referencia numa forma curta, convertida para o JSON
// do Blockly por paraBlockly() em src/blocos.js:
//   'andar', 'esquerda', 'direita'
//   { repita: 3, faca: [...] }
//   { se: 'frente' | 'esquerda' | 'direita', faca: [...], senao: [...] }
//   { ate: [...] }                       repita ate chegar
//   { usar: 'nome' }                     usar funcao
// Com funcoes: { funcoes: { nome: [...] }, programa: [...] }.
//
// `maxBlocos` e o maximo de blocos para ganhar 3 estrelas (o bloco "ao comecar"
// nao conta). Com `limite: true`, a crianca nao consegue usar mais blocos que isso.

export const DIRECOES = ['norte', 'leste', 'sul', 'oeste'];

const MOVIMENTO = ['andar', 'virar_esquerda', 'virar_direita'];
const REPETICAO = [...MOVIMENTO, 'repita'];
const CONDICAO = [...REPETICAO, 'se', 'se_senao'];
const ATE = [...MOVIMENTO, 'se', 'se_senao', 'repita_ate'];
const FUNCAO = [...MOVIMENTO, 'funcao'];
const FUNCAO_REPETICAO = [...REPETICAO, 'funcao'];
const TODOS = [...REPETICAO, 'se', 'se_senao', 'repita_ate', 'funcao'];

// Trechos de solucao usados em mais de um nivel.
const DEGRAU = ['andar', 'esquerda', 'andar', 'direita'];
const PEDRA = ['esquerda', 'andar', 'direita', 'andar', 'andar', 'direita', 'andar', 'esquerda'];
// Anda se puder; se nao puder, vira para o lado que tiver caminho.
const SEGUIR_CAMINHO = {
  se: 'frente',
  faca: ['andar'],
  senao: [{ se: 'esquerda', faca: ['esquerda'], senao: ['direita'] }],
};

// `novos`: blocos que o mundo apresenta (aparecem primeiro na caixa de blocos).
// `apresentacao`: cartao "Bloco novo!" mostrado na primeira vez que a crianca entra no mundo.
export const MUNDOS = [
  { numero: 1, nome: 'Sequência', descricao: 'Dê os passos na ordem certa.', novos: [] },
  {
    numero: 2,
    nome: 'Repetição',
    descricao: 'Repita passos sem montar tudo de novo.',
    novos: ['repita'],
    apresentacao: {
      titulo: 'Bloco novo: repita',
      texto: 'Coloque blocos dentro da "boca" do repita. Ele faz tudo o que está lá dentro várias vezes.',
      exemplo: [{ repita: 3, faca: ['andar'] }],
    },
  },
  {
    numero: 3,
    nome: 'Condições',
    descricao: 'O robô olha o caminho antes de andar.',
    novos: ['se', 'se_senao'],
    apresentacao: {
      titulo: 'Blocos novos: se e senão',
      texto: 'O robô olha antes de agir. Se tiver caminho, ele faz o que está no "se". Se não tiver, faz o que está no "senão".',
      exemplo: [{ se: 'frente', faca: ['andar'], senao: ['direita'] }],
    },
  },
  {
    numero: 4,
    nome: 'Repetir até chegar',
    descricao: 'Repita até o robô chegar à estrela.',
    novos: ['repita_ate'],
    apresentacao: {
      titulo: 'Bloco novo: repita até chegar',
      texto: 'Ele repete os blocos de dentro até o robô chegar à estrela. Não precisa contar!',
      exemplo: [{ ate: ['andar'] }],
    },
  },
  {
    numero: 5,
    nome: 'Funções',
    descricao: 'Dê um nome a um grupo de passos e use quando quiser.',
    novos: ['funcao'],
    apresentacao: {
      titulo: 'Bloco novo: função',
      texto: 'Monte um grupo de blocos dentro da função e dê um nome. Depois, use o bloco "usar" com esse nome quantas vezes quiser.',
      exemplo: {
        funcoes: { pulo: ['esquerda', 'andar', 'direita'] },
        programa: [{ usar: 'pulo' }, 'andar', { usar: 'pulo' }],
      },
    },
  },
  {
    numero: 6,
    nome: 'Desafio final',
    descricao: 'Junte tudo o que você aprendeu.',
    novos: [],
    apresentacao: {
      titulo: 'Desafio final!',
      texto: 'Agora você junta tudo. Atenção: aqui cada fase tem um limite de blocos.',
      exemplo: null,
    },
  },
];

export const NIVEIS = [
  // ---------------------------------------------------------------- Mundo 1
  {
    id: '1-1',
    mundo: 1,
    fase: 1,
    titulo: 'Primeiros passos',
    instrucao: 'Leve o robô até a estrela.',
    mapa: [
      '######',
      '#R..*#',
      '######',
    ],
    direcao: 'leste',
    blocos: MOVIMENTO,
    maxBlocos: 3,
    dicas: [
      'Conte quantas casas o robô precisa andar.',
      'Cada bloco "andar para frente" move o robô uma casa.',
      'Encaixe 3 blocos "andar para frente" embaixo de "ao começar".',
    ],
    solucao: ['andar', 'andar', 'andar'],
  },
  {
    id: '1-2',
    mundo: 1,
    fase: 2,
    titulo: 'Uma curva',
    instrucao: 'O caminho faz uma curva. Vire o robô na hora certa.',
    mapa: [
      '#####',
      '###*#',
      '###.#',
      '#R..#',
      '#####',
    ],
    direcao: 'leste',
    blocos: MOVIMENTO,
    maxBlocos: 5,
    dicas: [
      'Primeiro o robô anda até a curva.',
      'Na curva, o caminho vai para cima. Para que lado o robô precisa virar?',
      'Ande 2 casas, vire à esquerda e ande mais 2 casas.',
    ],
    solucao: ['andar', 'andar', 'esquerda', 'andar', 'andar'],
  },
  {
    id: '1-3',
    mundo: 1,
    fase: 3,
    titulo: 'Para o outro lado',
    instrucao: 'Agora a curva vai para o outro lado.',
    mapa: [
      '######',
      '#R...#',
      '####.#',
      '####*#',
      '######',
    ],
    direcao: 'leste',
    blocos: MOVIMENTO,
    maxBlocos: 6,
    dicas: [
      'Imagine que você é o robô. Para que lado fica a estrela quando você chega na curva?',
      'Virar não muda o robô de casa. Ele só gira.',
      'Ande 3 casas, vire à direita e ande mais 2 casas.',
    ],
    solucao: ['andar', 'andar', 'andar', 'direita', 'andar', 'andar'],
  },
  {
    id: '1-4',
    mundo: 1,
    fase: 4,
    titulo: 'Zigue-zague',
    instrucao: 'Duas curvas! Pense em um passo de cada vez.',
    mapa: [
      '#######',
      '#R.####',
      '##.####',
      '##...*#',
      '#######',
    ],
    direcao: 'leste',
    blocos: MOVIMENTO,
    maxBlocos: 8,
    dicas: [
      'Siga o caminho com o dedo na tela e conte as casas.',
      'A primeira curva é para a direita. A segunda é para a esquerda.',
      'Ande 1 casa, vire à direita, ande 2 casas, vire à esquerda e ande 3 casas.',
    ],
    solucao: ['andar', 'direita', 'andar', 'andar', 'esquerda', 'andar', 'andar', 'andar'],
  },

  // ---------------------------------------------------------------- Mundo 2
  {
    id: '2-1',
    mundo: 2,
    fase: 1,
    titulo: 'Corredor comprido',
    instrucao: 'Use o bloco "repita" para andar muitas casas com poucos blocos.',
    mapa: [
      '#########',
      '#R.....*#',
      '#########',
    ],
    direcao: 'leste',
    blocos: REPETICAO,
    maxBlocos: 2,
    dicas: [
      'O robô precisa fazer a mesma coisa várias vezes.',
      'Coloque "andar para frente" dentro do bloco "repita".',
      'Conte as casas e escreva esse número no bloco "repita".',
    ],
    solucao: [{ repita: 6, faca: ['andar'] }],
  },
  {
    id: '2-2',
    mundo: 2,
    fase: 2,
    titulo: 'Dois corredores',
    instrucao: 'Você pode usar mais de um "repita".',
    mapa: [
      '#######',
      '#####*#',
      '#####.#',
      '#####.#',
      '#R....#',
      '#######',
    ],
    direcao: 'leste',
    blocos: REPETICAO,
    maxBlocos: 5,
    dicas: [
      'O caminho tem duas partes retas.',
      'Use um "repita" para cada parte reta e vire entre elas.',
      'Repita 4 vezes andar, vire à esquerda e repita 3 vezes andar.',
    ],
    solucao: [
      { repita: 4, faca: ['andar'] },
      'esquerda',
      { repita: 3, faca: ['andar'] },
    ],
  },
  {
    id: '2-3',
    mundo: 2,
    fase: 3,
    titulo: 'Volta no muro',
    instrucao: 'Dê a volta no muro. Procure o pedaço que se repete.',
    mapa: [
      '#####',
      '#R..#',
      '###.#',
      '#*..#',
      '#####',
    ],
    direcao: 'leste',
    blocos: REPETICAO,
    maxBlocos: 4,
    dicas: [
      'O caminho tem 3 lados iguais.',
      'Em cada lado, o robô anda 2 casas e depois vira.',
      'Repita 3 vezes: andar, andar, virar à direita.',
    ],
    solucao: [{ repita: 3, faca: ['andar', 'andar', 'direita'] }],
  },
  {
    id: '2-4',
    mundo: 2,
    fase: 4,
    titulo: 'Escada',
    instrucao: 'Suba a escada. Que passos se repetem?',
    mapa: [
      '######',
      '####*#',
      '###..#',
      '##..##',
      '#R.###',
      '######',
    ],
    direcao: 'leste',
    blocos: REPETICAO,
    maxBlocos: 5,
    dicas: [
      'Cada degrau é igual: andar, virar, andar, virar.',
      'Monte um degrau dentro do "repita".',
      'Repita 3 vezes: andar, virar à esquerda, andar, virar à direita.',
    ],
    solucao: [{ repita: 3, faca: ['andar', 'esquerda', 'andar', 'direita'] }],
  },

  // ---------------------------------------------------------------- Mundo 3
  {
    id: '3-1',
    mundo: 3,
    fase: 1,
    titulo: 'Olhe para o lado',
    instrucao: 'O bloco "se" faz o robô olhar antes de agir. Use o "se" dentro do "repita".',
    mapa: [
      '#####',
      '###*#',
      '###.#',
      '###.#',
      '#R..#',
      '#####',
    ],
    direcao: 'leste',
    blocos: CONDICAO,
    maxBlocos: 4,
    dicas: [
      'O robô anda. Quando houver caminho à esquerda, ele vira.',
      'Dentro do "repita", coloque "andar para frente" e depois "se houver caminho à esquerda".',
      'Repita 5 vezes: andar para frente; se houver caminho à esquerda, virar à esquerda.',
    ],
    solucao: [{ repita: 5, faca: ['andar', { se: 'esquerda', faca: ['esquerda'] }] }],
  },
  {
    id: '3-2',
    mundo: 3,
    fase: 2,
    titulo: 'Se não der, vire',
    instrucao: 'Use "se... senão": se der para andar, ande. Se não der, vire.',
    mapa: [
      '######',
      '#R...#',
      '####.#',
      '##*..#',
      '######',
    ],
    direcao: 'leste',
    blocos: CONDICAO,
    maxBlocos: 4,
    dicas: [
      'O robô só vira quando não dá para andar.',
      'Use o bloco "se houver caminho à frente" que tem a parte "senão".',
      'Repita 9 vezes: se houver caminho à frente, andar; senão, virar à direita.',
    ],
    solucao: [{ repita: 9, faca: [{ se: 'frente', faca: ['andar'], senao: ['direita'] }] }],
  },
  {
    id: '3-3',
    mundo: 3,
    fase: 3,
    titulo: 'Para onde virar?',
    instrucao: 'Agora o caminho vira para os dois lados. O robô precisa decidir.',
    mapa: [
      '#######',
      '#R..#*#',
      '###.#.#',
      '###...#',
      '#######',
    ],
    direcao: 'leste',
    blocos: CONDICAO,
    maxBlocos: 6,
    dicas: [
      'Quando não der para andar, olhe à esquerda. Se não tiver caminho lá, vire à direita.',
      'Você pode colocar um "se... senão" dentro da parte "senão" de outro.',
      'Repita 11 vezes: se houver caminho à frente, andar; senão, se houver caminho à esquerda, virar à esquerda; senão, virar à direita.',
    ],
    solucao: [{ repita: 11, faca: [SEGUIR_CAMINHO] }],
  },
  {
    id: '3-4',
    mundo: 3,
    fase: 4,
    titulo: 'Caminho comprido',
    instrucao: 'A mesma ideia funciona em caminhos bem compridos.',
    mapa: [
      '#######',
      '#...#*#',
      '#.#.#.#',
      '#.#...#',
      '#.#####',
      '#R#####',
      '#######',
    ],
    direcao: 'norte',
    blocos: CONDICAO,
    maxBlocos: 6,
    dicas: [
      'Use a mesma ideia da fase anterior.',
      'Só muda o número do "repita". Contar dá trabalho, não é? No próximo mundo tem um jeito melhor.',
      'Repita 16 vezes: se houver caminho à frente, andar; senão, se houver caminho à esquerda, virar à esquerda; senão, virar à direita.',
    ],
    solucao: [{ repita: 16, faca: [SEGUIR_CAMINHO] }],
  },

  // ---------------------------------------------------------------- Mundo 4
  {
    id: '4-1',
    mundo: 4,
    fase: 1,
    titulo: 'Até chegar',
    instrucao: 'Com "repita até chegar à estrela", você não precisa contar!',
    mapa: [
      '##########',
      '#R......*#',
      '##########',
    ],
    direcao: 'leste',
    blocos: ATE,
    maxBlocos: 2,
    dicas: [
      'O robô só precisa andar para frente muitas vezes.',
      'Coloque "andar para frente" dentro do bloco "repita até chegar à estrela".',
      'Repita até chegar à estrela: andar para frente.',
    ],
    solucao: [{ ate: ['andar'] }],
  },
  {
    id: '4-2',
    mundo: 4,
    fase: 2,
    titulo: 'Escada sem contar',
    instrucao: 'Suba a escada sem contar os degraus.',
    mapa: [
      '#######',
      '#####*#',
      '####..#',
      '###..##',
      '##..###',
      '#R.####',
      '#######',
    ],
    direcao: 'leste',
    blocos: ATE,
    maxBlocos: 5,
    dicas: [
      'Cada degrau é: andar, virar, andar, virar.',
      'Coloque um degrau inteiro dentro do "repita até chegar à estrela".',
      'Repita até chegar à estrela: andar, virar à esquerda, andar, virar à direita.',
    ],
    solucao: [{ ate: ['andar', 'esquerda', 'andar', 'direita'] }],
  },
  {
    id: '4-3',
    mundo: 4,
    fase: 3,
    titulo: 'Caracol',
    instrucao: 'Siga o caracol até o meio.',
    mapa: [
      '#########',
      '#.......#',
      '#.#####.#',
      '#.#...#.#',
      '#.#.#.#.#',
      '#.#.#*#.#',
      '#.#.###.#',
      '#R#.....#',
      '#########',
    ],
    direcao: 'norte',
    blocos: ATE,
    maxBlocos: 4,
    dicas: [
      'O robô anda até não dar mais e então vira. Para que lado ele sempre vira?',
      'Use "se houver caminho à frente" com "senão" dentro do "repita até chegar à estrela".',
      'Repita até chegar à estrela: se houver caminho à frente, andar; senão, virar à direita.',
    ],
    solucao: [{ ate: [{ se: 'frente', faca: ['andar'], senao: ['direita'] }] }],
  },
  {
    id: '4-4',
    mundo: 4,
    fase: 4,
    titulo: 'Zigue-zague comprido',
    instrucao: 'O caminho vira para os dois lados. Junte tudo o que você aprendeu.',
    mapa: [
      '##########',
      '######...#',
      '######.#*#',
      '#R...#.###',
      '####.#.###',
      '####...###',
      '##########',
    ],
    direcao: 'leste',
    blocos: ATE,
    maxBlocos: 6,
    dicas: [
      'Lembra da fase "Para onde virar?" do Mundo 3?',
      'Troque o "repita" com número pelo "repita até chegar à estrela".',
      'Repita até chegar à estrela: se houver caminho à frente, andar; senão, se houver caminho à esquerda, virar à esquerda; senão, virar à direita.',
    ],
    solucao: [{ ate: [SEGUIR_CAMINHO] }],
  },

  // ---------------------------------------------------------------- Mundo 5
  {
    id: '5-1',
    mundo: 5,
    fase: 1,
    titulo: 'Dar um nome',
    instrucao: 'Crie uma função chamada "degrau" e use 3 vezes. Toque no nome da função para mudar.',
    mapa: [
      '########',
      '######*#',
      '####...#',
      '##...###',
      '#R.#####',
      '########',
    ],
    direcao: 'leste',
    blocos: FUNCAO,
    maxBlocos: 10,
    dicas: [
      'Arraste o bloco "função" para o espaço branco e troque o nome para "degrau". Depois, o bloco "degrau" aparece na lista de blocos.',
      'Dentro da função "degrau": andar, virar à esquerda, andar, virar à direita.',
      'Embaixo de "ao começar": degrau, andar, degrau, andar, degrau.',
    ],
    solucao: {
      funcoes: { degrau: DEGRAU },
      programa: [{ usar: 'degrau' }, 'andar', { usar: 'degrau' }, 'andar', { usar: 'degrau' }],
    },
  },
  {
    id: '5-2',
    mundo: 5,
    fase: 2,
    titulo: 'Desviar da pedra',
    instrucao: 'Desviar de uma pedra é sempre igual. Crie uma função para isso.',
    mapa: [
      '##########',
      '##...#...#',
      '#R.#...#*#',
      '##########',
    ],
    direcao: 'leste',
    blocos: FUNCAO,
    maxBlocos: 14,
    dicas: [
      'Para desviar, o robô sobe, passa por cima da pedra e desce.',
      'Função "pedra": virar à esquerda, andar, virar à direita, andar, andar, virar à direita, andar, virar à esquerda.',
      'Embaixo de "ao começar": andar, pedra, andar, andar, pedra.',
    ],
    solucao: {
      funcoes: { pedra: PEDRA },
      programa: ['andar', { usar: 'pedra' }, 'andar', 'andar', { usar: 'pedra' }],
    },
  },
  {
    id: '5-3',
    mundo: 5,
    fase: 3,
    titulo: 'Escada com descanso',
    instrucao: 'Uma função pode ter um "repita" dentro dela.',
    mapa: [
      '#########',
      '#######*#',
      '#######.#',
      '######..#',
      '######.##',
      '##.....##',
      '##.######',
      '#R.######',
      '#########',
    ],
    direcao: 'leste',
    blocos: FUNCAO_REPETICAO,
    maxBlocos: 11,
    dicas: [
      'Os degraus são iguais: andar, subir 2 casas e virar para a frente de novo.',
      'Dentro da função "degrau": andar; virar à esquerda; repita 2 vezes andar; virar à direita.',
      'Embaixo de "ao começar": degrau; repita 3 vezes andar; repita 2 vezes degrau.',
    ],
    solucao: {
      funcoes: { degrau: ['andar', 'esquerda', { repita: 2, faca: ['andar'] }, 'direita'] },
      programa: [
        { usar: 'degrau' },
        { repita: 3, faca: ['andar'] },
        { repita: 2, faca: [{ usar: 'degrau' }] },
      ],
    },
  },
  {
    id: '5-4',
    mundo: 5,
    fase: 4,
    titulo: 'Subindo de lado',
    instrucao: 'Você pode usar a função dentro de um "repita".',
    mapa: [
      '##########',
      '#######.*#',
      '#####...##',
      '##....####',
      '#R.#######',
      '##########',
    ],
    direcao: 'leste',
    blocos: FUNCAO_REPETICAO,
    maxBlocos: 10,
    dicas: [
      'Procure o pedaço que aparece 3 vezes: andar, subir uma casa, andar.',
      'Dentro da função "passo": andar; virar à esquerda; andar; virar à direita; andar.',
      'Embaixo de "ao começar": passo; andar; repita 2 vezes passo.',
    ],
    solucao: {
      funcoes: { passo: ['andar', 'esquerda', 'andar', 'direita', 'andar'] },
      programa: [{ usar: 'passo' }, 'andar', { repita: 2, faca: [{ usar: 'passo' }] }],
    },
  },

  // ---------------------------------------------------------------- Mundo 6
  {
    id: '6-1',
    mundo: 6,
    fase: 1,
    titulo: 'Escadão',
    instrucao: 'Desafio! Aqui existe um limite de blocos. Use "repita" dentro de "repita até chegar".',
    mapa: [
      '############',
      '##########*#',
      '##########.#',
      '#######....#',
      '#######.####',
      '####....####',
      '####.#######',
      '#R...#######',
      '############',
    ],
    direcao: 'leste',
    blocos: TODOS,
    maxBlocos: 7,
    limite: true,
    dicas: [
      'Cada degrau tem 3 casas para a frente e 2 casas para cima.',
      'Use "repita 3 vezes" e "repita 2 vezes" dentro do "repita até chegar à estrela".',
      'Repita até chegar à estrela: repita 3 vezes andar; virar à esquerda; repita 2 vezes andar; virar à direita.',
    ],
    solucao: [
      {
        ate: [{ repita: 3, faca: ['andar'] }, 'esquerda', { repita: 2, faca: ['andar'] }, 'direita'],
      },
    ],
  },
  {
    id: '6-2',
    mundo: 6,
    fase: 2,
    titulo: 'Muitas pedras',
    instrucao: 'As pedras estão em lugares diferentes. O robô precisa olhar antes de andar.',
    mapa: [
      '##################',
      '##...#.....##...##',
      '#R.#...#.#....#.*#',
      '##################',
    ],
    direcao: 'leste',
    blocos: TODOS,
    maxBlocos: 11,
    limite: true,
    dicas: [
      'Se o caminho à frente estiver livre, ande. Se não estiver, desvie da pedra.',
      'O desvio inteiro vai na parte "senão".',
      'Repita até chegar à estrela: se houver caminho à frente, andar; senão: virar à esquerda, andar, virar à direita, andar, andar, virar à direita, andar, virar à esquerda.',
    ],
    solucao: [{ ate: [{ se: 'frente', faca: ['andar'], senao: PEDRA }] }],
  },
  {
    id: '6-3',
    mundo: 6,
    fase: 3,
    titulo: 'Ladeira',
    instrucao: 'Desafio com limite de blocos! Junte uma função e um "repita".',
    mapa: [
      '############',
      '##########*#',
      '########...#',
      '######...###',
      '###....#####',
      '#R..########',
      '############',
    ],
    direcao: 'leste',
    blocos: FUNCAO_REPETICAO,
    maxBlocos: 10,
    limite: true,
    dicas: [
      'Procure o pedaço que se repete: andar, andar e subir uma casa.',
      'Dentro da função "subida": andar; andar; virar à esquerda; andar; virar à direita.',
      'Embaixo de "ao começar": subida; andar; repita 3 vezes subida.',
    ],
    solucao: {
      funcoes: { subida: ['andar', 'andar', 'esquerda', 'andar', 'direita'] },
      programa: [{ usar: 'subida' }, 'andar', { repita: 3, faca: [{ usar: 'subida' }] }],
    },
  },
  {
    id: '6-4',
    mundo: 6,
    fase: 4,
    titulo: 'Grande labirinto',
    instrucao: 'Um labirinto de verdade! Pense assim: encoste a mão direita na parede e siga.',
    mapa: [
      '##########',
      '#R....#..#',
      '#.##.##.##',
      '#..#.....#',
      '##.#.###.#',
      '#..#..#.*#',
      '##########',
    ],
    direcao: 'leste',
    blocos: TODOS,
    maxBlocos: 7,
    limite: true,
    dicas: [
      'Se houver caminho à direita, vire à direita e ande.',
      'Se não houver, ande para frente se puder. Se não puder, vire à esquerda.',
      'Repita até chegar à estrela: se houver caminho à direita, virar à direita e andar; senão, se houver caminho à frente, andar; senão, virar à esquerda.',
    ],
    solucao: [
      {
        ate: [
          {
            se: 'direita',
            faca: ['direita', 'andar'],
            senao: [{ se: 'frente', faca: ['andar'], senao: ['esquerda'] }],
          },
        ],
      },
    ],
  },
];

// Le o mapa de texto e devolve a grade pronta para o jogo e para o interpretador.
export function prepararNivel(nivel) {
  const altura = nivel.mapa.length;
  const largura = nivel.mapa[0].length;
  const paredes = new Set();
  let inicio = null;
  let objetivo = null;
  let robos = 0;
  let estrelas = 0;

  nivel.mapa.forEach((linha, y) => {
    if (linha.length !== largura) {
      throw new Error(`Nível ${nivel.id}: a linha ${y} do mapa tem tamanho diferente.`);
    }
    [...linha].forEach((celula, x) => {
      if (celula === '#') paredes.add(`${x},${y}`);
      else if (celula === 'R') {
        inicio = { x, y };
        robos += 1;
      } else if (celula === '*') {
        objetivo = { x, y };
        estrelas += 1;
      } else if (celula !== '.') {
        throw new Error(`Nível ${nivel.id}: símbolo "${celula}" desconhecido no mapa.`);
      }
    });
  });

  if (robos !== 1 || estrelas !== 1) {
    throw new Error(`Nível ${nivel.id}: o mapa precisa de um R e de uma * (e só um de cada).`);
  }
  const direcao = DIRECOES.indexOf(nivel.direcao);
  if (direcao < 0) throw new Error(`Nível ${nivel.id}: direção "${nivel.direcao}" desconhecida.`);

  return {
    ...nivel,
    largura,
    altura,
    paredes,
    inicio: { ...inicio, direcao },
    objetivo,
  };
}

export function buscarNivel(mundo, fase) {
  return NIVEIS.find((n) => n.mundo === mundo && n.fase === fase) ?? null;
}

export function niveisDoMundo(mundo) {
  return NIVEIS.filter((n) => n.mundo === mundo).sort((a, b) => a.fase - b.fase);
}

// Proximo nivel na ordem do jogo, ou null se este for o ultimo disponivel.
export function proximoNivel(nivel) {
  const ordem = [...NIVEIS].sort((a, b) => a.mundo - b.mundo || a.fase - b.fase);
  const i = ordem.findIndex((n) => n.id === nivel.id);
  return ordem[i + 1] ?? null;
}
