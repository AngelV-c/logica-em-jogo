// Sons curtos gerados pelo proprio navegador (Web Audio), sem baixar arquivos.
// O som pode ser desligado pelo botao da pagina; a escolha fica guardada no navegador.
import { guardarPreferencia, preferencia } from './progresso.js';

let contexto = null;

function audio() {
  if (contexto) return contexto;
  const Classe = globalThis.AudioContext ?? globalThis.webkitAudioContext;
  if (!Classe) return null;
  try {
    contexto = new Classe();
  } catch {
    contexto = null;
  }
  return contexto;
}

export function somLigado() {
  return preferencia('som', true);
}

export function ligarSom(ligado) {
  guardarPreferencia('som', ligado);
}

// Toca uma sequencia de notas: [frequencia em Hz, duracao em s, forma da onda].
function tocarNotas(notas, volume = 0.12) {
  if (!somLigado()) return;
  const ctx = audio();
  if (!ctx) return;
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  let tempo = ctx.currentTime + 0.01;
  for (const [frequencia, duracao, onda = 'triangle'] of notas) {
    if (frequencia > 0) {
      const oscilador = ctx.createOscillator();
      const ganho = ctx.createGain();
      oscilador.type = onda;
      oscilador.frequency.value = frequencia;
      ganho.gain.setValueAtTime(volume, tempo);
      ganho.gain.exponentialRampToValueAtTime(0.0001, tempo + duracao);
      oscilador.connect(ganho).connect(ctx.destination);
      oscilador.start(tempo);
      oscilador.stop(tempo + duracao + 0.02);
    }
    tempo += duracao;
  }
}

const SONS = {
  parede: () => tocarNotas([[180, 0.12, 'square'], [140, 0.18, 'square']], 0.06),
  parou: () => tocarNotas([[392, 0.14], [330, 0.22]]),
  vitoria: () => tocarNotas([[523, 0.12], [659, 0.12], [784, 0.12], [1047, 0.3]]),
  estrela: () => tocarNotas([[880, 0.08], [1175, 0.12]], 0.08),
  medalha: () => tocarNotas([[784, 0.1], [988, 0.1], [1175, 0.1], [1568, 0.28]]),
  dica: () => tocarNotas([[740, 0.08], [880, 0.1]], 0.06),
};

export function tocar(nome) {
  try {
    SONS[nome]?.();
  } catch {
    // sem som: o jogo continua normalmente
  }
}
