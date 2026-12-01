// Pagina inicial: monta o mapa dos 6 mundos a partir dos dados dos niveis.
import { MUNDOS, niveisDoMundo } from './niveis.js';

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
  if (disponivel) cartao.href = `jogar.html?mundo=${mundo.numero}&fase=1`;

  cartao.append(
    criar('span', 'numero', `Mundo ${mundo.numero}`),
    criar('span', 'nome', mundo.nome),
    criar('span', 'descricao', mundo.descricao),
  );
  if (!disponivel) cartao.append(criar('span', 'em-breve', 'Em breve'));
  item.append(cartao);
  return item;
}

document.getElementById('mapa').replaceChildren(...MUNDOS.map(cartaoDoMundo));
