import { carregarEstilo } from '../base.js';
import { icone } from '../../js/caminhos.js';
import { escaparHtml } from '../../js/formatar.js';

carregarEstilo(new URL('./fs-endereco-form.css', import.meta.url));

const CAMPOS = ['cep', 'cidade', 'uf', 'bairro', 'logradouro', 'numero'];

// Caixa com os campos de um endereço (Confirma endereço e Perfil).
// Uso: <fs-endereco-form cep="..." cidade="..." uf="RJ" bairro="..." logradouro="..." numero="..."
//        selecionavel selecionado acoes editando></fs-endereco-form>
//   selecionavel -> clicar na caixa seleciona o endereço (borda verde) e dispara "fs-selecionar"
//   acoes        -> mostra lixeira e lápis (Perfil). Disparam "fs-excluir" e "fs-salvar" { endereco }
//   editando     -> campos liberados para digitar (endereço novo ou em edição)
class FsEnderecoForm extends HTMLElement {
    static get observedAttributes() {
        return ['selecionado', 'editando'];
    }

    connectedCallback() {
        this.render();
    }

    attributeChangedCallback() {
        if (this.isConnected) {
            this.render();
        }
    }

    // Lê os campos digitados
    get endereco() {
        const dados = {};
        CAMPOS.forEach((campo) => {
            dados[campo] = this.querySelector(`[name="${campo}"]`)?.value.trim() ?? '';
        });
        return dados;
    }

    render() {
        // Antes de redesenhar, guarda o que foi digitado para não perder
        if (this.querySelector('input')) {
            Object.entries(this.endereco).forEach(([campo, valor]) => this.setAttribute(campo, valor));
        }

        const editando = this.hasAttribute('editando');
        const selecionavel = this.hasAttribute('selecionavel');
        const selecionado = this.hasAttribute('selecionado');
        const valor = (campo) => escaparHtml(this.getAttribute(campo) ?? '');
        const somenteLeitura = editando ? '' : 'readonly';
        const id = this.id || `end-${Math.random().toString(36).slice(2, 8)}`;

        const classes = ['fs-endereco-form'];
        if (selecionavel) classes.push('fs-endereco-form--selecionavel');
        if (selecionado) classes.push('fs-endereco-form--selecionado');
        if (selecionavel && !selecionado) classes.push('fs-endereco-form--apagado');

        const campo = (nome, rotulo, extra = '') => `
            <label class="fs-endereco-form__campo fs-endereco-form__campo--${nome}" for="${id}-${nome}">
                <span>${rotulo}</span>
                <input id="${id}-${nome}" name="${nome}" value="${valor(nome)}" ${somenteLeitura} ${extra}>
            </label>`;

        this.innerHTML = `
            <form class="${classes.join(' ')}" ${selecionavel ? `role="radio" aria-checked="${selecionado}" tabindex="0"` : ''}>
                ${this.hasAttribute('acoes') ? `
                <div class="fs-endereco-form__acoes">
                    <button class="botao-icone" type="button" data-acao="excluir" aria-label="Excluir endereço">
                        <img src="${icone('lixeira.png')}" alt="">
                    </button>
                    <button class="botao-icone" type="${editando ? 'submit' : 'button'}" data-acao="editar"
                        aria-label="${editando ? 'Salvar endereço' : 'Editar endereço'}">
                        ${editando ? '✔' : `<img src="${icone('editar.png')}" alt="">`}
                    </button>
                </div>` : ''}
                ${campo('cep', 'CEP:', 'inputmode="numeric" maxlength="9" placeholder="00000-000"')}
                ${campo('cidade', 'Cidade:', 'maxlength="100"')}
                ${campo('uf', 'UF', 'maxlength="2"')}
                ${campo('bairro', 'Bairro:', 'maxlength="100"')}
                ${campo('logradouro', 'Logradouro:', 'maxlength="150"')}
                ${campo('numero', 'Nº', 'maxlength="20"')}
            </form>`;

        const form = this.querySelector('form');

        if (selecionavel) {
            const selecionar = () => {
                if (!this.hasAttribute('selecionado')) {
                    this.dispatchEvent(new CustomEvent('fs-selecionar', { bubbles: true }));
                }
            };
            form.addEventListener('click', selecionar);
            form.addEventListener('keydown', (evento) => {
                if (evento.key === 'Enter' || evento.key === ' ') {
                    evento.preventDefault();
                    selecionar();
                }
            });
        }

        form.addEventListener('submit', (evento) => {
            evento.preventDefault();
            this.dispatchEvent(new CustomEvent('fs-salvar', { bubbles: true, detail: { endereco: this.endereco } }));
        });

        this.querySelector('[data-acao="excluir"]')?.addEventListener('click', () => {
            this.dispatchEvent(new CustomEvent('fs-excluir', { bubbles: true }));
        });

        if (!editando) {
            this.querySelector('[data-acao="editar"]')?.addEventListener('click', () => {
                this.setAttribute('editando', '');
            });
        }
    }
}

customElements.define('fs-endereco-form', FsEnderecoForm);
