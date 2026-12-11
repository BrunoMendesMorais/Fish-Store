import { carregarEstilo } from '../base.js';
import { icone } from '../../js/caminhos.js';
import { escaparHtml } from '../../js/formatar.js';

carregarEstilo(new URL('./fs-busca.css', import.meta.url));

// Barra de busca com botões de categoria.
// Uso: <fs-busca categorias="vara de pesca,linha de pesca,peixe,Carretel"></fs-busca>
// Dispara o evento "fs-buscar" com { texto, categoria } sempre que o usuário busca ou troca a categoria.
class FsBusca extends HTMLElement {
    connectedCallback() {
        const categorias = (this.getAttribute('categorias') ?? '')
            .split(',')
            .map((nome) => nome.trim())
            .filter(Boolean);

        this.innerHTML = `
            <form class="fs-busca" role="search">
                <div class="fs-busca__linha">
                    <label class="fs-busca__campo">
                        <img src="${icone('buscar.png')}" alt="">
                        <span class="somente-leitor">Buscar produto</span>
                        <input type="search" name="texto" placeholder="Buscar por nome ou descrição">
                    </label>
                    <button class="botao botao--preto fs-busca__botao" type="submit">Buscar</button>
                </div>
                <div class="fs-busca__categorias">
                    ${categorias.map((nome) => `
                        <button class="fs-busca__categoria" type="button" aria-pressed="false" data-categoria="${escaparHtml(nome)}">
                            ${escaparHtml(nome)}
                        </button>`).join('')}
                </div>
            </form>`;

        this.form = this.querySelector('form');
        this.categoria = null;

        this.form.addEventListener('submit', (evento) => {
            evento.preventDefault();
            this.avisar();
        });

        this.querySelectorAll('.fs-busca__categoria').forEach((botao) => {
            botao.addEventListener('click', () => {
                const mesmaCategoria = this.categoria === botao.dataset.categoria;
                this.categoria = mesmaCategoria ? null : botao.dataset.categoria;
                this.querySelectorAll('.fs-busca__categoria').forEach((outro) => {
                    outro.setAttribute('aria-pressed', String(outro.dataset.categoria === this.categoria));
                });
                this.avisar();
            });
        });
    }

    avisar() {
        this.dispatchEvent(new CustomEvent('fs-buscar', {
            bubbles: true,
            detail: { texto: this.form.texto.value.trim(), categoria: this.categoria }
        }));
    }
}

customElements.define('fs-busca', FsBusca);
