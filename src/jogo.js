// Pagina de jogo: le o mundo e a fase da URL e monta a area de blocos.
// Grade, robo e execucao passo a passo chegam na Fase 1 do plano.
import { BLOCOS_DO_MUNDO, caixaDeFerramentas, registrarBlocos } from './blocos.js';

const Blockly = globalThis.Blockly;

function lerNumero(parametros, nome, minimo, maximo) {
  const valor = Number.parseInt(parametros.get(nome) ?? '', 10);
  if (Number.isNaN(valor)) return minimo;
  return Math.min(Math.max(valor, minimo), maximo);
}

const tema = Blockly.Theme.defineTheme('logicaEmJogo', {
  name: 'logicaEmJogo',
  base: Blockly.Themes.Classic,
  // Tamanho em pontos: 14pt fica perto de 19 px, acima do minimo de 18 px.
  fontStyle: { family: 'system-ui, "Segoe UI", Roboto, sans-serif', weight: 'bold', size: 14 },
});

function iniciar() {
  const parametros = new URLSearchParams(window.location.search);
  const mundo = lerNumero(parametros, 'mundo', 1, 6);
  const fase = lerNumero(parametros, 'fase', 1, 4);

  document.getElementById('titulo-fase').textContent = `Mundo ${mundo} · Fase ${fase}`;

  const tipos = BLOCOS_DO_MUNDO[mundo];
  const area = document.getElementById('area-blocos');
  if (!tipos) {
    area.hidden = true;
    document.getElementById('instrucao').hidden = true;
    document.getElementById('aviso').hidden = false;
    return;
  }

  registrarBlocos();
  Blockly.inject(area, {
    toolbox: caixaDeFerramentas(tipos),
    media: 'vendor/blockly/media/',
    renderer: 'zelos',
    theme: tema,
    trashcan: true,
    sounds: true,
    move: { scrollbars: true, drag: true, wheel: true },
    zoom: { controls: true, wheel: false, startScale: 1.0, minScale: 0.6, maxScale: 2 },
    grid: { spacing: 32, length: 3, colour: '#d0d7de', snap: true },
  });
}

iniciar();
