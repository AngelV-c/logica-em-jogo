// Interpretador do jogo.
//
// 1. lerPrograma(workspace) percorre os blocos do Blockly e monta uma arvore simples.
// 2. executar(programa, nivel) simula o robo e devolve a lista de passos e o resultado.
//
// Nao depende do navegador: o teste tests/solucoes.test.mjs usa estas mesmas funcoes.
// Cada bloco executado conta como um passo (inclusive cada volta de repeticao e cada
// teste de condicao). Com mais de LIMITE_PASSOS passos, a execucao para: assim um
// laco sem fim nunca trava o jogo.

export const LIMITE_PASSOS = 500;

// Direcoes: 0 norte, 1 leste, 2 sul, 3 oeste. Y cresce para baixo.
const DX = [0, 1, 0, -1];
const DY = [-1, 0, 1, 0];
const GIRO = { frente: 0, direita: 1, esquerda: 3 };

export function lerPrograma(workspace) {
  const funcoes = new Map();

  // Contagem igual a do Blockly (opcao maxBlocks): todos os blocos da area, menos o
  // "ao comecar". Blocos soltos tambem contam, assim o limite e o contador combinam.
  const blocos = workspace.getAllBlocks(false).filter((b) => b.type !== 'inicio' && !b.isShadow());
  const totalBlocos = blocos.length;
  const tipos = new Set(blocos.map((b) => b.type));

  function lerSequencia(primeiro) {
    const lista = [];
    for (let bloco = primeiro; bloco; bloco = bloco.getNextBlock()) {
      if (!bloco.isEnabled()) continue;
      const no = lerBloco(bloco);
      if (no) lista.push(no);
    }
    return lista;
  }

  function lerBloco(bloco) {
    const id = bloco.id;
    const corpo = (entrada) => lerSequencia(bloco.getInputTargetBlock(entrada));
    let no = null;
    switch (bloco.type) {
      case 'andar':
        no = { tipo: 'andar', id };
        break;
      case 'virar_esquerda':
        no = { tipo: 'virar', lado: 'esquerda', id };
        break;
      case 'virar_direita':
        no = { tipo: 'virar', lado: 'direita', id };
        break;
      case 'repita':
        no = { tipo: 'repita', vezes: Number(bloco.getFieldValue('VEZES')), corpo: corpo('FACA'), id };
        break;
      case 'se':
        no = { tipo: 'se', lado: bloco.getFieldValue('LADO'), corpo: corpo('FACA'), senao: [], id };
        break;
      case 'se_senao':
        no = { tipo: 'se', lado: bloco.getFieldValue('LADO'), corpo: corpo('FACA'), senao: corpo('SENAO'), id };
        break;
      case 'repita_ate':
        no = { tipo: 'ate', corpo: corpo('FACA'), id };
        break;
      case 'procedures_callnoreturn':
        no = { tipo: 'chamar', nome: bloco.getProcedureCall?.() ?? bloco.getFieldValue('NAME'), id };
        break;
      default:
        return null; // bloco que o jogo nao conhece: ignorado
    }
    return no;
  }

  const topo = workspace.getTopBlocks(true);
  for (const bloco of topo) {
    if (bloco.type !== 'procedures_defnoreturn' || !bloco.isEnabled()) continue;
    funcoes.set(bloco.getFieldValue('NAME'), {
      id: bloco.id,
      corpo: lerSequencia(bloco.getInputTargetBlock('STACK')),
    });
  }

  const inicio = topo.find((bloco) => bloco.type === 'inicio');
  const principal = inicio ? lerSequencia(inicio.getNextBlock()) : [];
  // Blocos soltos: fora do "ao comecar" e fora das funcoes. Eles nao rodam.
  const soltos = topo.filter((b) => b.type !== 'inicio' && b.type !== 'procedures_defnoreturn').length;

  return { principal, funcoes, totalBlocos, tipos, soltos };
}

export function executar(programa, nivel) {
  const estado = { x: nivel.inicio.x, y: nivel.inicio.y, direcao: nivel.inicio.direcao };
  const passos = [];
  let fim = null;

  const livre = (x, y) =>
    x >= 0 && y >= 0 && x < nivel.largura && y < nivel.altura && !nivel.paredes.has(`${x},${y}`);
  const naEstrela = () => estado.x === nivel.objetivo.x && estado.y === nivel.objetivo.y;

  // Registra um passo. Devolve false se o limite foi atingido (e encerra a execucao).
  function registrar(id, acao, extra = {}) {
    if (passos.length >= LIMITE_PASSOS) {
      fim = { sucesso: false, motivo: 'limite' };
      return false;
    }
    passos.push({ id, acao, x: estado.x, y: estado.y, direcao: estado.direcao, ...extra });
    return true;
  }

  function caminhoLivre(lado) {
    const d = (estado.direcao + GIRO[lado]) % 4;
    return livre(estado.x + DX[d], estado.y + DY[d]);
  }

  function rodar(lista) {
    for (const no of lista) {
      if (fim) return;
      rodarNo(no);
    }
  }

  function rodarNo(no) {
    switch (no.tipo) {
      case 'andar': {
        const x = estado.x + DX[estado.direcao];
        const y = estado.y + DY[estado.direcao];
        if (!livre(x, y)) {
          if (registrar(no.id, 'bater', { alvo: { x, y } })) fim = { sucesso: false, motivo: 'parede' };
          return;
        }
        estado.x = x;
        estado.y = y;
        if (registrar(no.id, 'andar') && naEstrela()) fim = { sucesso: true, motivo: 'chegou' };
        return;
      }
      case 'virar':
        estado.direcao = (estado.direcao + (no.lado === 'direita' ? 1 : 3)) % 4;
        registrar(no.id, 'virar');
        return;
      case 'repita':
        for (let volta = 1; volta <= no.vezes && !fim; volta += 1) {
          if (!registrar(no.id, 'repetir', { volta })) return;
          rodar(no.corpo);
        }
        return;
      case 'se': {
        const livreAgora = caminhoLivre(no.lado);
        const d = (estado.direcao + GIRO[no.lado]) % 4;
        const alvo = { x: estado.x + DX[d], y: estado.y + DY[d] };
        if (!registrar(no.id, 'testar', { resposta: livreAgora, lado: no.lado, alvo })) return;
        rodar(livreAgora ? no.corpo : no.senao);
        return;
      }
      case 'ate':
        while (!fim && !naEstrela()) {
          if (!registrar(no.id, 'repetir')) return;
          rodar(no.corpo);
        }
        return;
      case 'chamar': {
        if (!registrar(no.id, 'chamar')) return;
        const funcao = programa.funcoes.get(no.nome);
        if (!funcao) {
          fim = { sucesso: false, motivo: 'sem_funcao' };
          return;
        }
        rodar(funcao.corpo);
        return;
      }
      default:
        throw new Error(`Tipo de bloco desconhecido: ${no.tipo}`);
    }
  }

  rodar(programa.principal);
  if (!fim) fim = { sucesso: false, motivo: passos.length === 0 ? 'vazio' : 'parou' };

  return { passos, ...fim, final: { ...estado } };
}
