import { carregarEstilo } from '../base.js';
import { escaparHtml } from '../../js/formatar.js';

carregarEstilo(new URL('./fs-status.css', import.meta.url));

// Caixa "Status" do pedido. A cor muda conforme o status.
// Uso: <fs-status status="Em-aberto"></fs-status>  (Em-aberto | Entregue | Cancelado)
class FsStatus extends HTMLElement {
    static get observedAttributes() {
        return ['status'];
    }

    connectedCallback() {
        this.render();
    }

    attributeChangedCallback() {
        this.render();
    }

    render() {
        const status = this.getAttribute('status') ?? '';
        this.innerHTML = `
            <div class="fs-status">
                <h2 class="fs-status__titulo">Status</h2>
                <p class="fs-status__valor" data-status="${escaparHtml(status)}">${escaparHtml(status)}</p>
            </div>`;
    }
}

customElements.define('fs-status', FsStatus);
