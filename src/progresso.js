// Progresso de quem joga: estrelas de cada fase e o ultimo programa montado.
// Fica SO no navegador (localStorage). Nada e enviado para lugar nenhum.
// Toda leitura e escrita fica dentro de try/catch: se o navegador bloquear o
// armazenamento (janela anonima, configuracao da escola), o jogo continua funcionando.

const CHAVE = 'logica-em-jogo:v1';

function vazio() {
  return { estrelas: {}, programas: {} };
}

function ler() {
  try {
    const texto = globalThis.localStorage?.getItem(CHAVE);
    if (!texto) return vazio();
    const dados = JSON.parse(texto);
    if (!dados || typeof dados !== 'object') return vazio();
    return {
      estrelas: dados.estrelas && typeof dados.estrelas === 'object' ? dados.estrelas : {},
      programas: dados.programas && typeof dados.programas === 'object' ? dados.programas : {},
    };
  } catch {
    return vazio();
  }
}

function gravar(dados) {
  try {
    globalThis.localStorage?.setItem(CHAVE, JSON.stringify(dados));
    return true;
  } catch {
    return false;
  }
}

// 3 estrelas dentro da meta; 2 estrelas com ate 2 blocos a mais; 1 estrela acima disso.
export function calcularEstrelas(totalBlocos, maxBlocos) {
  if (totalBlocos <= maxBlocos) return 3;
  if (totalBlocos <= maxBlocos + 2) return 2;
  return 1;
}

export function estrelasDe(id) {
  const valor = Number(ler().estrelas[id]);
  return Number.isInteger(valor) && valor >= 0 && valor <= 3 ? valor : 0;
}

// Guarda as estrelas, mantendo sempre o melhor resultado. Devolve o melhor.
export function registrarEstrelas(id, estrelas) {
  const dados = ler();
  const melhor = Math.max(estrelasDe(id), estrelas);
  dados.estrelas[id] = melhor;
  gravar(dados);
  return melhor;
}

export function programaSalvo(id) {
  const programa = ler().programas[id];
  return programa && typeof programa === 'object' ? programa : null;
}

export function salvarPrograma(id, programa) {
  const dados = ler();
  dados.programas[id] = programa;
  gravar(dados);
}

export function apagarTudo() {
  try {
    globalThis.localStorage?.removeItem(CHAVE);
    return true;
  } catch {
    return false;
  }
}

// Texto curto com as estrelas cheias e vazias.
export function desenharEstrelas(quantas) {
  return '★'.repeat(quantas) + '☆'.repeat(3 - quantas);
}
