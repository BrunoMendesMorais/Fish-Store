import '../componentes.js';
import { produtos, categorias, disponivel } from '../dados-mock.js';
import { cardProduto, filtrarProdutos } from '../telas-comuns.js';

const lista = document.querySelector('#lista-produtos');
const vazia = document.querySelector('#lista-vazia');

// Na loja só aparecem produtos disponíveis (RN10)
const daLoja = produtos.filter(disponivel);

function mostrar(itens) {
    lista.innerHTML = itens
        .map((produto) => cardProduto(produto, `Pages/Cliente/produto.html?id=${produto.id_produto}`))
        .join('');
    vazia.classList.toggle('oculto', itens.length > 0);
}

document.querySelector('fs-busca').addEventListener('fs-buscar', (evento) => {
    mostrar(filtrarProdutos(daLoja, evento.detail, categorias));
});

mostrar(daLoja);
