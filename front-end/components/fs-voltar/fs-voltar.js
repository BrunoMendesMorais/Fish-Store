import { carregarEstilo } from '../base.js';
import { rota, icone } from '../../js/caminhos.js';

carregarEstilo(new URL('./fs-voltar.css', import.meta.url));

// Seta de voltar.
// Uso: <fs-voltar></fs-voltar>                          -> volta para a página anterior
//      <fs-voltar href="index.html"></fs-voltar>        -> vai para uma página fixa (caminho a partir da raiz)
class FsVoltar extends HTMLElement {
    connectedCallback() {
        const destino = this.getAttribute('href');
        this.innerHTML = `
            <a class="fs-voltar" href="${destino ? rota(destino) : '#'}" aria-label="Voltar">
                <img src="${icone('voltar.svg')}" alt="">
            </a>`;

        if (!destino) {
            this.querySelector('a').addEventListener('click', (evento) => {
                evento.preventDefault();
                history.back();
            });
        }
    }
}

customElements.define('fs-voltar', FsVoltar);
