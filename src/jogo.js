// Pagina de jogo: le o mundo e a fase da URL, monta a grade e a area de blocos,
// roda o programa passo a passo e mostra se o robo chegou.
import { caixaDeFerramentas, paraBlockly, registrarBlocos, temaDoJogo, workspaceInicial } from './blocos.js';
import { Cena } from './cena.js';
import { executar, lerPrograma } from './interpretador.js';
import { MUNDOS, buscarNivel, niveisDoMundo, prepararNivel, proximoNivel } from './niveis.js';

const Blockly = globalThis.Blockly;

const MENSAGENS = {
  chegou: 'Muito bem! O robô chegou à estrela.',
  parede: 'Ops! O robô bateu na parede. Veja o bloco destacado e tente de novo.',
  parou: 'O robô parou antes da estrela. Está faltando algum bloco?',
  vazio: 'O robô parou antes da estrela. Está faltando algum bloco?',
  limite: 'O robô deu passos demais e não chegou. Será que algum bloco repete sem parar?',
  sem_funcao: 'O robô tentou usar uma função que não existe mais.',
};

const PASSOS_MOSTRADOS_NO_LIMITE = 40;

const $ = (id) => document.getElementById(id);

function lerNumero(parametros, nome, minimo, maximo) {
  const valor = Number.parseInt(parametros.get(nome) ?? '', 10);
  if (Number.isNaN(valor)) return minimo;
  return Math.min(Math.max(valor, minimo), maximo);
}

function linkDoNivel(nivel) {
  return `jogar.html?mundo=${nivel.mundo}&fase=${nivel.fase}`;
}

function montarNavegacao(nivel) {
  const nav = $('fases');
  nav.replaceChildren();
  for (const outro of niveisDoMundo(nivel.mundo)) {
    const link = document.createElement('a');
    link.className = 'fase-link';
    link.href = linkDoNivel(outro);
    link.textContent = String(outro.fase);
    link.setAttribute('aria-label', `Fase ${outro.fase}: ${outro.titulo}`);
    if (outro.id === nivel.id) link.setAttribute('aria-current', 'page');
    nav.appendChild(link);
  }
}

function mostrarAviso(mundo) {
  $('jogo').hidden = true;
  $('fases').hidden = true;
  $('titulo-fase').textContent = `Mundo ${mundo}`;
  $('aviso').hidden = false;
}

function iniciar() {
  const parametros = new URLSearchParams(window.location.search);
  const mundo = lerNumero(parametros, 'mundo', 1, MUNDOS.length);
  const fase = lerNumero(parametros, 'fase', 1, 4);
  const dados = buscarNivel(mundo, fase);
  if (!dados) {
    mostrarAviso(mundo);
    return;
  }
  const nivel = prepararNivel(dados);
  const infoMundo = MUNDOS.find((m) => m.numero === mundo);

  document.title = `Mundo ${mundo}, fase ${fase} · Lógica em Jogo`;
  $('mundo-nome').textContent = `Mundo ${mundo} · ${infoMundo.nome}`;
  $('titulo-fase').textContent = `Fase ${fase}: ${nivel.titulo}`;
  $('instrucao').textContent = nivel.instrucao;
  montarNavegacao(nivel);

  const cena = new Cena($('cena'), nivel);
  $('cena').setAttribute(
    'aria-label',
    `Grade com ${nivel.largura} casas de largura e ${nivel.altura} de altura. O robô precisa chegar à estrela.`,
  );

  registrarBlocos();
  const workspace = Blockly.inject($('area-blocos'), {
    toolbox: caixaDeFerramentas(nivel.blocos),
    media: 'vendor/blockly/media/',
    renderer: 'zelos',
    theme: temaDoJogo(),
    trashcan: true,
    sounds: true,
    comments: false,
    maxBlocks: nivel.limite ? nivel.maxBlocos + 1 : Infinity,
    move: { scrollbars: true, drag: true, wheel: true },
    zoom: { controls: true, wheel: false, startScale: 1.0, minScale: 0.6, maxScale: 2 },
    grid: { spacing: 32, length: 3, colour: '#d0d7de', snap: true },
  });
  // ?solucao=1 abre a fase com a solucao montada (link do modo professor, para mostrar na sala).
  const comSolucao = parametros.get('solucao') === '1';
  Blockly.serialization.workspaces.load(comSolucao ? paraBlockly(nivel.solucao) : workspaceInicial(), workspace);
  if (comSolucao) workspace.cleanUp(); // arruma: a funcao nao fica por cima do programa
  // Blocos soltos (fora do "ao comecar" e das funcoes) ficam apagados: eles nao rodam.
  workspace.addChangeListener(Blockly.Events.disableOrphans);

  // ------------------------------------------------------------- execucao
  let execucao = null;
  const botaoComecar = $('botao-comecar');
  const mensagem = $('mensagem');

  const intervalo = () => Number($('velocidade').value);

  function escrever(texto, tipo = '') {
    mensagem.textContent = texto;
    mensagem.className = `mensagem ${tipo}`.trim();
  }

  function setRodando(rodando) {
    botaoComecar.disabled = rodando;
    document.body.classList.toggle('rodando', rodando);
  }

  function parar() {
    if (execucao) clearTimeout(execucao.timer);
    execucao = null;
    workspace.highlightBlock(null);
    cena.reiniciar();
    setRodando(false);
    escrever('');
  }

  function terminar() {
    const { resultado, programa } = execucao;
    execucao = null;
    setRodando(false);
    if (resultado.sucesso) {
      workspace.highlightBlock(null);
      cena.comemorar();
      escrever(MENSAGENS.chegou, 'sucesso');
      mostrarVitoria(programa.totalBlocos);
    } else {
      escrever(MENSAGENS[resultado.motivo] ?? MENSAGENS.parou, 'falha');
    }
  }

  function proximoPasso() {
    if (!execucao) return;
    const { passos } = execucao;
    if (execucao.indice >= passos.length) {
      terminar();
      return;
    }
    const passo = passos[execucao.indice];
    execucao.indice += 1;
    workspace.highlightBlock(passo.id);
    const movimento = passo.acao === 'andar' || passo.acao === 'virar' || passo.acao === 'bater';
    // Passos sem movimento (repetir, testar, chamar) passam mais rapido.
    const espera = movimento ? intervalo() : Math.round(intervalo() * 0.5);
    cena.mostrarPasso(passo, espera);
    execucao.timer = setTimeout(proximoPasso, espera);
  }

  function comecar() {
    if (execucao) return;
    parar();
    const programa = lerPrograma(workspace);
    if (programa.principal.length === 0) {
      escrever('Encaixe os blocos embaixo de "▶ ao começar".', 'falha');
      return;
    }
    const resultado = executar(programa, nivel);
    // Laço sem fim: mostra so o comeco, para a crianca nao esperar minutos pela mensagem.
    const passos = resultado.motivo === 'limite' ? resultado.passos.slice(0, PASSOS_MOSTRADOS_NO_LIMITE) : resultado.passos;
    execucao = { programa, resultado, passos, indice: 0, timer: null };
    setRodando(true);
    escrever('O robô está andando…');
    proximoPasso();
  }

  botaoComecar.addEventListener('click', comecar);
  $('botao-recomecar').addEventListener('click', parar);

  // ------------------------------------------------------------- vitoria
  const dialogo = $('vitoria');
  const proximo = proximoNivel(nivel);

  function mostrarVitoria(totalBlocos) {
    $('vitoria-blocos').textContent =
      totalBlocos <= nivel.maxBlocos
        ? `Você usou ${totalBlocos} ${totalBlocos === 1 ? 'bloco' : 'blocos'}. Perfeito!`
        : `Você usou ${totalBlocos} blocos. Dá para chegar com ${nivel.maxBlocos} ou menos. Quer tentar?`;
    const link = $('vitoria-proxima');
    if (proximo && buscarNivel(proximo.mundo, proximo.fase)) {
      link.href = linkDoNivel(proximo);
      link.textContent = proximo.mundo === nivel.mundo ? 'Próxima fase →' : `Ir para o Mundo ${proximo.mundo} →`;
    } else {
      link.href = 'index.html';
      link.textContent = 'Voltar ao mapa';
    }
    if (typeof dialogo.showModal === 'function') dialogo.showModal();
    else dialogo.setAttribute('open', '');
  }

  $('vitoria-ficar').addEventListener('click', () => dialogo.close());

  // ------------------------------------------------------------- contador e funcoes
  const contador = $('contador');
  let funcoesNaCaixa = '[]';

  function atualizarContador() {
    const { totalBlocos, soltos } = lerPrograma(workspace);
    contador.textContent = nivel.limite
      ? `Blocos usados: ${totalBlocos} de ${nivel.maxBlocos}.`
      : `Blocos usados: ${totalBlocos}. Meta: ${nivel.maxBlocos} ou menos.`;
    contador.classList.toggle('acima-da-meta', totalBlocos > nivel.maxBlocos);
    $('aviso-soltos').hidden = soltos === 0;
  }

  function atualizarFuncoes() {
    if (!nivel.blocos.includes('funcao')) return;
    const nomes = workspace
      .getTopBlocks(true)
      .filter((b) => b.type === 'procedures_defnoreturn')
      .map((b) => b.getFieldValue('NAME'));
    const chave = JSON.stringify(nomes);
    if (chave === funcoesNaCaixa) return;
    funcoesNaCaixa = chave;
    workspace.updateToolbox(caixaDeFerramentas(nivel.blocos, nomes));
  }

  workspace.addChangeListener((evento) => {
    if (evento.isUiEvent) return;
    // Mexeu nos blocos durante a execucao: para tudo e volta o robo ao inicio.
    if (execucao) parar();
    atualizarContador();
    atualizarFuncoes();
  });
  atualizarContador();
  atualizarFuncoes();
}

iniciar();
