import { carregarEstilo } from '../base.js';
import { imagem, rota } from '../../js/caminhos.js';
import { escaparHtml, formatarPreco } from '../../js/formatar.js';

carregarEstilo(new URL('./fs-card-produto.css', import.meta.url));

// Card de produto (Home, Semelhantes e Lista Produtos do adm).
// Uso: <fs-card-produto nome="..." imagem="produto-vara.png" estoque="20" preco="1999.99"
//        preco-antigo="2199.99" href="Pages/Cliente/produto.html?id=1" inativo></fs-card-produto>
// O href é escrito a partir da raiz do projeto.
// "inativo" deixa o card apagado (produto desativado ou sem estoque).
class FsCardProduto extends HTMLElement {
    connectedCallback() {
        const nome = escaparHtml(this.getAttribute('nome'));
        const preco = Number(this.getAttribute('preco'));
        const precoAntigo = Number(this.getAttribute('preco-antigo'));
        const estoque = Number(this.getAttribute('estoque'));
        const inativo = this.hasAttribute('inativo');

        this.innerHTML = `
            <a class="fs-card-produto${inativo ? ' fs-card-produto--inativo' : ''}" href="${escaparHtml(rota(this.getAttribute('href') ?? ''))}">
                <img class="fs-card-produto__imagem" src="${imagem(this.getAttribute('imagem'))}" alt="${nome}">
                <span class="fs-card-produto__nome">${nome}</span>
                <span class="fs-card-produto__rodape">
                    <span class="fs-card-produto__estoque">${estoque > 0 ? `${estoque} un` : 'sem estoque'}</span>
                    ${precoAntigo > preco ? `<span class="preco-antigo">${formatarPreco(precoAntigo)}</span>` : ''}
                    <span class="fs-card-produto__preco">${formatarPreco(preco)}</span>
                </span>
            </a>`;
    }
}

customElements.define('fs-card-produto', FsCardProduto);
