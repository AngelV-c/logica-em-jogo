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

export const MUNDOS = [
  { numero: 1, nome: 'Sequência', descricao: 'Dê os passos na ordem certa.' },
  { numero: 2, nome: 'Repetição', descricao: 'Repita passos sem montar tudo de novo.' },
  { numero: 3, nome: 'Condições', descricao: 'O robô olha o caminho antes de andar.' },
  { numero: 4, nome: 'Repetir até chegar', descricao: 'Repita até o robô chegar à estrela.' },
  { numero: 5, nome: 'Funções', descricao: 'Dê um nome a um grupo de passos e use quando quiser.' },
  { numero: 6, nome: 'Desafio final', descricao: 'Junte tudo o que você aprendeu.' },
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
