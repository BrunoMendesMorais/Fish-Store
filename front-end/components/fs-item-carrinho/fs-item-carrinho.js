import { carregarEstilo } from '../base.js';
import { icone, imagem, rota } from '../../js/caminhos.js';
import { escaparHtml, formatarPreco } from '../../js/formatar.js';

carregarEstilo(new URL('./fs-item-carrinho.css', import.meta.url));

// Linha de produto dentro da caixa "Produtos".
// Uso: <fs-item-carrinho nome="..." imagem="produto-vara.png" preco="1999.99" preco-antigo="2199.99"
//        quantidade="1" estoque="20" href="Pages/Cliente/produto.html?id=1" modo="selecionavel" selecionado>
//      </fs-item-carrinho>
// modo:
//   "editavel"     -> lixeira e botões - / + (Pedido compra)
//   "selecionavel" -> igual ao editável, com marcação de selecionado (Carrinho)
//   "leitura"      -> só mostra a quantidade, ex: "2un" (Visualizar compra, Detalhe Pedido)
// "indisponivel" -> produto inativo ou sem estoque: fica apagado e só pode ser removido (RN10 / RN19).
// Eventos: "fs-quantidade" { quantidade }, "fs-remover", "fs-selecionar" { selecionado }.
class FsItemCarrinho extends HTMLElement {
    static get observedAttributes() {
        return ['quantidade', 'selecionado', 'indisponivel'];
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
        const nome = escaparHtml(this.getAttribute('nome'));
        const modo = this.getAttribute('modo') ?? 'editavel';
        const quantidade = Number(this.getAttribute('quantidade') ?? 1);
        const preco = Number(this.getAttribute('preco'));
        const precoAntigo = Number(this.getAttribute('preco-antigo'));
        const indisponivel = this.hasAttribute('indisponivel');
        const selecionado = this.hasAttribute('selecionado') && !indisponivel;
        const leitura = modo === 'leitura';

        const classes = ['fs-item'];
        if (modo === 'selecionavel' && selecionado) classes.push('fs-item--selecionado');
        if ((modo === 'selecionavel' && !selecionado) || indisponivel) classes.push('fs-item--apagado');

        const marcador = modo === 'selecionavel' && !indisponivel ? `
            <button class="fs-item__marcar" type="button" aria-pressed="${selecionado}"
                aria-label="${selecionado ? 'Desmarcar' : 'Selecionar'} ${nome}">
                ${selecionado ? `<img src="${icone('sucesso.png')}" alt="">` : ''}
            </button>` : '';

        const lixeira = leitura ? '' : `
            <button class="botao-icone fs-item__remover" type="button" aria-label="Remover ${nome}">
                <img src="${icone('lixeira.png')}" alt="">
            </button>`;

        let rodape;
        if (leitura) {
            rodape = `<span class="fs-item__quantidade-texto">${quantidade}un</span>`;
        } else if (indisponivel) {
            rodape = '<span class="fs-item__aviso">indisponível</span>';
        } else {
            rodape = `
                <div class="fs-item__contador">
                    <button type="button" data-passo="-1" aria-label="Diminuir quantidade">-</button>
                    <output aria-label="Quantidade">${quantidade}</output>
                    <button type="button" data-passo="1" aria-label="Aumentar quantidade">+</button>
                </div>`;
        }

        this.innerHTML = `
            <article class="${classes.join(' ')}">
                <img class="fs-item__imagem" src="${imagem(this.getAttribute('imagem'))}" alt="">
                <div class="fs-item__info">
                    <h3 class="fs-item__nome">${nome}</h3>
                    ${precoAntigo > preco ? `<span class="preco-antigo">${formatarPreco(precoAntigo)}</span>` : ''}
                    <span class="fs-item__preco">${formatarPreco(preco)}</span>
                    <a class="botao-pilula fs-item__ver" href="${rota(this.getAttribute('href') ?? '')}">Ver produto</a>
                </div>
                <div class="fs-item__acoes">${marcador}${lixeira}</div>
                <div class="fs-item__rodape">${rodape}</div>
            </article>`;

        this.querySelector('.fs-item__marcar')?.addEventListener('click', () => {
            this.toggleAttribute('selecionado');
            this.avisar('fs-selecionar', { selecionado: this.hasAttribute('selecionado') });
        });

        this.querySelector('.fs-item__remover')?.addEventListener('click', () => {
            this.avisar('fs-remover');
        });

        this.querySelectorAll('[data-passo]').forEach((botao) => {
            botao.addEventListener('click', () => this.mudarQuantidade(Number(botao.dataset.passo)));
        });
    }

    // A quantidade fica entre 1 e o estoque disponível (RN14)
    mudarQuantidade(passo) {
        const atual = Number(this.getAttribute('quantidade') ?? 1);
        const estoque = Number(this.getAttribute('estoque') ?? Infinity);
        const nova = Math.min(Math.max(atual + passo, 1), estoque);
        if (nova !== atual) {
            this.setAttribute('quantidade', nova);
            this.avisar('fs-quantidade', { quantidade: nova });
        }
    }

    avisar(evento, detail = {}) {
        this.dispatchEvent(new CustomEvent(evento, { bubbles: true, detail }));
    }
}

customElements.define('fs-item-carrinho', FsItemCarrinho);
