import '../componentes.js';
import { pedidos } from '../dados-mock.js';
import { listaPedidosPorData } from '../telas-comuns.js';

const area = document.querySelector('#pedidos');
const filtros = document.querySelectorAll('#filtros button');

function mostrar(status) {
    const lista = status ? pedidos.filter((pedido) => pedido.status === status) : pedidos;
    area.innerHTML = listaPedidosPorData(lista, { adm: true }) || '<p class="lista-vazia">Nenhum pedido.</p>';
}

filtros.forEach((botao) => {
    botao.addEventListener('click', () => {
        filtros.forEach((outro) => outro.setAttribute('aria-pressed', String(outro === botao)));
        mostrar(botao.dataset.status);
    });
});

mostrar('');
