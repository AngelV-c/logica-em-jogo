// Teste das solucoes de referencia: cada nivel carrega a solucao num workspace do
// Blockly (sem navegador) e roda o MESMO interpretador do jogo.
// Rodar com: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as Blockly from 'blockly';

globalThis.Blockly = Blockly;
const { registrarBlocos, paraBlockly, nomeNaLista } = await import('../src/blocos.js');
const { NIVEIS, MUNDOS, prepararNivel } = await import('../src/niveis.js');
const { lerPrograma, executar, LIMITE_PASSOS } = await import('../src/interpretador.js');

registrarBlocos();

function carregar(estado) {
  const workspace = new Blockly.Workspace();
  Blockly.serialization.workspaces.load(estado, workspace);
  return workspace;
}

function rodarSolucao(nivel) {
  const workspace = carregar(paraBlockly(nivel.solucao));
  const programa = lerPrograma(workspace);
  const resultado = executar(programa, prepararNivel(nivel));
  workspace.dispose();
  return { programa, resultado };
}

test('são 24 níveis: 6 mundos com 4 fases cada', () => {
  assert.equal(NIVEIS.length, 24);
  assert.equal(MUNDOS.length, 6);
  for (const mundo of MUNDOS) {
    const fases = NIVEIS.filter((n) => n.mundo === mundo.numero).map((n) => n.fase).sort();
    assert.deepEqual(fases, [1, 2, 3, 4], `mundo ${mundo.numero} precisa das fases 1 a 4`);
  }
});

test('dados dos níveis estão completos', () => {
  const ids = new Set();
  for (const nivel of NIVEIS) {
    assert.ok(!ids.has(nivel.id), `id repetido: ${nivel.id}`);
    ids.add(nivel.id);
    assert.equal(nivel.id, `${nivel.mundo}-${nivel.fase}`);
    assert.ok(MUNDOS.some((m) => m.numero === nivel.mundo), `mundo desconhecido em ${nivel.id}`);
    for (const campo of ['titulo', 'instrucao']) {
      assert.ok(typeof nivel[campo] === 'string' && nivel[campo].length > 0, `${nivel.id} sem ${campo}`);
    }
    assert.ok(nivel.dicas.length >= 1 && nivel.dicas.length <= 3, `${nivel.id}: de 1 a 3 dicas`);
    assert.ok(Number.isInteger(nivel.maxBlocos) && nivel.maxBlocos > 0, `${nivel.id}: maxBlocos`);
    assert.doesNotThrow(() => prepararNivel(nivel), `${nivel.id}: mapa inválido`);
    for (const nome of nivel.blocos) {
      assert.ok(nome === 'funcao' || Blockly.Blocks[nome], `${nivel.id}: bloco "${nome}" não existe`);
    }
  }
});

for (const nivel of NIVEIS) {
  test(`nível ${nivel.id} (${nivel.titulo}): solução chega à estrela`, () => {
    const { programa, resultado } = rodarSolucao(nivel);
    assert.equal(resultado.motivo, 'chegou', `terminou com "${resultado.motivo}"`);
    assert.ok(resultado.sucesso);
    assert.ok(
      programa.totalBlocos <= nivel.maxBlocos,
      `usou ${programa.totalBlocos} blocos, o máximo é ${nivel.maxBlocos}`,
    );
    for (const tipo of programa.tipos) {
      assert.ok(nivel.blocos.includes(nomeNaLista(tipo)), `bloco "${tipo}" não está liberado no nível`);
    }
    // Folga grande para o limite de passos: a solução de referência nunca chega perto dele.
    assert.ok(resultado.passos.length <= LIMITE_PASSOS / 2, `${resultado.passos.length} passos`);
  });
}

// --------------------------------------------------------------------------
// Comportamento do interpretador em casos de erro.

const corredor = prepararNivel({
  id: 'teste',
  mapa: ['#####', '#R.*#', '#####'],
  direcao: 'leste',
});

function rodar(solucao, nivel = corredor) {
  const workspace = carregar(paraBlockly(solucao));
  const resultado = executar(lerPrograma(workspace), nivel);
  workspace.dispose();
  return resultado;
}

test('bater na parede é falha', () => {
  const r = rodar(['esquerda', 'andar']);
  assert.equal(r.motivo, 'parede');
  assert.equal(r.passos.at(-1).acao, 'bater');
});

test('parar antes da estrela é falha', () => {
  assert.equal(rodar(['andar']).motivo, 'parou');
});

test('programa vazio', () => {
  assert.equal(rodar([]).motivo, 'vazio');
});

test('laço sem fim para no limite de passos', () => {
  const r = rodar([{ ate: ['esquerda'] }]);
  assert.equal(r.motivo, 'limite');
  assert.equal(r.passos.length, LIMITE_PASSOS);
});

test('laço vazio também para no limite', () => {
  assert.equal(rodar([{ ate: [] }]).motivo, 'limite');
});

test('função que chama a si mesma para no limite', () => {
  const r = rodar({ funcoes: { gira: ['esquerda', { usar: 'gira' }] }, programa: [{ usar: 'gira' }] });
  assert.equal(r.motivo, 'limite');
});

test('repita conta as voltas', () => {
  const r = rodar([{ repita: 2, faca: ['andar'] }]);
  assert.equal(r.motivo, 'chegou');
  assert.deepEqual(r.passos.map((p) => p.acao), ['repetir', 'andar', 'repetir', 'andar']);
});

test('condição olha o lado certo', () => {
  // Virado para leste: a frente está livre, esquerda e direita são parede.
  assert.equal(rodar([{ se: 'frente', faca: ['andar', 'andar'] }]).motivo, 'chegou');
  assert.equal(rodar([{ se: 'esquerda', faca: ['andar'], senao: ['andar', 'andar'] }]).motivo, 'chegou');
  assert.equal(rodar([{ se: 'direita', faca: ['andar', 'andar'] }]).motivo, 'parou');
});

test('blocos soltos fora do "ao começar" não rodam, mas contam (como no limite do Blockly)', () => {
  const estado = paraBlockly(['andar']);
  estado.blocks.blocks.push({ type: 'andar', x: 300, y: 300 });
  const workspace = carregar(estado);
  const programa = lerPrograma(workspace);
  assert.equal(programa.totalBlocos, 2);
  assert.equal(programa.soltos, 1);
  assert.equal(executar(programa, corredor).motivo, 'parou');
  workspace.dispose();
});

test('bloco desativado dentro do programa não roda', () => {
  const workspace = carregar(paraBlockly(['andar', 'andar']));
  const segundo = workspace.getTopBlocks(true)[0].getNextBlock().getNextBlock();
  segundo.setDisabledReason(true, 'teste');
  assert.equal(executar(lerPrograma(workspace), corredor).motivo, 'parou');
  workspace.dispose();
});

test('"repita" usa uma lista de 2 a 20 (sem digitar)', () => {
  const workspace = carregar(paraBlockly([{ repita: 7, faca: ['andar'] }]));
  const repita = workspace.getAllBlocks(false).find((b) => b.type === 'repita');
  assert.equal(repita.getFieldValue('VEZES'), '7');
  const opcoes = repita.getField('VEZES').getOptions().map((o) => o[1]);
  assert.equal(opcoes[0], '2');
  assert.equal(opcoes.at(-1), '20');
  workspace.dispose();
});

test('bloco de usar a função diz "usar" antes do nome', () => {
  const workspace = carregar(paraBlockly({ funcoes: { pulo: ['andar'] }, programa: [{ usar: 'pulo' }] }));
  const chamada = workspace.getAllBlocks(false).find((b) => b.type === 'procedures_callnoreturn');
  assert.match(chamada.toString(), /^usar pulo/);
  workspace.dispose();
});

test('blocos novos do mundo vêm primeiro na caixa', async () => {
  const { caixaDeFerramentas } = await import('../src/blocos.js');
  const caixa = caixaDeFerramentas(['andar', 'virar_esquerda', 'repita'], [], ['repita']);
  assert.equal(caixa.contents[0].type, 'repita');
});
