import { carregarEstilo } from '../base.js';
import { rota, icone, imagem } from '../../js/caminhos.js';

carregarEstilo(new URL('./fs-header.css', import.meta.url));

// Cabeçalho do site.
// Uso: <fs-header></fs-header>                  -> versão do cliente (carrinho, histórico, perfil)
//      <fs-header tipo="adm" ativo="pedidos">   -> versão do administrador (menu Home, Pedidos, Produtos)
class FsHeader extends HTMLElement {
    connectedCallback() {
        const adm = this.getAttribute('tipo') === 'adm';
        const ativo = this.getAttribute('ativo');

        const menuAdm = `
            <nav class="fs-header__menu" aria-label="Menu do administrador">
                ${this.link('home', 'Home', 'Pages/adm/home.html', ativo)}
                ${this.link('pedidos', 'Pedidos', 'Pages/adm/pedidos.html', ativo)}
                ${this.link('produtos', 'Produtos', 'Pages/adm/produtos.html', ativo)}
            </nav>`;

        const iconesCliente = `
            <a class="fs-header__icone" href="${rota('Pages/Cliente/carrinho.html')}" title="Carrinho">
                <img src="${icone('carrinho.png')}" alt="Carrinho">
            </a>
            <a class="fs-header__icone" href="${rota('Pages/Cliente/historico.html')}" title="Histórico de compras">
                <img src="${icone('historico.png')}" alt="Histórico de compras">
            </a>`;

        const perfil = adm ? 'Pages/Cliente/login.html' : 'Pages/Cliente/perfil.html';

        this.innerHTML = `
            <header class="fs-header">
                <div class="fs-header__conteudo">
                    <a class="fs-header__marca" href="${rota(adm ? 'Pages/adm/home.html' : 'index.html')}">
                        <img class="fs-header__logo" src="${imagem('logo.png')}" alt="">
                        <span class="fs-header__nome">Fish Store</span>
                    </a>
                    ${adm ? menuAdm : ''}
                    <div class="fs-header__acoes">
                        ${adm ? '' : iconesCliente}
                        <a class="fs-header__avatar" href="${rota(perfil)}" title="${adm ? 'Sair' : 'Meu perfil'}">
                            <img src="${icone('usuario.png')}" alt="${adm ? 'Sair' : 'Meu perfil'}">
                        </a>
                    </div>
                </div>
            </header>`;
    }

    link(chave, texto, caminho, ativo) {
        const atual = chave === ativo ? ' aria-current="page"' : '';
        return `<a class="fs-header__link" href="${rota(caminho)}"${atual}>${texto}</a>`;
    }
}

customElements.define('fs-header', FsHeader);
