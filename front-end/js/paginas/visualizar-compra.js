import '../componentes.js';
import { pedidos, buscarPedido } from '../dados-mock.js';
import { parametro } from '../caminhos.js';
import { detalhePedido } from '../telas-comuns.js';

const pedido = buscarPedido(parametro('id')) ?? pedidos[0];

document.querySelector('#compra').innerHTML = detalhePedido(pedido);
