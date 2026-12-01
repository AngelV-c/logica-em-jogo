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
