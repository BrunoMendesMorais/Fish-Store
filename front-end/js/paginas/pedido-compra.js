import '../componentes.js';
import { carrinho, enderecos, buscarProduto, disponivel } from '../dados-mock.js';
import { escaparHtml } from '../formatar.js';
import { rota } from '../caminhos.js';
import { estado } from '../estado.js';

const lista = document.querySelector('#itens');
const resumo = document.querySelector('#resumo');

// Itens escolhidos no carrinho (ou no "Comprar" do produto). Sem nada salvo, usa o carrinho de exemplo.
const padrao = carrinho.map(({ id_produto, quantidade }) => ({ id_produto, quantidade }));
const itens = estado.lerItensPedido(padrao)
    .map((item) => ({ ...item, produto: buscarProduto(item.id_produto) }))
    .filter((item) => item.produto && disponivel(item.produto));

// Endereço de entrega escolhido na tela "Confirma endereço"
const idEndereco = estado.lerEnderecoEntrega(enderecos[0].id_endereco);
const endereco = enderecos.find((end) => end.id_endereco === idEndereco) ?? enderecos[0];

document.querySelector('#endereco').innerHTML = `
    <fs-endereco uf="${escaparHtml(endereco.uf)}" cidade="${escaparHtml(endereco.cidade)}"
        bairro="${escaparHtml(endereco.bairro)}" logradouro="${escaparHtml(endereco.logradouro)}"
        numero="${escaparHtml(endereco.numero)}" alterar="Pages/Cliente/confirma-endereco.html"></fs-endereco>`;

function desenhar() {
    lista.innerHTML = itens.map((item, indice) => `
        <fs-item-carrinho modo="editavel" data-indice="${indice}"
            nome="${escaparHtml(item.produto.nome)}"
            imagem="${escaparHtml(item.produto.imagens[0])}"
            preco="${item.produto.preco_final_unidade}"
            preco-antigo="${item.produto.preco_unidade}"
            quantidade="${item.quantidade}"
            estoque="${item.produto.estoque}"
            href="Pages/Cliente/produto.html?id=${item.produto.id_produto}">
        </fs-item-carrinho>`).join('') || '<p class="lista-vazia">Nenhum produto no pedido.</p>';
    atualizarTotais();
}

// O total exibido é só uma prévia: a API recalcula e valida no servidor (RN24)
function atualizarTotais() {
    const subtotal = itens.reduce((soma, item) => soma + item.quantidade * item.produto.preco_unidade, 0);
    const total = itens.reduce((soma, item) => soma + item.quantidade * item.produto.preco_final_unidade, 0);
    resumo.setAttribute('subtotal', subtotal);
    resumo.setAttribute('desconto', subtotal - total);
    resumo.setAttribute('total', total);
    resumo.toggleAttribute('desabilitado', itens.length === 0);
    estado.salvarItensPedido(itens.map(({ id_produto, quantidade }) => ({ id_produto, quantidade })));
}

lista.addEventListener('fs-quantidade', (evento) => {
    itens[Number(evento.target.dataset.indice)].quantidade = evento.detail.quantidade;
    atualizarTotais();
});

lista.addEventListener('fs-remover', (evento) => {
    itens.splice(Number(evento.target.dataset.indice), 1);
    desenhar();
});

resumo.addEventListener('fs-confirmar', () => {
    // Quando a API estiver pronta: POST /api/clientes/:id/compras
    window.location.href = rota('Pages/Cliente/confirmacao-compra.html');
});

desenhar();
