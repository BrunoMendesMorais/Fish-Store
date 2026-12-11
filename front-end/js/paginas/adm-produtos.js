import '../componentes.js';
import { produtos, categorias } from '../dados-mock.js';
import { cardProduto, filtrarProdutos } from '../telas-comuns.js';

const lista = document.querySelector('#lista-produtos');
const vazia = document.querySelector('#lista-vazia');

// O adm vê todos os produtos; inativos e sem estoque aparecem apagados
function mostrar(itens) {
    lista.innerHTML = itens
        .map((produto) => cardProduto(produto, `Pages/adm/cadastro-produto.html?id=${produto.id_produto}`))
        .join('');
    vazia.classList.toggle('oculto', itens.length > 0);
}

document.querySelector('fs-busca').addEventListener('fs-buscar', (evento) => {
    mostrar(filtrarProdutos(produtos, evento.detail, categorias));
});

mostrar(produtos);
