import { carregarEstilo } from '../base.js';
import { icone, rota } from '../../js/caminhos.js';
import { escaparHtml } from '../../js/formatar.js';

carregarEstilo(new URL('./fs-endereco.css', import.meta.url));

// Linha com o endereço de entrega (Pedido compra, Visualizar compra, Detalhe Pedido).
// Uso: <fs-endereco uf="RJ" cidade="..." bairro="..." logradouro="..." numero="..."
//        alterar="Pages/Cliente/confirma-endereco.html"></fs-endereco>
// Com o atributo "alterar" aparece o link "alterar local de entrega".
class FsEndereco extends HTMLElement {
    connectedCallback() {
        const campo = (nome) => escaparHtml(this.getAttribute(nome) ?? '');
        const alterar = this.getAttribute('alterar');

        this.innerHTML = `
            <div class="fs-endereco">
                <p class="fs-endereco__linha">
                    <img src="${icone('localizacao.png')}" alt="Endereço de entrega">
                    <span>${campo('uf')} | <strong>${campo('cidade')}</strong> | <strong>${campo('bairro')}</strong> |
                    <strong>${campo('logradouro')} ${campo('numero')}</strong></span>
                </p>
                ${alterar ? `
                <a class="fs-endereco__alterar" href="${rota(alterar)}">
                    <img src="${icone('editar.png')}" alt=""> alterar local de entrega
                </a>` : ''}
            </div>`;
    }
}

customElements.define('fs-endereco', FsEndereco);
