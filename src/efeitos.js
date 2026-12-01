// Efeitos visuais de comemoracao (confete) e avisos rapidos (medalha nova).
// Respeitam a opcao do sistema "reduzir movimento".

export function reduzirMovimento() {
  return globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

const CORES_CONFETE = ['#FFC107', '#1565C0', '#2E7D32', '#AD1457', '#6A1B9A', '#F57C00'];

// Joga confete sobre a pagina por uns 2 segundos.
export function confete(quantidade = 60) {
  if (reduzirMovimento()) return;
  const camada = document.createElement('div');
  camada.className = 'confete';
  camada.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < quantidade; i += 1) {
    const peca = document.createElement('span');
    // Distribuicao previsivel (sem aleatorio): espalha pelas posicoes e atrasos.
    const x = (i * 37) % 100;
    peca.style.left = `${x}%`;
    peca.style.background = CORES_CONFETE[i % CORES_CONFETE.length];
    peca.style.animationDelay = `${(i % 12) * 60}ms`;
    peca.style.animationDuration = `${1400 + ((i * 53) % 900)}ms`;
    peca.style.setProperty('--giro', `${(i % 2 ? 1 : -1) * (180 + ((i * 29) % 360))}deg`);
    camada.appendChild(peca);
  }
  document.body.appendChild(camada);
  setTimeout(() => camada.remove(), 2600);
}

// Aviso que aparece no canto por alguns segundos (ex.: medalha nova). Fila simples.
const fila = [];
let mostrando = false;

export function avisoRapido(html, duracao = 3800) {
  fila.push({ html, duracao });
  if (!mostrando) proximoAviso();
}

function proximoAviso() {
  const item = fila.shift();
  if (!item) {
    mostrando = false;
    return;
  }
  mostrando = true;
  let caixa = document.getElementById('aviso-rapido');
  if (!caixa) {
    caixa = document.createElement('div');
    caixa.id = 'aviso-rapido';
    caixa.className = 'aviso-rapido';
    caixa.setAttribute('role', 'status');
    caixa.setAttribute('aria-live', 'polite');
    document.body.appendChild(caixa);
  }
  caixa.innerHTML = item.html;
  caixa.classList.add('visivel');
  setTimeout(() => {
    caixa.classList.remove('visivel');
    setTimeout(proximoAviso, 350);
  }, item.duracao);
}
