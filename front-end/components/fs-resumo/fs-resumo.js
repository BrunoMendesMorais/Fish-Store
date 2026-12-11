import { carregarEstilo } from '../base.js';
import { escaparHtml, formatarPreco } from '../../js/formatar.js';

carregarEstilo(new URL('./fs-resumo.css', import.meta.url));

// Caixa de resumo de valores (Carrinho, Pedido compra, Visualizar compra, Detalhe Pedido).
// Uso: <fs-resumo titulo="Resumo da Compra" subtotal="10" desconto="1" total="9" botao="Finalizar Compra"></fs-resumo>
// Sem o atributo "botao" a caixa não mostra botão. Ao clicar no botão dispara o evento "fs-confirmar".
// "desabilitado" desliga o botão (ex: nenhum item selecionado).
class FsResumo extends HTMLElement {
    static get observedAttributes() {
        return ['subtotal', 'desconto', 'total', 'desabilitado'];
    }

    connectedCallback() {
        this.render();
    }

    attributeChangedCallback() {
        if (this.isConnected) {
            this.render();
        }
    }

    render() {
        const titulo = escaparHtml(this.getAttribute('titulo') ?? 'Resumo da Compra');
        const botao = this.getAttribute('botao');
        const valor = (nome) => formatarPreco(this.getAttribute(nome) ?? 0);

        this.innerHTML = `
            <section class="fs-resumo">
                <h2 class="fs-resumo__titulo">${titulo}</h2>
                <dl class="fs-resumo__valores">
                    <div><dt>Sub-total:</dt><dd>${valor('subtotal')}</dd></div>
                    <div><dt>Desconto:</dt><dd>${valor('desconto')}</dd></div>
                    <div class="fs-resumo__total"><dt>Total:</dt><dd>${valor('total')}</dd></div>
                </dl>
                ${botao ? `<button class="botao botao--preto fs-resumo__botao" type="button"
                    ${this.hasAttribute('desabilitado') ? 'disabled' : ''}>${escaparHtml(botao)}</button>` : ''}
            </section>`;

        this.querySelector('button')?.addEventListener('click', () => {
            this.dispatchEvent(new CustomEvent('fs-confirmar', { bubbles: true }));
        });
    }
}

customElements.define('fs-resumo', FsResumo);
