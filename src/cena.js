// Desenho da grade, do robo e da estrela em SVG, e animacao dos passos.
// Robo e estrela sao desenhados aqui mesmo, sem imagens de terceiros.

const SVG = 'http://www.w3.org/2000/svg';
const TAM = 64; // tamanho de uma casa, em unidades do SVG

function el(nome, atributos = {}, pai = null) {
  const elemento = document.createElementNS(SVG, nome);
  for (const [chave, valor] of Object.entries(atributos)) elemento.setAttribute(chave, valor);
  if (pai) pai.appendChild(elemento);
  return elemento;
}

const centro = (n) => n * TAM + TAM / 2;

function pontosDaEstrela(raioFora, raioDentro) {
  const pontos = [];
  for (let i = 0; i < 10; i += 1) {
    const raio = i % 2 === 0 ? raioFora : raioDentro;
    const angulo = (Math.PI / 5) * i - Math.PI / 2;
    pontos.push(`${(raio * Math.cos(angulo)).toFixed(1)},${(raio * Math.sin(angulo)).toFixed(1)}`);
  }
  return pontos.join(' ');
}

// Robo desenhado virado para cima (norte), centrado em (0, 0).
// `cor` vem de src/recompensas.js (cores liberadas pelas estrelas).
export function desenharRobo(pai, cor) {
  const robo = el('g', { class: 'robo' }, pai);
  const corpo = el('g', { class: 'robo-corpo' }, robo);
  el('rect', { x: -24, y: -12, width: 8, height: 26, rx: 3, fill: '#263238' }, corpo); // roda
  el('rect', { x: 16, y: -12, width: 8, height: 26, rx: 3, fill: '#263238' }, corpo); // roda
  el('rect', { x: -17, y: -18, width: 34, height: 38, rx: 9, fill: cor.cor, stroke: cor.borda, 'stroke-width': 3, class: 'robo-pele' }, corpo);
  el('circle', { cx: -7, cy: -4, r: 6, fill: '#FFFFFF' }, corpo);
  el('circle', { cx: 7, cy: -4, r: 6, fill: '#FFFFFF' }, corpo);
  el('circle', { cx: -7, cy: -6, r: 3, fill: '#0B1F33' }, corpo);
  el('circle', { cx: 7, cy: -6, r: 3, fill: '#0B1F33' }, corpo);
  el('rect', { x: -8, y: 8, width: 16, height: 4, rx: 2, fill: '#FFFFFF', opacity: 0.8 }, corpo);
  // Seta grande na frente: mostra para onde o robo esta olhando.
  el('polygon', { points: '0,-33 -12,-19 12,-19', fill: '#FFD54F', stroke: '#5D4300', 'stroke-width': 2.5, 'stroke-linejoin': 'round' }, corpo);
  return robo;
}

export class Cena {
  constructor(svg, nivel, cor) {
    this.svg = svg;
    this.nivel = nivel;
    this.cor = cor;
    this.timers = [];
    this.desenhar();
    this.reiniciar();
  }

  desenhar() {
    const { largura, altura, paredes, objetivo } = this.nivel;
    const svg = this.svg;
    svg.replaceChildren();
    svg.setAttribute('viewBox', `0 0 ${largura * TAM} ${altura * TAM}`);

    const chao = el('g', { class: 'chao' }, svg);
    for (let y = 0; y < altura; y += 1) {
      for (let x = 0; x < largura; x += 1) {
        if (paredes.has(`${x},${y}`)) {
          el('rect', { x: x * TAM, y: y * TAM, width: TAM, height: TAM, fill: '#2F5D2A' }, chao);
          el('rect', { x: x * TAM + 6, y: y * TAM + 6, width: TAM - 12, height: TAM - 12, rx: 10, fill: '#3F7A37' }, chao);
        } else {
          el('rect', {
            x: x * TAM + 1,
            y: y * TAM + 1,
            width: TAM - 2,
            height: TAM - 2,
            rx: 6,
            fill: '#F6EFD9',
            stroke: '#D8CBA6',
            'stroke-width': 2,
          }, chao);
        }
      }
    }

    this.rastro = el('g', { class: 'rastro' }, svg);
    // Casa que o robo olhou num "se" (verde: tem caminho; vermelho: nao tem).
    this.olhar = el('rect', { class: 'casa-olhada', width: TAM - 8, height: TAM - 8, rx: 10, visibility: 'hidden' }, svg);

    this.estrela = el('g', { transform: `translate(${centro(objetivo.x)} ${centro(objetivo.y)})` }, svg);
    el('polygon', {
      class: 'estrela',
      points: pontosDaEstrela(24, 10),
      fill: '#FFC107',
      stroke: '#7A5A00',
      'stroke-width': 3,
      'stroke-linejoin': 'round',
    }, this.estrela);

    this.robo = desenharRobo(svg, this.cor);
  }

  limparTimers() {
    this.timers.forEach(clearTimeout);
    this.timers = [];
  }

  posicionar(x, y, duracao) {
    this.robo.style.transition = duracao > 0 ? `transform ${duracao}ms ease-in-out` : 'none';
    this.robo.style.transform = `translate(${x}px, ${y}px) rotate(${this.angulo}deg)`;
  }

  reiniciar() {
    this.limparTimers();
    const { inicio } = this.nivel;
    this.x = inicio.x;
    this.y = inicio.y;
    this.direcao = inicio.direcao;
    this.angulo = inicio.direcao * 90; // angulo acumulado, para girar sempre pelo lado mais curto
    this.rastro.replaceChildren();
    this.estrela.querySelector('.estrela').classList.remove('estrela-pegou');
    this.robo.classList.remove('robo-bateu');
    this.olhar.setAttribute('visibility', 'hidden');
    this.posicionar(centro(this.x), centro(this.y), 0);
    // Faz o navegador aplicar a posicao inicial agora. Sem isso, o primeiro passo
    // da proxima execucao viraria uma animacao saindo do lugar antigo.
    void this.robo.getBoundingClientRect();
  }

  // Mostra um passo do interpretador. `duracao` em milissegundos.
  mostrarPasso(passo, duracao) {
    const tempo = Math.round(duracao * 0.8);
    this.olhar.setAttribute('visibility', 'hidden');
    if (passo.acao === 'testar' && passo.alvo) {
      // Mostra a casa que o robo olhou: verde se tem caminho, vermelha se nao tem.
      this.olhar.setAttribute('x', passo.alvo.x * TAM + 4);
      this.olhar.setAttribute('y', passo.alvo.y * TAM + 4);
      this.olhar.setAttribute('class', `casa-olhada ${passo.resposta ? 'sim' : 'nao'}`);
      this.olhar.setAttribute('visibility', 'visible');
    }
    if (passo.direcao !== this.direcao) {
      const giro = (passo.direcao - this.direcao + 4) % 4;
      this.angulo += giro === 3 ? -90 : giro * 90;
      this.direcao = passo.direcao;
    }

    if (passo.acao === 'andar') {
      el('circle', { cx: centro(this.x), cy: centro(this.y), r: 7, fill: '#64B5F6' }, this.rastro);
      this.x = passo.x;
      this.y = passo.y;
    }

    if (passo.acao === 'bater') {
      // Vai um pouco na direcao da parede e volta.
      const meioX = centro(this.x) + (passo.alvo.x - this.x) * TAM * 0.3;
      const meioY = centro(this.y) + (passo.alvo.y - this.y) * TAM * 0.3;
      this.posicionar(meioX, meioY, tempo / 2);
      this.robo.classList.add('robo-bateu');
      this.timers.push(setTimeout(() => this.posicionar(centro(this.x), centro(this.y), tempo / 2), tempo / 2));
      return;
    }

    this.posicionar(centro(this.x), centro(this.y), tempo);
  }

  comemorar() {
    this.estrela.querySelector('.estrela').classList.add('estrela-pegou');
  }
}
