// Pagina de jogo: le o mundo e a fase da URL, monta a grade e a area de blocos,
// roda o programa (direto ou um passo de cada vez), conversa com a crianca pelo
// robo Bit e comemora a vitoria com estrelas, confete, sons e medalhas.
import {
  RENDERIZADOR,
  caixaDeFerramentas,
  paraBlockly,
  registrarBlocos,
  registrarRenderizador,
  simplificarMenu,
  temaDoJogo,
  workspaceInicial,
} from './blocos.js';
import { Cena } from './cena.js';
import { avisoRapido, confete, reduzirMovimento } from './efeitos.js';
import { executar, lerPrograma } from './interpretador.js';
import { MUNDOS, buscarNivel, niveisDoMundo, prepararNivel, proximoNivel } from './niveis.js';
import {
  calcularEstrelas,
  desenharEstrelas,
  estrelasDe,
  guardarPreferencia,
  jaViu,
  marcarVisto,
  preferencia,
  programaSalvo,
  registrarEstrelas,
  salvarPrograma,
} from './progresso.js';
import {
  coresNovas,
  corDoRobo,
  estrelasTotais,
  ganharMedalhaAvulsa,
  medalhasDaVitoria,
  proximaFaseParaJogar,
} from './recompensas.js';
import { ligarSom, somLigado, tocar } from './som.js';

const Blockly = globalThis.Blockly;

const PASSOS_MOSTRADOS_NO_LIMITE = 40;
const ESPERA_ANTES_DA_VITORIA = 1200; // ms: a crianca ve o robo na estrela antes da janela
const ESPERA_ENTRE_DICAS = 20000; // ms: ou uma nova tentativa, o que vier primeiro

const DIRECAO_EM_TEXTO = ['para cima', 'para a direita', 'para baixo', 'para a esquerda'];
const LADO_EM_TEXTO = { frente: 'à frente', esquerda: 'à esquerda', direita: 'à direita' };

const $ = (id) => document.getElementById(id);

function lerNumero(parametros, nome, minimo, maximo) {
  const valor = Number.parseInt(parametros.get(nome) ?? '', 10);
  if (Number.isNaN(valor)) return minimo;
  return Math.min(Math.max(valor, minimo), maximo);
}

function linkDoNivel(nivel) {
  return `jogar.html?mundo=${nivel.mundo}&fase=${nivel.fase}`;
}

function abrirJanela(dialogo) {
  if (typeof dialogo.showModal === 'function') dialogo.showModal();
  else dialogo.setAttribute('open', '');
}

function fecharJanela(dialogo) {
  if (typeof dialogo.close === 'function') dialogo.close();
  else dialogo.removeAttribute('open');
}

// Botoes das fases do mundo, com as estrelas ganhas embaixo do numero.
function montarNavegacao(nivel) {
  const nav = $('fases');
  nav.replaceChildren();
  for (const outro of niveisDoMundo(nivel.mundo)) {
    const link = document.createElement('a');
    link.className = 'fase-link';
    link.href = linkDoNivel(outro);
    const estrelas = estrelasDe(outro.id);
    link.setAttribute(
      'aria-label',
      `Fase ${outro.fase}: ${outro.titulo}. ${estrelas ? `${estrelas} de 3 estrelas` : 'Ainda não feita'}.`,
    );
    const numero = document.createElement('span');
    numero.className = 'fase-numero';
    numero.textContent = String(outro.fase);
    const marcas = document.createElement('span');
    marcas.className = 'fase-estrelas';
    marcas.setAttribute('aria-hidden', 'true');
    marcas.textContent = estrelas ? desenharEstrelas(estrelas) : '';
    link.append(numero, marcas);
    if (estrelas) link.classList.add('feita');
    if (estrelas === 3) link.classList.add('perfeita');
    if (outro.id === nivel.id) link.setAttribute('aria-current', 'page');
    nav.appendChild(link);
  }
}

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
        comeco === fim ? `linha ${y + 1}, coluna ${comeco + 1}` : `linha ${y + 1}, colunas ${comeco + 1} a ${fim + 1}`,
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
  return (
    tipos.every((tipo) => typeof tipo === 'string' && Blockly.Blocks[tipo]) &&
    tipos.filter((tipo) => tipo === 'inicio').length === 1
  );
}

// Programas salvos antes do "repita" virar lista guardavam o numero como numero.
function ajustarVezes(estado) {
  const visitar = (bloco) => {
    if (!bloco || typeof bloco !== 'object') return;
    if (bloco.type === 'repita' && bloco.fields && bloco.fields.VEZES !== undefined) {
      const n = Math.min(Math.max(Math.round(Number(bloco.fields.VEZES)) || 2, 2), 20);
      bloco.fields.VEZES = String(n);
    }
    visitar(bloco.next?.block);
    for (const entrada of Object.values(bloco.inputs ?? {})) visitar(entrada?.block);
  };
  (estado?.blocks?.blocks ?? []).forEach(visitar);
  return estado;
}

// Abre o ultimo programa salvo desta fase. Se nao houver (ou estiver estragado), comeca vazio.
function carregarProgramaSalvo(workspace, nivel) {
  const salvo = ajustarVezes(programaSalvo(nivel.id));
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

// Desenha um programa de exemplo (so leitura) dentro de um elemento.
// Devolve o workspace do exemplo (para ser descartado depois), ou null.
function mostrarExemplo(container, solucao) {
  container.replaceChildren();
  if (!solucao) {
    container.hidden = true;
    return null;
  }
  container.hidden = false;
  const workspace = Blockly.inject(container, {
    readOnly: true,
    renderer: RENDERIZADOR,
    theme: temaDoJogo(),
    media: 'vendor/blockly/media/',
    move: { scrollbars: true, drag: false, wheel: false },
    zoom: { startScale: 0.8 },
  });
  Blockly.serialization.workspaces.load(paraBlockly(solucao), workspace);
  // Programa e funcao lado a lado (empilhados, o exemplo ficaria mais alto que a tela).
  let x = 0;
  for (const bloco of workspace.getTopBlocks(true)) {
    const caixaBloco = bloco.getBoundingRectangle();
    bloco.moveTo(new Blockly.utils.Coordinate(x, 0));
    x += caixaBloco.right - caixaBloco.left + 32;
  }
  const caixa = workspace.getBlocksBoundingBox();
  container.style.height = `${Math.ceil((caixa.bottom - caixa.top) * workspace.scale) + 40}px`;
  Blockly.svgResize(workspace);
  workspace.scrollCenter?.();
  return workspace;
}

function iniciar() {
  const parametros = new URLSearchParams(window.location.search);
  const mundo = lerNumero(parametros, 'mundo', 1, MUNDOS.length);
  const fase = lerNumero(parametros, 'fase', 1, 4);
  const dados = buscarNivel(mundo, fase);
  if (!dados) {
    $('jogo').hidden = true;
    $('aviso').hidden = false;
    return;
  }
  const nivel = prepararNivel(dados);
  const infoMundo = MUNDOS.find((m) => m.numero === mundo);
  // ?solucao=1 abre a fase com a solucao montada (link do modo professor, para mostrar na sala).
  const comSolucao = parametros.get('solucao') === '1';

  document.title = `Mundo ${mundo}, fase ${fase} · Lógica em Jogo`;
  $('mundo-nome').textContent = `Mundo ${mundo} · ${infoMundo.nome}`;
  $('titulo-fase').textContent = `Fase ${fase}: ${nivel.titulo}`;
  $('instrucao').textContent = nivel.instrucao;
  $('faixa-solucao').hidden = !comSolucao;
  montarNavegacao(nivel);

  const cena = new Cena($('cena'), nivel, corDoRobo());
  $('cena').setAttribute('aria-label', descreverGrade(nivel));

  // ------------------------------------------------------------- som
  const botaoSom = $('botao-som');
  function mostrarSom() {
    const ligado = somLigado();
    botaoSom.setAttribute('aria-pressed', String(ligado));
    botaoSom.title = ligado ? 'Som ligado' : 'Som desligado';
    botaoSom.firstElementChild.textContent = ligado ? '🔊' : '🔇';
  }
  botaoSom.addEventListener('click', () => {
    ligarSom(!somLigado());
    mostrarSom();
  });
  mostrarSom();

  // ------------------------------------------------------------- blocos
  registrarBlocos();
  registrarRenderizador();
  simplificarMenu();
  const workspace = Blockly.inject($('area-blocos'), {
    toolbox: caixaDeFerramentas(nivel.blocos, [], infoMundo.novos),
    media: 'vendor/blockly/media/',
    renderer: RENDERIZADOR,
    theme: temaDoJogo(),
    trashcan: true,
    sounds: true,
    comments: false,
    maxBlocks: nivel.limite ? nivel.maxBlocos + 1 : Infinity,
    move: { scrollbars: true, drag: true, wheel: true },
    // Os botoes de zoom do Blockly sao pequenos (32 px); a pagina tem os seus, de 44 px.
    zoom: { controls: false, wheel: false, startScale: preferencia('escala', 1), minScale: 0.6, maxScale: 2 },
    grid: { spacing: 32, length: 3, colour: '#d0d7de', snap: true },
  });
  if (comSolucao) {
    Blockly.serialization.workspaces.load(paraBlockly(nivel.solucao), workspace);
    workspace.cleanUp(); // arruma: a funcao nao fica por cima do programa
    workspace.clearUndo();
  } else {
    carregarProgramaSalvo(workspace, nivel);
  }
  // Blocos soltos (fora do "ao comecar" e das funcoes) ficam apagados: eles nao rodam.
  workspace.addChangeListener(Blockly.Events.disableOrphans);
  // A area de blocos muda de tamanho com a tela e com os avisos: o Blockly precisa saber.
  if (globalThis.ResizeObserver) {
    new ResizeObserver(() => {
      Blockly.svgResize(workspace);
      posicionarMao();
    }).observe($('area-blocos'));
  }

  // ------------------------------------------------------------- mensagens do Bit
  const mensagem = $('mensagem');
  const pensamento = $('pensamento');

  let balaoComAviso = false;
  function falar(texto, tipo = '') {
    mensagem.textContent = texto;
    mensagem.parentElement.className = `balao ${tipo}`.trim();
    balaoComAviso = tipo === 'falha';
  }

  function pensar(texto) {
    pensamento.textContent = texto;
    pensamento.hidden = !texto;
  }

  function mensagemDeFalha(resultado, programa) {
    const { final } = resultado;
    switch (resultado.motivo) {
      case 'parede':
        return `Ai! Bati na parede (eu estava virado ${DIRECAO_EM_TEXTO[final.direcao]}). Veja o bloco vermelho.`;
      case 'limite':
        return 'Dei passos demais e não cheguei. Algum bloco repete sem parar?';
      case 'sem_funcao':
        return 'Tentei usar uma função que não existe mais.';
      default: {
        const { objetivo } = nivel;
        const mesmaLinha = final.y === objetivo.y || final.x === objetivo.x;
        const distancia = Math.abs(final.x - objetivo.x) + Math.abs(final.y - objetivo.y);
        let texto = mesmaLinha
          ? `Parei a ${distancia} ${distancia === 1 ? 'casa' : 'casas'} da estrela.`
          : 'Parei longe da estrela. Falta algum bloco?';
        if (programa.tipos.has('repita')) texto += ' Confira o número do "repita".';
        return texto;
      }
    }
  }

  // ------------------------------------------------------------- avisos sobre os blocos
  const avisoBlocos = $('aviso-blocos');
  const meta = $('meta');
  let funcoesNaCaixa = '[]';

  function atualizarContagem() {
    const { totalBlocos, soltos } = lerPrograma(workspace);
    const textoMeta = nivel.limite
      ? `Limite: ${totalBlocos} de ${nivel.maxBlocos} blocos`
      : `★★★ com até ${nivel.maxBlocos} ${nivel.maxBlocos === 1 ? 'bloco' : 'blocos'} · Agora: ${totalBlocos}`;
    meta.textContent = textoMeta;
    meta.classList.toggle('acima-da-meta', totalBlocos > nivel.maxBlocos);
    meta.classList.toggle('no-limite', Boolean(nivel.limite) && totalBlocos >= nivel.maxBlocos);

    const avisos = [];
    if (nivel.limite && totalBlocos >= nivel.maxBlocos) {
      avisos.push('Você usou todos os blocos! Tire um bloco para pegar outro.');
    }
    if (soltos > 0 && !workspace.isDragging()) {
      avisos.push('Tem um bloco solto (o mais clarinho). Ele não funciona. Encaixe embaixo de "▶ ao começar" ou jogue no lixo.');
    }
    avisoBlocos.textContent = avisos.join(' ');
    avisoBlocos.classList.toggle('ativo', avisos.length > 0);
    // O aviso flutua sobre o espaco branco, sem cobrir a caixa de blocos.
    avisoBlocos.style.left = `${Math.round((workspace.getFlyout()?.getWidth() ?? 0) + 12)}px`;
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
    workspace.updateToolbox(caixaDeFerramentas(nivel.blocos, nomes, infoMundo.novos));
  }

  // ------------------------------------------------------------- marca do bloco com erro
  let blocoComErro = null;

  function marcarErro(id) {
    tirarMarcaDeErro();
    const bloco = workspace.getBlockById(id);
    if (!bloco) return;
    blocoComErro = bloco;
    bloco.getSvgRoot()?.classList.add('bloco-erro');
    workspace.centerOnBlock(id);
    $('area-blocos').scrollIntoView({ block: 'nearest', behavior: reduzirMovimento() ? 'auto' : 'smooth' });
  }

  function tirarMarcaDeErro() {
    blocoComErro?.getSvgRoot()?.classList.remove('bloco-erro');
    blocoComErro = null;
  }

  // ------------------------------------------------------------- execucao
  // estado: null (parado), 'rodando' (sozinho) ou 'pausado' (um passo de cada vez)
  let execucao = null;
  let timerVitoria = null;
  let resultadoNaTela = false; // mostra um resultado antigo? (some quando os blocos mudam)
  let errosSeguidos = 0;
  let errosNaFase = 0;
  const botaoComecar = $('botao-comecar');
  const botaoPasso = $('botao-passo');

  const intervalo = () => Number($('velocidade').value);

  function mostrarBotoes() {
    const rodando = execucao?.estado === 'rodando' || execucao?.estado === 'terminando';
    botaoComecar.textContent = rodando ? '■ Parar' : '▶ Começar';
    botaoComecar.classList.toggle('botao-parar', rodando);
    document.body.classList.toggle('rodando', Boolean(execucao));
  }

  function parar() {
    if (execucao) clearTimeout(execucao.timer);
    clearTimeout(timerVitoria);
    timerVitoria = null;
    execucao = null;
    workspace.highlightBlock(null);
    tirarMarcaDeErro();
    cena.reiniciar();
    pensar('');
    mostrarBotoes();
    resultadoNaTela = false;
  }

  function prepararExecucao() {
    const programa = lerPrograma(workspace);
    if (programa.principal.length === 0) {
      falar('Encaixe os blocos embaixo de "▶ ao começar". Aí eu ando!', 'falha');
      apontarAoComecar();
      return null;
    }
    const resultado = executar(programa, nivel);
    // Laço sem fim: mostra so o comeco, para a crianca nao esperar minutos pela mensagem.
    const passos = resultado.motivo === 'limite' ? resultado.passos.slice(0, PASSOS_MOSTRADOS_NO_LIMITE) : resultado.passos;
    return { programa, resultado, passos, indice: 0, timer: null, estado: 'rodando' };
  }

  function mostrarUmPasso() {
    const passo = execucao.passos[execucao.indice];
    execucao.indice += 1;
    workspace.highlightBlock(passo.id);
    const movimento = passo.acao === 'andar' || passo.acao === 'virar' || passo.acao === 'bater';
    // Passos sem movimento (repetir, testar, chamar) passam mais rapido.
    const espera = movimento ? intervalo() : Math.round(intervalo() * 0.5);
    cena.mostrarPasso(passo, espera);
    execucao.ultimoTeste = '';
    if (passo.acao === 'testar') {
      execucao.ultimoTeste = `Tem caminho ${LADO_EM_TEXTO[passo.lado]}? ${passo.resposta ? 'Sim.' : 'Não.'}`;
      pensar(`Tem caminho ${LADO_EM_TEXTO[passo.lado]}? ${passo.resposta ? 'Sim! ✓' : 'Não. ✗'}`);
    } else if (movimento) {
      pensar('');
    }
    return espera;
  }

  function avancar() {
    if (!execucao || execucao.estado !== 'rodando') return;
    if (execucao.indice >= execucao.passos.length) {
      terminar();
      return;
    }
    const espera = mostrarUmPasso();
    execucao.timer = setTimeout(avancar, espera);
  }

  function terminar() {
    const { resultado, programa } = execucao;
    execucao = null;
    mostrarBotoes();
    pensar('');
    resultadoNaTela = true;
    $('cena').setAttribute(
      'aria-label',
      `${descreverGrade(nivel)} Depois de rodar, o robô ficou na coluna ${resultado.final.x + 1}, linha ${resultado.final.y + 1}.`,
    );
    liberarDicaPorTentativa();
    if (resultado.sucesso) {
      workspace.highlightBlock(null);
      cena.comemorar();
      falar('Oba! Cheguei na estrela!', 'sucesso');
      tocar('vitoria');
      confete();
      const espera = reduzirMovimento() ? 0 : ESPERA_ANTES_DA_VITORIA;
      timerVitoria = setTimeout(() => {
        timerVitoria = null;
        mostrarVitoria(programa);
      }, espera);
      errosSeguidos = 0;
    } else {
      errosSeguidos += 1;
      errosNaFase += 1;
      tocar(resultado.motivo === 'parede' ? 'parede' : 'parou');
      // Depois de 2 erros seguidos, o botao de dica "chama" a crianca (sem mais texto no balao).
      if (errosSeguidos >= 2 && listaDicas.children.length < nivel.dicas.length) botaoDica.classList.add('chamando');
      falar(mensagemDeFalha(resultado, programa), 'falha');
      if (resultado.motivo === 'parede') marcarErro(resultado.passos.at(-1).id);
    }
  }

  // Depois do ultimo passo do modo passo a passo ha uma pequena espera: um toque termina na hora.
  function terminarJa() {
    clearTimeout(execucao.timer);
    terminar();
  }

  function comecar() {
    if (execucao?.estado === 'terminando') {
      terminarJa();
      return;
    }
    if (execucao?.estado === 'rodando') {
      // O botao virou "Parar".
      parar();
      falar('Parei. Quando quiser, aperte "▶ Começar" de novo.');
      return;
    }
    if (execucao?.estado === 'pausado') {
      // Estava indo um passo de cada vez: continua sozinho daqui.
      execucao.estado = 'rodando';
      mostrarBotoes();
      falar('Lá vou eu!');
      avancar();
      return;
    }
    parar();
    execucao = prepararExecucao();
    if (!execucao) return;
    esconderTutorial();
    mostrarBotoes();
    falar('Lá vou eu!');
    // Em tela pequena, garante que a grade esteja a vista enquanto o robo anda.
    $('cena').scrollIntoView({ block: 'nearest' });
    avancar();
  }

  function umPasso() {
    if (execucao?.estado === 'terminando') {
      terminarJa();
      return;
    }
    if (execucao?.estado === 'rodando') {
      clearTimeout(execucao.timer);
      execucao.estado = 'pausado';
      mostrarBotoes();
      falar('Pausei. Toque em "👣 Um passo" para eu andar mais um pouco.');
      return;
    }
    if (!execucao) {
      parar();
      execucao = prepararExecucao();
      if (!execucao) return;
      execucao.estado = 'pausado';
      esconderTutorial();
      mostrarBotoes();
      // A medalha "Detetive" vale so para a crianca (nao na solucao do professor).
      if (!comSolucao) {
        const medalha = ganharMedalhaAvulsa('detetive');
        if (medalha) anunciarMedalhas([medalha]);
      }
    }
    if (execucao.indice >= execucao.passos.length) {
      terminar();
      return;
    }
    mostrarUmPasso();
    if (execucao.indice >= execucao.passos.length) {
      // Deixa o ultimo movimento aparecer antes do resultado.
      execucao.estado = 'terminando';
      execucao.timer = setTimeout(() => execucao && terminar(), intervalo());
    } else {
      const teste = execucao.ultimoTeste ? ` ${execucao.ultimoTeste}` : '';
      falar(`Passo ${execucao.indice} de ${execucao.passos.length}.${teste} Toque de novo para continuar.`);
    }
  }

  botaoComecar.addEventListener('click', comecar);
  botaoPasso.addEventListener('click', umPasso);
  $('botao-voltar-robo').addEventListener('click', () => {
    parar();
    falar('Voltei para o começo. Os blocos continuam lá.');
  });

  // ------------------------------------------------------------- vitoria
  const dialogo = $('vitoria');
  const proximo = proximoNivel(nivel);

  // Medalha ganha fora da vitoria (ex.: "Detetive"): aviso no canto da tela.
  function anunciarMedalhas(medalhas) {
    for (const m of medalhas) {
      tocar('medalha');
      avisoRapido(
        `<span class="aviso-icone" aria-hidden="true">${m.icone}</span>` +
          `<span><strong>Nova medalha!</strong><br>${m.nome}</span>`,
      );
    }
  }

  // Na vitoria, medalhas e cores novas aparecem dentro da propria janela
  // (um aviso solto ficaria escondido atras dela).
  function itemDaVitoria(icone, titulo, texto) {
    const p = document.createElement('p');
    p.className = 'vitoria-premio';
    const i = document.createElement('span');
    i.className = 'premio-icone';
    i.setAttribute('aria-hidden', 'true');
    i.textContent = icone;
    const s = document.createElement('span');
    const forte = document.createElement('strong');
    forte.textContent = titulo;
    s.append(forte, document.createElement('br'), texto);
    p.append(i, s);
    return p;
  }

  function mostrarVitoria(programa) {
    const totalBlocos = programa.totalBlocos;
    const estrelas = calcularEstrelas(totalBlocos, nivel.maxBlocos);
    const estrelasAntes = estrelasTotais();
    const extra = $('vitoria-extra');
    extra.replaceChildren();

    // A solucao montada pelo professor (?solucao=1) nao conta estrelas nem medalhas.
    if (!comSolucao) {
      registrarEstrelas(nivel.id, estrelas);
      montarNavegacao(nivel);
      const medalhas = medalhasDaVitoria({
        nivel,
        estrelas,
        usouDica: listaDicas.children.length > 0,
        errosAntes: errosNaFase,
      });
      const mundoCompleto = medalhas.some((m) => m.id === `mundo-${nivel.mundo}`);
      if (mundoCompleto) {
        const p = document.createElement('p');
        p.className = 'vitoria-mundo';
        p.textContent = `Você completou o Mundo ${nivel.mundo}: ${infoMundo.nome}!`;
        extra.append(p);
      }
      for (const m of medalhas) extra.append(itemDaVitoria(m.icone, 'Nova medalha!', m.nome));
      for (const cor of coresNovas(estrelasAntes, estrelasTotais())) {
        extra.append(itemDaVitoria('🎨', 'Cor nova para o robô!', `${cor.nome}. Escolha no mapa.`));
      }
      if (medalhas.length) setTimeout(() => tocar('medalha'), 900);
      if (!proximaFaseParaJogar()) {
        const p = document.createElement('p');
        p.className = 'vitoria-mundo';
        p.textContent = 'Você passou por todas as fases do jogo! Parabéns!';
        extra.append(p);
      }
    }

    const caixaEstrelas = $('vitoria-estrelas');
    caixaEstrelas.setAttribute('aria-label', `${estrelas} de 3 estrelas`);
    caixaEstrelas.replaceChildren(
      ...[1, 2, 3].map((i) => {
        const s = document.createElement('span');
        s.className = i <= estrelas ? 'estrela-cheia' : 'estrela-vazia';
        s.style.animationDelay = `${(i - 1) * 250}ms`;
        s.textContent = i <= estrelas ? '★' : '☆';
        return s;
      }),
    );
    if (!reduzirMovimento()) {
      for (let i = 0; i < estrelas; i += 1) setTimeout(() => tocar('estrela'), 250 * i + 150);
    }

    const soltos = lerPrograma(workspace).soltos;
    let texto =
      estrelas === 3
        ? `Você usou ${totalBlocos} ${totalBlocos === 1 ? 'bloco' : 'blocos'}. Perfeito!`
        : `Você usou ${totalBlocos} blocos. Com ${nivel.maxBlocos} blocos ou menos você ganha ★★★.`;
    if (soltos > 0) texto += ` Sobrou bloco solto: jogue no lixo para gastar menos blocos!`;
    $('vitoria-blocos').textContent = texto;

    const ficar = $('vitoria-ficar');
    ficar.textContent = estrelas === 3 ? 'Ficar nesta fase' : 'Tentar com menos blocos';

    const link = $('vitoria-proxima');
    if (proximo) {
      link.href = linkDoNivel(proximo);
      link.textContent = proximo.mundo === nivel.mundo ? 'Próxima fase →' : `Ir para o Mundo ${proximo.mundo} →`;
    } else {
      link.href = 'index.html';
      link.textContent = 'Voltar ao mapa';
    }
    abrirJanela(dialogo);
  }

  // Ao fechar a janela (botao ou Esc), o foco volta para "Começar".
  $('vitoria-ficar').addEventListener('click', () => {
    fecharJanela(dialogo);
    botaoComecar.focus();
  });
  dialogo.addEventListener('close', () => botaoComecar.focus());

  // ------------------------------------------------------------- dicas
  const listaDicas = $('dicas');
  const botaoDica = $('botao-dica');
  let dicaLiberada = true;
  let timerDica = null;

  function mostrarBotaoDica() {
    const mostradas = listaDicas.children.length;
    const total = nivel.dicas.length;
    if (mostradas >= total) {
      botaoDica.textContent = 'Acabaram as dicas';
      botaoDica.setAttribute('aria-disabled', 'true');
    } else if (!dicaLiberada) {
      botaoDica.textContent = 'Tente mais uma vez para ganhar outra dica';
      botaoDica.setAttribute('aria-disabled', 'true');
    } else {
      botaoDica.textContent = mostradas === 0 ? `💡 Quero uma dica (0 de ${total})` : `💡 Mais uma dica (${mostradas} de ${total})`;
      botaoDica.setAttribute('aria-disabled', 'false');
    }
  }

  function liberarDicaPorTentativa() {
    clearTimeout(timerDica);
    dicaLiberada = true;
    mostrarBotaoDica();
  }

  botaoDica.addEventListener('click', () => {
    // aria-disabled (e nao disabled) para o foco do teclado nao se perder.
    if (botaoDica.getAttribute('aria-disabled') === 'true') return;
    const mostradas = listaDicas.children.length;
    if (mostradas >= nivel.dicas.length) return;
    const item = document.createElement('li');
    item.textContent = nivel.dicas[mostradas];
    listaDicas.appendChild(item);
    item.scrollIntoView({ block: 'nearest', behavior: reduzirMovimento() ? 'auto' : 'smooth' });
    botaoDica.classList.remove('chamando');
    tocar('dica');
    // A proxima dica so depois de mais uma tentativa (ou de um tempinho).
    dicaLiberada = false;
    clearTimeout(timerDica);
    timerDica = setTimeout(liberarDicaPorTentativa, ESPERA_ENTRE_DICAS);
    mostrarBotaoDica();
  });
  mostrarBotaoDica();

  // ------------------------------------------------------------- desfazer, tamanho, limpar
  const botaoDesfazer = $('botao-desfazer');
  const botaoRefazer = $('botao-refazer');

  function atualizarDesfazer() {
    botaoDesfazer.setAttribute('aria-disabled', String(workspace.getUndoStack().length === 0));
    botaoRefazer.setAttribute('aria-disabled', String(workspace.getRedoStack().length === 0));
  }
  botaoDesfazer.addEventListener('click', () => {
    if (workspace.getUndoStack().length) workspace.undo(false);
  });
  botaoRefazer.addEventListener('click', () => {
    if (workspace.getRedoStack().length) workspace.undo(true);
  });

  function mudarTamanho(passo) {
    workspace.zoomCenter(passo);
    guardarPreferencia('escala', workspace.scale);
  }
  $('botao-maior').addEventListener('click', () => mudarTamanho(1));
  $('botao-menor').addEventListener('click', () => mudarTamanho(-1));

  // "Limpar tudo" apaga os blocos (menos o "ao começar") de um jeito que o Desfazer traz de volta.
  $('botao-limpar').addEventListener('click', () => {
    const inicio = workspace.getTopBlocks(false).find((b) => b.type === 'inicio');
    const outros = workspace.getTopBlocks(false).filter((b) => b.type !== 'inicio');
    if (!inicio?.getNextBlock() && outros.length === 0) return;
    parar();
    Blockly.Events.setGroup(true);
    inicio?.getNextBlock()?.dispose(false);
    for (const bloco of outros) bloco.dispose(false);
    Blockly.Events.setGroup(false);
    falar('Apaguei os blocos. Se foi sem querer, toque em "↶ Desfazer".');
  });

  // ------------------------------------------------------------- velocidade
  const velocidade = $('velocidade');
  const velocidadeSalva = String(preferencia('velocidade', 500));
  if ([...velocidade.options].some((o) => o.value === velocidadeSalva)) velocidade.value = velocidadeSalva;
  velocidade.addEventListener('change', () => guardarPreferencia('velocidade', Number(velocidade.value)));

  // ------------------------------------------------------------- guardar o programa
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

  // ------------------------------------------------------------- tutorial da fase 1-1
  const tutorial = $('tutorial');
  const mao = $('tutorial-mao');
  let tutorialAtivo = false;

  function inicioVazio() {
    const inicio = workspace.getTopBlocks(false).find((b) => b.type === 'inicio');
    return inicio && !inicio.getNextBlock();
  }

  function posicionarMao() {
    if (!tutorialAtivo) return;
    const area = $('area-blocos').getBoundingClientRect();
    const primeiro = workspace.getFlyout()?.getWorkspace().getTopBlocks(true)[0];
    const inicio = workspace.getTopBlocks(false).find((b) => b.type === 'inicio');
    if (!primeiro || !inicio) return;
    const de = primeiro.getSvgRoot().getBoundingClientRect();
    const para = inicio.getSvgRoot().getBoundingClientRect();
    mao.style.setProperty('--de-x', `${de.left - area.left + 30}px`);
    mao.style.setProperty('--de-y', `${de.top - area.top + de.height / 2}px`);
    mao.style.setProperty('--para-x', `${para.left - area.left + 40}px`);
    mao.style.setProperty('--para-y', `${para.bottom - area.top + 24}px`);
  }

  function mostrarTutorial() {
    tutorialAtivo = true;
    tutorial.hidden = false;
    posicionarMao();
  }

  function esconderTutorial() {
    if (!tutorialAtivo) return;
    tutorialAtivo = false;
    tutorial.hidden = true;
  }

  function apontarAoComecar() {
    if (nivel.id === '1-1') mostrarTutorial();
  }

  window.addEventListener('resize', posicionarMao);
  if (nivel.id === '1-1' && !comSolucao && inicioVazio()) {
    // Espera o Blockly desenhar a caixa de blocos para achar as posicoes.
    requestAnimationFrame(() => requestAnimationFrame(mostrarTutorial));
  }

  // ------------------------------------------------------------- reacao a mudancas nos blocos
  workspace.addChangeListener((evento) => {
    if (evento.isUiEvent) {
      if (evento.type === Blockly.Events.VIEWPORT_CHANGE) posicionarMao();
      return;
    }
    atualizarContagem();
    atualizarFuncoes();
    atualizarDesfazer();
    agendarSalvar();
    if (tutorialAtivo && !inicioVazio()) esconderTutorial();
    if (execucao) {
      // Mexeu nos blocos com o robo andando: para tudo e volta o robo ao inicio.
      parar();
      falar('Você mexeu nos blocos. Voltei para o começo.');
    } else if (resultadoNaTela || timerVitoria) {
      // O resultado antigo nao vale mais para os blocos novos.
      parar();
      falar('Você mudou os blocos. Aperte "▶ Começar" para testar!');
    } else if (balaoComAviso) {
      falar('Aperte "▶ Começar" para testar!');
    }
  });
  atualizarContagem();
  atualizarFuncoes();
  atualizarDesfazer();

  // ------------------------------------------------------------- ajuda e bloco novo
  const ajuda = $('ajuda');
  $('botao-ajuda').addEventListener('click', () => {
    const novo = $('ajuda-novo');
    novo.replaceChildren();
    if (infoMundo.apresentacao) {
      const titulo = document.createElement('h3');
      titulo.textContent = infoMundo.apresentacao.titulo;
      const texto = document.createElement('p');
      texto.textContent = infoMundo.apresentacao.texto;
      novo.append(titulo, texto);
    }
    abrirJanela(ajuda);
  });
  $('ajuda-fechar').addEventListener('click', () => fecharJanela(ajuda));

  const novoBloco = $('novo-bloco');
  let exemplo = null;
  $('novo-fechar').addEventListener('click', () => fecharJanela(novoBloco));
  novoBloco.addEventListener('close', () => {
    // O Blockly trata o ultimo workspace criado como o "principal" (atalhos de teclado,
    // menus). Descarta o exemplo e devolve esse papel para a area do jogo.
    exemplo?.dispose();
    exemplo = null;
    Blockly.common.setMainWorkspace(workspace);
    botaoComecar.focus();
  });
  const chaveApresentacao = `apresentacao-mundo-${mundo}`;
  if (infoMundo.apresentacao && !comSolucao && !jaViu(chaveApresentacao)) {
    marcarVisto(chaveApresentacao);
    document.querySelector('#novo-bloco .selo-novo').textContent = infoMundo.apresentacao.exemplo ? 'Novo!' : 'Atenção!';
    $('novo-titulo').textContent = infoMundo.apresentacao.titulo;
    $('novo-texto').textContent = infoMundo.apresentacao.texto;
    abrirJanela(novoBloco);
    exemplo = mostrarExemplo($('novo-exemplo'), infoMundo.apresentacao.exemplo);
    Blockly.common.setMainWorkspace(workspace);
  }

  // ------------------------------------------------------------- primeira fala do Bit
  if (comSolucao) falar('Esta é uma solução pronta. Aperte "▶ Começar" para ver.');
  else if (estrelasDe(nivel.id) === 3) falar('Você já fez esta fase com ★★★. Quer jogar de novo?');
  else falar(nivel.id === '1-1' ? 'Oi! Eu sou o Bit. Me leve até a estrela!' : 'Vamos lá! Me leve até a estrela.');
}

iniciar();
