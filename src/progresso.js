// Progresso de quem joga: estrelas de cada fase, ultimo programa montado, medalhas,
// avisos ja vistos e preferencias (som, velocidade, tamanho dos blocos, cor do robo).
// Fica SO no navegador (localStorage). Nada e enviado para lugar nenhum.
// Toda leitura e escrita fica dentro de try/catch: se o navegador bloquear o
// armazenamento (janela anonima, configuracao da escola), o jogo continua funcionando.

const CHAVE = 'logica-em-jogo:v1';
const PARTES = ['estrelas', 'programas', 'medalhas', 'vistos', 'preferencias'];

function vazio() {
  return Object.fromEntries(PARTES.map((parte) => [parte, {}]));
}

function ler() {
  try {
    const texto = globalThis.localStorage?.getItem(CHAVE);
    if (!texto) return vazio();
    const dados = JSON.parse(texto);
    if (!dados || typeof dados !== 'object') return vazio();
    const limpo = vazio();
    for (const parte of PARTES) {
      if (dados[parte] && typeof dados[parte] === 'object' && !Array.isArray(dados[parte])) limpo[parte] = dados[parte];
    }
    return limpo;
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
  anunciadas.clear();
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

export function totalDeEstrelas(ids) {
  return ids.reduce((soma, id) => soma + estrelasDe(id), 0);
}

// ---------------------------------------------------------------- medalhas

export function temMedalha(id) {
  return ler().medalhas[id] === true;
}

// Medalhas ja anunciadas nesta pagina: se o navegador bloquear o armazenamento,
// a mesma medalha nao aparece de novo a cada vitoria.
const anunciadas = new Set();

// Marca a medalha. Devolve true so se ela era nova.
export function ganharMedalha(id) {
  const dados = ler();
  if (dados.medalhas[id] === true || anunciadas.has(id)) return false;
  anunciadas.add(id);
  dados.medalhas[id] = true;
  gravar(dados);
  return true;
}

// ---------------------------------------------------------------- avisos ja vistos

export function jaViu(chave) {
  return ler().vistos[chave] === true;
}

export function marcarVisto(chave) {
  const dados = ler();
  dados.vistos[chave] = true;
  gravar(dados);
}

// ---------------------------------------------------------------- preferencias

// Le uma preferencia; se nao existir ou for de outro tipo, devolve o padrao.
export function preferencia(nome, padrao) {
  const valor = ler().preferencias[nome];
  return typeof valor === typeof padrao ? valor : padrao;
}

export function guardarPreferencia(nome, valor) {
  const dados = ler();
  dados.preferencias[nome] = valor;
  gravar(dados);
}
