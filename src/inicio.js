// Pagina inicial: mapa da aventura (mundos e fases com estrelas), botao de continuar,
// medalhas, cor do robo e "Comecar do zero" para computadores compartilhados.
import { desenharRobo } from './cena.js';
import { MUNDOS, NIVEIS, niveisDoMundo } from './niveis.js';
import { apagarTudo, desenharEstrelas, estrelasDe, guardarPreferencia, temMedalha } from './progresso.js';
import {
  CORES_DO_ROBO,
  MEDALHAS,
  corDoRobo,
  corLiberada,
  estrelasTotais,
  proximaFaseParaJogar,
} from './recompensas.js';

const $ = (id) => document.getElementById(id);

function criar(tag, classe, texto) {
  const elemento = document.createElement(tag);
  if (classe) elemento.className = classe;
  if (texto !== undefined) elemento.textContent = texto;
  return elemento;
}

const linkDaFase = (n) => `jogar.html?mundo=${n.mundo}&fase=${n.fase}`;

// ---------------------------------------------------------------- topo: robo, estrelas, continuar

function desenharTopo() {
  const svg = $('robo-mapa');
  svg.replaceChildren();
  desenharRobo(svg, corDoRobo());

  const total = estrelasTotais();
  const maximo = NIVEIS.length * 3;
  $('total-estrelas').textContent = `★ ${total} de ${maximo} estrelas`;

  const botao = $('botao-continuar');
  const proxima = proximaFaseParaJogar();
  if (total === 0) {
    botao.textContent = '▶ Começar a jogar';
    botao.href = 'jogar.html?mundo=1&fase=1';
  } else if (proxima) {
    botao.textContent = `▶ Continuar: Mundo ${proxima.mundo}, fase ${proxima.fase}`;
    botao.href = linkDaFase(proxima);
  } else {
    botao.textContent = '★ Você fez todas as fases! Jogar de novo';
    botao.href = 'jogar.html?mundo=1&fase=1';
  }
}

// ---------------------------------------------------------------- mapa

function cartaoDoMundo(mundo, proxima) {
  const niveis = niveisDoMundo(mundo.numero);
  const ganhas = niveis.reduce((soma, n) => soma + estrelasDe(n.id), 0);
  const total = niveis.length * 3;
  const feitas = niveis.filter((n) => estrelasDe(n.id) > 0).length;
  const completo = feitas === niveis.length;

  const item = criar('li', 'mundo');
  if (completo) item.classList.add('completo');
  if (proxima?.mundo === mundo.numero) item.classList.add('atual');

  const cabecalho = criar('div', 'mundo-cabecalho');
  const titulo = criar('h3', 'mundo-titulo');
  titulo.append(criar('span', 'numero', `Mundo ${mundo.numero}`), criar('span', 'nome', mundo.nome));
  cabecalho.append(titulo);
  if (completo) cabecalho.append(criar('span', 'selo-completo', '🏅 Completo'));
  else if (proxima?.mundo === mundo.numero) cabecalho.append(criar('span', 'selo-aqui', ganhas === 0 && mundo.numero === 1 ? 'Comece aqui' : 'Você está aqui'));

  const descricao = criar('p', 'descricao', mundo.descricao);

  // Barra de progresso das estrelas do mundo.
  const barra = criar('div', 'barra-progresso');
  barra.setAttribute('role', 'progressbar');
  barra.setAttribute('aria-valuemin', '0');
  barra.setAttribute('aria-valuemax', String(total));
  barra.setAttribute('aria-valuenow', String(ganhas));
  barra.setAttribute('aria-label', `Estrelas do Mundo ${mundo.numero}`);
  const preenchido = criar('span', 'barra-preenchida');
  preenchido.style.width = `${Math.round((ganhas / total) * 100)}%`;
  barra.append(preenchido);
  const contagem = criar('p', 'estrelas-mundo', `★ ${ganhas} de ${total} estrelas`);

  // Trilha com as 4 fases.
  const trilha = criar('ol', 'trilha');
  trilha.setAttribute('aria-label', `Fases do Mundo ${mundo.numero}`);
  for (const n of niveis) {
    const estrelas = estrelasDe(n.id);
    const li = criar('li');
    const link = criar('a', 'trilha-fase');
    link.href = linkDaFase(n);
    const proximaTexto = proxima?.id === n.id ? ' Próxima fase.' : '';
    link.setAttribute('aria-label', `Fase ${n.fase}: ${n.titulo}. ${estrelas ? `${estrelas} de 3 estrelas` : 'Ainda não feita'}.${proximaTexto}`);
    if (estrelas) link.classList.add('feita');
    if (estrelas === 3) link.classList.add('perfeita');
    if (proxima?.id === n.id) link.classList.add('proxima');
    const numero = criar('span', 'trilha-numero', String(n.fase));
    const marcas = criar('span', 'trilha-estrelas', estrelas ? desenharEstrelas(estrelas) : '☆☆☆');
    marcas.setAttribute('aria-hidden', 'true');
    link.append(numero, marcas);
    li.append(link);
    trilha.append(li);
  }

  item.append(cabecalho, descricao, trilha, barra, contagem);
  return item;
}

function desenharMapa() {
  const proxima = proximaFaseParaJogar();
  $('mapa').replaceChildren(...MUNDOS.map((m) => cartaoDoMundo(m, proxima)));
}

// ---------------------------------------------------------------- medalhas

function desenharMedalhas() {
  const lista = $('medalhas');
  lista.replaceChildren();
  let ganhas = 0;
  for (const m of MEDALHAS) {
    const tem = temMedalha(m.id);
    if (tem) ganhas += 1;
    const li = criar('li', tem ? 'medalha ganha' : 'medalha');
    const icone = criar('span', 'medalha-icone', tem ? m.icone : '🔒');
    icone.setAttribute('aria-hidden', 'true');
    const texto = criar('span', 'medalha-texto');
    texto.append(criar('strong', '', m.nome), criar('span', 'medalha-descricao', m.descricao));
    const estado = criar('span', 'sr-only', tem ? 'Ganha.' : 'Ainda não ganha.');
    li.append(icone, texto, estado);
    lista.append(li);
  }
  $('contagem-medalhas').textContent = `Você tem ${ganhas} de ${MEDALHAS.length} medalhas.`;
}

// ---------------------------------------------------------------- cores do robo

function desenharCores() {
  const caixa = $('cores');
  caixa.replaceChildren();
  const total = estrelasTotais();
  const atual = corDoRobo();
  for (const cor of CORES_DO_ROBO) {
    const liberada = corLiberada(cor, total);
    const botao = criar('button', 'cor-robo');
    botao.type = 'button';
    botao.setAttribute('aria-pressed', String(cor.id === atual.id));
    botao.setAttribute('aria-label', liberada ? cor.nome : `${cor.nome}: libera com ${cor.estrelas} estrelas`);
    if (!liberada) botao.setAttribute('aria-disabled', 'true');
    const amostra = criar('span', 'cor-amostra');
    amostra.style.background = cor.cor;
    amostra.setAttribute('aria-hidden', 'true');
    if (!liberada) amostra.textContent = '🔒';
    const nome = criar('span', 'cor-nome', liberada ? cor.nome : `★ ${cor.estrelas}`);
    nome.setAttribute('aria-hidden', 'true');
    botao.append(amostra, nome);
    botao.addEventListener('click', () => {
      if (!liberada) return;
      guardarPreferencia('corRobo', cor.id);
      desenharCores();
      desenharTopo();
      caixa.querySelector('[aria-pressed="true"]')?.focus();
    });
    caixa.append(botao);
  }
}

// ---------------------------------------------------------------- comecar do zero

const dialogo = $('confirmar-troca');
$('botao-trocar').addEventListener('click', () => {
  if (typeof dialogo.showModal === 'function') dialogo.showModal();
  else if (window.confirm('Apagar as estrelas, as medalhas e os blocos guardados neste computador?')) apagar();
});
$('troca-nao').addEventListener('click', () => {
  dialogo.close();
  $('botao-trocar').focus();
});
$('troca-sim').addEventListener('click', () => {
  dialogo.close();
  apagar();
});

function apagar() {
  const ok = apagarTudo();
  $('trocar-resultado').textContent = ok
    ? 'Pronto! Tudo foi apagado. Boa aventura para o próximo jogador!'
    : 'Não foi possível apagar. O navegador pode estar bloqueando o armazenamento.';
  desenharTudo();
  $('botao-trocar').focus();
}

function desenharTudo() {
  desenharTopo();
  desenharMapa();
  desenharMedalhas();
  desenharCores();
}

desenharTudo();
