import '../componentes.js';
import { pedidos } from '../dados-mock.js';
import { listaPedidosPorData } from '../telas-comuns.js';

document.querySelector('#pedidos').innerHTML = listaPedidosPorData(pedidos, { adm: false });
