import { carregarEstilo } from '../base.js';
import { icone, imagem } from '../../js/caminhos.js';

carregarEstilo(new URL('./fs-footer.css', import.meta.url));

const integrantes = [
    'Bruno Mendes',
    'Claudionor Cosme',
    'Marcelo Henrique',
    'Guilherme Brito',
    'Lucas Rafael',
    'Raul Estevam'
];

// Rodapé com a frase da loja e os integrantes do grupo.
// Uso: <fs-footer></fs-footer>
class FsFooter extends HTMLElement {
    connectedCallback() {
        const lista = integrantes
            .map((nome) => `
                <li class="fs-footer__integrante">
                    <img src="${icone('github.png')}" alt="">
                    <span>${nome}</span>
                </li>`)
            .join('');

        this.innerHTML = `
            <footer class="fs-footer">
                <div class="fs-footer__conteudo">
                    <img class="fs-footer__logo" src="${imagem('logo.png')}" alt="Fish Store">
                    <p class="fs-footer__frase">“Pesque bons momentos. O equipamento é por nossa conta.”</p>
                    <ul class="fs-footer__integrantes" aria-label="Integrantes do grupo">${lista}</ul>
                </div>
            </footer>`;
    }
}

customElements.define('fs-footer', FsFooter);
