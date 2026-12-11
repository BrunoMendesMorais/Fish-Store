import { carregarEstilo } from '../base.js';
import { imagem, rota } from '../../js/caminhos.js';
import { escaparHtml, formatarPreco } from '../../js/formatar.js';

carregarEstilo(new URL('./fs-card-pedido.css', import.meta.url));

// Card de um pedido (Histórico do cliente e Lista Pedidos do adm).
// Uso: <fs-card-pedido imagem="produto-vara.png" status="Entregue" entrega="12/09/2026" valor="1999.99"
//        descricao="vara de pesca | 2un" cliente="Fulano" href="Pages/Cliente/visualizar-compra.html?id=1" adm>
//      </fs-card-pedido>
// "adm" mostra o nome do cliente e pinta o fundo conforme o status (amarelo em aberto, vermelho cancelado).
class FsCardPedido extends HTMLElement {
    connectedCallback() {
        const adm = this.hasAttribute('adm');
        const status = escaparHtml(this.getAttribute('status'));
        const entrega = this.getAttribute('entrega');
        const cliente = this.getAttribute('cliente');

        const linhaEntrega = entrega
            ? `Chegou no dia ${escaparHtml(entrega)}`
            : 'Aguardando entrega';

        this.innerHTML = `
            <article class="fs-card-pedido${adm ? ' fs-card-pedido--adm' : ''}" data-fundo="${status}">
                <img class="fs-card-pedido__imagem" src="${imagem(this.getAttribute('imagem'))}" alt="">
                <div class="fs-card-pedido__info">
                    <span class="fs-card-pedido__status" data-status="${status}">${status}</span>
                    <span>${adm ? `Cliente: ${escaparHtml(cliente)}` : linhaEntrega}</span>
                    <span>Valor ${formatarPreco(this.getAttribute('valor') ?? 0)}</span>
                    <span class="fs-card-pedido__descricao">${escaparHtml(this.getAttribute('descricao'))}</span>
                </div>
                <a class="fs-card-pedido__ver" href="${rota(this.getAttribute('href') ?? '')}">Ver Compra</a>
            </article>`;
    }
}

customElements.define('fs-card-pedido', FsCardPedido);
