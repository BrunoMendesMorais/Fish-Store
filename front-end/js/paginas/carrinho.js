import '../componentes.js';
import { carrinho, buscarProduto, disponivel } from '../dados-mock.js';
import { escaparHtml } from '../formatar.js';
import { rota } from '../caminhos.js';
import { estado } from '../estado.js';

const lista = document.querySelector('#itens');
const vazio = document.querySelector('#vazio');
const resumo = document.querySelector('#resumo');
const botaoTodos = document.querySelector('#selecionar-todos');

// Cada item do carrinho guarda se está selecionado. Indisponíveis nunca ficam selecionados (RN10).
const itens = carrinho.map((item) => {
    const produto = buscarProduto(item.id_produto);
    return { ...item, produto, selecionado: disponivel(produto) };
});

function desenhar() {
    lista.innerHTML = itens.map((item) => `
        <fs-item-carrinho modo="selecionavel" data-id="${item.id_item}"
            nome="${escaparHtml(item.produto.nome)}"
            imagem="${escaparHtml(item.produto.imagens[0])}"
            preco="${item.produto.preco_final_unidade}"
            preco-antigo="${item.produto.preco_unidade}"
            quantidade="${item.quantidade}"
            estoque="${item.produto.estoque}"
            href="Pages/Cliente/produto.html?id=${item.produto.id_produto}"
            ${item.selecionado ? 'selecionado' : ''}
            ${disponivel(item.produto) ? '' : 'indisponivel'}>
        </fs-item-carrinho>`).join('');
    vazio.classList.toggle('oculto', itens.length > 0);
    atualizarTotais();
}

// RN18: subtotal = quantidade x preço vigente
function atualizarTotais() {
    const escolhidos = itens.filter((item) => item.selecionado);
    const subtotal = escolhidos.reduce((soma, item) => soma + item.quantidade * item.produto.preco_unidade, 0);
    const total = escolhidos.reduce((soma, item) => soma + item.quantidade * item.produto.preco_final_unidade, 0);

    resumo.setAttribute('subtotal', subtotal);
    resumo.setAttribute('desconto', subtotal - total);
    resumo.setAttribute('total', total);
    resumo.toggleAttribute('desabilitado', escolhidos.length === 0);

    const disponiveis = itens.filter((item) => disponivel(item.produto));
    const todos = disponiveis.length > 0 && disponiveis.every((item) => item.selecionado);
    botaoTodos.setAttribute('aria-pressed', String(todos));
}

const acharItem = (evento) => itens.find((item) => item.id_item === Number(evento.target.dataset.id));

lista.addEventListener('fs-selecionar', (evento) => {
    acharItem(evento).selecionado = evento.detail.selecionado;
    atualizarTotais();
});

lista.addEventListener('fs-quantidade', (evento) => {
    acharItem(evento).quantidade = evento.detail.quantidade;
    atualizarTotais();
});

lista.addEventListener('fs-remover', (evento) => {
    itens.splice(itens.indexOf(acharItem(evento)), 1);
    desenhar();
});

botaoTodos.addEventListener('click', () => {
    const marcar = botaoTodos.getAttribute('aria-pressed') !== 'true';
    itens.forEach((item) => {
        item.selecionado = marcar && disponivel(item.produto);
    });
    desenhar();
});

resumo.addEventListener('fs-confirmar', () => {
    const escolhidos = itens
        .filter((item) => item.selecionado)
        .map(({ id_produto, quantidade }) => ({ id_produto, quantidade }));
    estado.salvarItensPedido(escolhidos);
    window.location.href = rota('Pages/Cliente/pedido-compra.html');
});

desenhar();
