// Teste do progresso guardado no navegador (src/progresso.js), com um localStorage falso.
import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';

class ArmazenamentoFalso {
  constructor() {
    this.dados = new Map();
    this.bloqueado = false;
  }
  verificar() {
    if (this.bloqueado) throw new Error('armazenamento bloqueado');
  }
  getItem(chave) {
    this.verificar();
    return this.dados.has(chave) ? this.dados.get(chave) : null;
  }
  setItem(chave, valor) {
    this.verificar();
    this.dados.set(chave, String(valor));
  }
  removeItem(chave) {
    this.verificar();
    this.dados.delete(chave);
  }
}

const armazenamento = new ArmazenamentoFalso();
globalThis.localStorage = armazenamento;
const p = await import('../src/progresso.js');

beforeEach(() => {
  armazenamento.dados.clear();
  armazenamento.bloqueado = false;
});

test('estrelas pela quantidade de blocos', () => {
  assert.equal(p.calcularEstrelas(3, 3), 3);
  assert.equal(p.calcularEstrelas(2, 3), 3);
  assert.equal(p.calcularEstrelas(5, 3), 2);
  assert.equal(p.calcularEstrelas(6, 3), 1);
});

test('guarda sempre o melhor resultado', () => {
  assert.equal(p.estrelasDe('1-1'), 0);
  assert.equal(p.registrarEstrelas('1-1', 2), 2);
  assert.equal(p.registrarEstrelas('1-1', 1), 2);
  assert.equal(p.registrarEstrelas('1-1', 3), 3);
  assert.equal(p.estrelasDe('1-1'), 3);
});

test('guarda e devolve o programa da fase', () => {
  const programa = { blocks: { languageVersion: 0, blocks: [{ type: 'inicio' }] } };
  p.salvarPrograma('2-1', programa);
  assert.deepEqual(p.programaSalvo('2-1'), programa);
  assert.equal(p.programaSalvo('2-2'), null);
});

test('apagar tudo limpa estrelas e programas', () => {
  p.registrarEstrelas('1-1', 3);
  p.salvarPrograma('1-1', { blocks: {} });
  assert.equal(p.apagarTudo(), true);
  assert.equal(p.estrelasDe('1-1'), 0);
  assert.equal(p.programaSalvo('1-1'), null);
});

test('dados estragados ou fora do esperado são ignorados', () => {
  armazenamento.setItem('logica-em-jogo:v1', '{isto não é json');
  assert.equal(p.estrelasDe('1-1'), 0);
  armazenamento.setItem('logica-em-jogo:v1', JSON.stringify({ estrelas: { '1-1': 99, '1-2': 'x', '1-3': 2 } }));
  assert.equal(p.estrelasDe('1-1'), 0);
  assert.equal(p.estrelasDe('1-2'), 0);
  assert.equal(p.estrelasDe('1-3'), 2);
});

test('com o armazenamento bloqueado, nada quebra', () => {
  armazenamento.bloqueado = true;
  assert.equal(p.estrelasDe('1-1'), 0);
  assert.equal(p.registrarEstrelas('1-1', 3), 3);
  assert.equal(p.programaSalvo('1-1'), null);
  assert.doesNotThrow(() => p.salvarPrograma('1-1', {}));
  assert.equal(p.apagarTudo(), false);
});

// --------------------------------------------------------------------------
// Medalhas, cores do robo, avisos vistos e preferencias.

const r = await import('../src/recompensas.js');
const { NIVEIS, buscarNivel } = await import('../src/niveis.js');

test('preferências guardam e conferem o tipo', () => {
  assert.equal(p.preferencia('som', true), true);
  p.guardarPreferencia('som', false);
  assert.equal(p.preferencia('som', true), false);
  p.guardarPreferencia('velocidade', 'rapido');
  assert.equal(p.preferencia('velocidade', 500), 500, 'tipo errado volta para o padrão');
});

test('avisos já vistos', () => {
  assert.equal(p.jaViu('apresentacao-mundo-2'), false);
  p.marcarVisto('apresentacao-mundo-2');
  assert.equal(p.jaViu('apresentacao-mundo-2'), true);
});

test('medalhas da primeira vitória', () => {
  const nivel = buscarNivel(1, 1);
  p.registrarEstrelas(nivel.id, 3);
  const novas = r.medalhasDaVitoria({ nivel, estrelas: 3, usouDica: false, errosAntes: 0 }).map((m) => m.id);
  assert.deepEqual(novas.sort(), ['capricho', 'de-primeira', 'primeira']);
  // Na segunda vez, nada é novo.
  assert.deepEqual(r.medalhasDaVitoria({ nivel, estrelas: 3, usouDica: false, errosAntes: 0 }), []);
});

test('medalha de persistência e de mundo completo', () => {
  for (const fase of [1, 2, 3]) p.registrarEstrelas(`2-${fase}`, 2);
  const ultimo = buscarNivel(2, 4);
  p.registrarEstrelas(ultimo.id, 1);
  const novas = r.medalhasDaVitoria({ nivel: ultimo, estrelas: 1, usouDica: true, errosAntes: 3 }).map((m) => m.id);
  assert.ok(novas.includes('persistente'));
  assert.ok(novas.includes('curioso'));
  assert.ok(novas.includes('mundo-2'));
  assert.ok(!novas.includes('colecionador'));
});

test('cores do robô liberadas pelas estrelas', () => {
  assert.equal(r.corDoRobo().id, 'azul');
  p.guardarPreferencia('corRobo', 'verde');
  assert.equal(r.corDoRobo().id, 'azul', 'verde ainda não foi liberado');
  for (const id of ['1-1', '1-2']) p.registrarEstrelas(id, 3);
  assert.equal(r.estrelasTotais(), 6);
  assert.equal(r.corDoRobo().id, 'verde');
  assert.deepEqual(r.coresNovas(3, 6).map((c) => c.id), ['verde']);
});

test('próxima fase para jogar segue a ordem do jogo', () => {
  assert.equal(r.proximaFaseParaJogar().id, '1-1');
  p.registrarEstrelas('1-1', 1);
  assert.equal(r.proximaFaseParaJogar().id, '1-2');
  for (const n of NIVEIS) p.registrarEstrelas(n.id, 3);
  assert.equal(r.proximaFaseParaJogar(), null);
  assert.ok(r.medalhasDaVitoria({ nivel: buscarNivel(6, 4), estrelas: 3, usouDica: true, errosAntes: 0 }).some((m) => m.id === 'campeao'));
});

test('com o armazenamento bloqueado, a mesma medalha não se repete na página', () => {
  armazenamento.bloqueado = true;
  assert.equal(p.ganharMedalha('detetive-teste'), true);
  assert.equal(p.ganharMedalha('detetive-teste'), false);
});
