// Pagina inicial: monta o mapa dos 6 mundos a partir dos dados dos niveis,
// com as estrelas que a crianca ja ganhou neste navegador.
import { MUNDOS, niveisDoMundo } from './niveis.js';
import { estrelasDe } from './progresso.js';

function criar(tag, classe, texto) {
  const elemento = document.createElement(tag);
  if (classe) elemento.className = classe;
  if (texto) elemento.textContent = texto;
  return elemento;
}

function cartaoDoMundo(mundo) {
  const niveis = niveisDoMundo(mundo.numero);
  const disponivel = niveis.length > 0;
  const item = criar('li', disponivel ? 'mundo' : 'mundo bloqueado');
  const cartao = criar(disponivel ? 'a' : 'div', 'cartao');
  cartao.append(
    criar('span', 'numero', `Mundo ${mundo.numero}`),
    criar('span', 'nome', mundo.nome),
    criar('span', 'descricao', mundo.descricao),
  );
  if (disponivel) {
    // Abre a primeira fase ainda nao feita (ou a primeira, se ja fez todas).
    const proxima = niveis.find((n) => estrelasDe(n.id) === 0) ?? niveis[0];
    cartao.href = `jogar.html?mundo=${mundo.numero}&fase=${proxima.fase}`;
    const ganhas = niveis.reduce((soma, n) => soma + estrelasDe(n.id), 0);
    const total = niveis.length * 3;
    const estrelas = criar('span', 'estrelas-mundo', `★ ${ganhas} de ${total} estrelas`);
    cartao.append(estrelas);
  } else {
    cartao.append(criar('span', 'em-breve', 'Em breve'));
  }
  item.append(cartao);
  return item;
}

document.getElementById('mapa').replaceChildren(...MUNDOS.map(cartaoDoMundo));
