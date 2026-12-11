import '../componentes.js';
import { pedidos, buscarPedido, STATUS } from '../dados-mock.js';
import { parametro } from '../caminhos.js';
import { detalhePedido } from '../telas-comuns.js';

const pedido = buscarPedido(parametro('id')) ?? pedidos[0];
const area = document.querySelector('#compra');

function desenhar() {
    // RN26: só pedido "Em-aberto" pode ser cancelado ou mudar de status
    const aberto = pedido.status === STATUS.ABERTO;
    const acoes = aberto ? `
        <div class="acoes-pedido">
            <button class="botao botao--cinza" id="cancelar" type="button">Cancelar venda</button>
            <button class="botao botao--preto" id="entregue" type="button">Mudar para entregue</button>
        </div>` : '';

    area.innerHTML = detalhePedido(pedido, { acoesAdm: acoes });

    // Quando a API estiver pronta: PATCH /api/pedidos/:id/status
    area.querySelector('#cancelar')?.addEventListener('click', () => {
        if (confirm('Cancelar esta venda?')) {
            pedido.status = STATUS.CANCELADO;
            desenhar();
        }
    });
    area.querySelector('#entregue')?.addEventListener('click', () => {
        pedido.status = STATUS.ENTREGUE;
        pedido.data_entrega = new Date().toISOString().slice(0, 10);
        desenhar();
    });
}

desenhar();
