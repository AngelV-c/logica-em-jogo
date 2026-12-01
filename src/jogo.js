// Pagina de jogo: le o mundo e a fase da URL, monta a grade e a area de blocos,
// roda o programa passo a passo e mostra se o robo chegou.
import {
  caixaDeFerramentas,
  paraBlockly,
  registrarBlocos,
  simplificarMenu,
  temaDoJogo,
  workspaceInicial,
} from './blocos.js';
import { Cena } from './cena.js';
import { executar, lerPrograma } from './interpretador.js';
import { MUNDOS, buscarNivel, niveisDoMundo, prepararNivel, proximoNivel } from './niveis.js';
import {
  calcularEstrelas,
  desenharEstrelas,
  estrelasDe,
  programaSalvo,
  registrarEstrelas,
  salvarPrograma,
} from './progresso.js';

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
    const estrelas = estrelasDe(outro.id);
    link.setAttribute(
      'aria-label',
      `Fase ${outro.fase}: ${outro.titulo}. ${estrelas ? `${estrelas} de 3 estrelas` : 'Ainda não feita'}.`,
    );
    link.title = estrelas ? desenharEstrelas(estrelas) : 'Ainda não feita';
    if (estrelas) link.classList.add('feita');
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
  $('cena').setAttribute('aria-label', descreverGrade(nivel));

  registrarBlocos();
  simplificarMenu();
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
    // Os botoes de zoom do Blockly sao pequenos (32 px); a pagina tem os seus, de 44 px.
    zoom: { controls: false, wheel: false, startScale: 1.0, minScale: 0.6, maxScale: 2 },
    grid: { spacing: 32, length: 3, colour: '#d0d7de', snap: true },
  });
  // ?solucao=1 abre a fase com a solucao montada (link do modo professor, para mostrar na sala).
  // Sem isso, abre o ultimo programa que a crianca montou neste navegador, se houver.
  const comSolucao = parametros.get('solucao') === '1';
  if (comSolucao) {
    Blockly.serialization.workspaces.load(paraBlockly(nivel.solucao), workspace);
    workspace.cleanUp(); // arruma: a funcao nao fica por cima do programa
  } else {
    carregarProgramaSalvo(workspace, nivel);
  }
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
    // aria-disabled (e nao disabled): o botao continua com o foco do teclado.
    // Enquanto o robo anda, comecar() ignora o clique.
    botaoComecar.setAttribute('aria-disabled', String(rodando));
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
    $('cena').setAttribute(
      'aria-label',
      `${descreverGrade(nivel)} Depois de rodar, o robô ficou na coluna ${resultado.final.x + 1}, linha ${resultado.final.y + 1}.`,
    );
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
    const estrelas = calcularEstrelas(totalBlocos, nivel.maxBlocos);
    // A solucao montada pelo professor (?solucao=1) nao conta estrelas para a crianca.
    if (!comSolucao) {
      registrarEstrelas(nivel.id, estrelas);
      montarNavegacao(nivel);
    }
    const caixaEstrelas = $('vitoria-estrelas');
    caixaEstrelas.textContent = desenharEstrelas(estrelas);
    caixaEstrelas.setAttribute('aria-label', `${estrelas} de 3 estrelas`);
    $('vitoria-blocos').textContent =
      estrelas === 3
        ? `Você usou ${totalBlocos} ${totalBlocos === 1 ? 'bloco' : 'blocos'}. Perfeito!`
        : `Você usou ${totalBlocos} blocos. Com ${nivel.maxBlocos} blocos ou menos você ganha 3 estrelas. Quer tentar?`;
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

  // Ao fechar a janela (botao ou Esc), o foco volta para "Começar".
  $('vitoria-ficar').addEventListener('click', () => {
    dialogo.close();
    botaoComecar.focus();
  });
  dialogo.addEventListener('close', () => botaoComecar.focus());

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

  // Guarda o programa neste navegador, um pouco depois da ultima mudanca.
  let timerSalvar = null;
  function salvarAgora() {
    if (timerSalvar === null) return;
    clearTimeout(timerSalvar);
    timerSalvar = null;
    salvarPrograma(nivel.id, Blockly.serialization.workspaces.save(workspace));
  }
  function agendarSalvar() {
    if (comSolucao) return; // a solucao do professor nao substitui o programa da crianca
    clearTimeout(timerSalvar);
    timerSalvar = setTimeout(salvarAgora, 400);
  }
  // Saiu da pagina (link, aba fechada, outro app no tablet): salva o que faltava.
  window.addEventListener('pagehide', salvarAgora);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') salvarAgora();
  });

  workspace.addChangeListener((evento) => {
    if (evento.isUiEvent) return;
    // Mexeu nos blocos durante a execucao: para tudo e volta o robo ao inicio.
    if (execucao) parar();
    atualizarContador();
    atualizarFuncoes();
    agendarSalvar();
  });
  atualizarContador();
  atualizarFuncoes();

  // ------------------------------------------------------------- dicas
  const listaDicas = $('dicas');
  const botaoDica = $('botao-dica');
  botaoDica.addEventListener('click', () => {
    const mostradas = listaDicas.children.length;
    if (mostradas >= nivel.dicas.length) return;
    const item = document.createElement('li');
    item.textContent = nivel.dicas[mostradas];
    listaDicas.appendChild(item);
    if (mostradas + 1 >= nivel.dicas.length) {
      // aria-disabled (e nao disabled) para o foco do teclado nao se perder.
      botaoDica.setAttribute('aria-disabled', 'true');
      botaoDica.textContent = 'Acabaram as dicas';
    } else {
      botaoDica.textContent = 'Mais uma dica';
    }
  });

  // ------------------------------------------------------------- tamanho e limpeza dos blocos
  $('botao-maior').addEventListener('click', () => workspace.zoomCenter(1));
  $('botao-menor').addEventListener('click', () => workspace.zoomCenter(-1));
  $('botao-limpar').addEventListener('click', () => {
    if (!window.confirm('Apagar todos os blocos desta fase?')) return;
    parar();
    workspace.clear();
    Blockly.serialization.workspaces.load(workspaceInicial(), workspace);
    // Sem isso, "Desfazer" traria de volta o "ao começar" antigo e ficariam dois.
    workspace.clearUndo();
  });
}

// Descricao da grade para leitores de tela.
const DIRECAO_EM_TEXTO = ['para cima', 'para a direita', 'para baixo', 'para a esquerda'];

// Casas livres de cada linha, em trechos: "linha 2, colunas 2 a 5".
function descreverCaminho(nivel) {
  const partes = [];
  for (let y = 0; y < nivel.altura; y += 1) {
    let x = 0;
    while (x < nivel.largura) {
      if (nivel.paredes.has(`${x},${y}`)) {
        x += 1;
        continue;
      }
      const comeco = x;
      while (x < nivel.largura && !nivel.paredes.has(`${x},${y}`)) x += 1;
      const fim = x - 1;
      partes.push(
        comeco === fim
          ? `linha ${y + 1}, coluna ${comeco + 1}`
          : `linha ${y + 1}, colunas ${comeco + 1} a ${fim + 1}`,
      );
    }
  }
  return `Casas livres: ${partes.join('; ')}.`;
}

function descreverGrade(nivel) {
  const { inicio, objetivo } = nivel;
  return (
    `Grade com ${nivel.largura} colunas e ${nivel.altura} linhas. ` +
    `O robô está na coluna ${inicio.x + 1}, linha ${inicio.y + 1}, virado ${DIRECAO_EM_TEXTO[inicio.direcao]}. ` +
    `A estrela está na coluna ${objetivo.x + 1}, linha ${objetivo.y + 1}. ` +
    descreverCaminho(nivel)
  );
}

// Lista os tipos de bloco de um estado salvo (blocos de cima, "next" e entradas).
function tiposDoEstado(estado) {
  const tipos = [];
  const visitar = (bloco) => {
    if (!bloco || typeof bloco !== 'object') return;
    tipos.push(bloco.type);
    visitar(bloco.next?.block);
    for (const entrada of Object.values(bloco.inputs ?? {})) visitar(entrada?.block);
  };
  (estado?.blocks?.blocks ?? []).forEach(visitar);
  return tipos;
}

// Programa salvo aceito: so blocos que existem e exatamente um "ao começar".
function programaValido(estado) {
  const tipos = tiposDoEstado(estado);
  return tipos.every((tipo) => typeof tipo === 'string' && Blockly.Blocks[tipo]) &&
    tipos.filter((tipo) => tipo === 'inicio').length === 1;
}

// Abre o ultimo programa salvo desta fase. Se nao houver (ou estiver estragado), comeca vazio.
function carregarProgramaSalvo(workspace, nivel) {
  const salvo = programaSalvo(nivel.id);
  if (salvo && programaValido(salvo)) {
    try {
      Blockly.serialization.workspaces.load(salvo, workspace);
      workspace.clearUndo();
      return;
    } catch {
      // Se o Blockly falhar no meio da carga, devolve os eventos ao normal e comeca vazio.
      Blockly.Events.setGroup(false);
      Blockly.Events.setRecordUndo(true);
      workspace.clear();
    }
  }
  Blockly.serialization.workspaces.load(workspaceInicial(), workspace);
  workspace.clearUndo();
}

iniciar();
