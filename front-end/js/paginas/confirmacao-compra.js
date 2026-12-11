import '../componentes.js';
import { estado } from '../estado.js';

// Código de exemplo. Com a API, virá o id_compra devolvido por POST /api/clientes/:id/compras
document.querySelector('#codigo').textContent = `${Date.now()}${Math.floor(Math.random() * 1e6)}`;

// O pedido terminou: limpa os itens escolhidos
estado.salvarItensPedido([]);
