import '../componentes.js';
import { produtos, buscarProduto, disponivel } from '../dados-mock.js';
import { icone, imagem, parametro, rota } from '../caminhos.js';
import { escaparHtml, formatarPreco } from '../formatar.js';
import { cardProduto } from '../telas-comuns.js';
import { estado } from '../estado.js';

const produto = buscarProduto(parametro('id') ?? 1) ?? produtos[0];
const area = document.querySelector('#produto');
const podeComprar = disponivel(produto);

document.title = `Fish Store — ${produto.nome}`;

area.innerHTML = `
    <div>
        <img class="produto__imagem-principal" id="imagem-principal" src="${imagem(produto.imagens[0])}" alt="${escaparHtml(produto.nome)}">
        <div class="produto__miniaturas">
            ${produto.imagens.map((arquivo, indice) => `
                <button type="button" aria-pressed="${indice === 0}" data-imagem="${escaparHtml(arquivo)}" aria-label="Ver imagem ${indice + 1}">
                    <img src="${imagem(arquivo)}" alt="">
                </button>`).join('')}
        </div>
    </div>
    <div class="produto__info">
        <h1 class="produto__nome">${escaparHtml(produto.nome)}</h1>
        <p class="produto__descricao">${escaparHtml(produto.descricao)}</p>
        <p class="produto__estoque">${produto.estoque > 0 ? `estoque: ${produto.estoque} un` : 'sem estoque'}</p>
        <div class="produto__precos">
            ${produto.preco_unidade > produto.preco_final_unidade ? `<span class="preco-antigo">${formatarPreco(produto.preco_unidade)}</span>` : ''}
            <span class="produto__preco">${formatarPreco(produto.preco_final_unidade)}</span>
        </div>
        <div class="produto__botoes">
            <button class="botao botao--secundario" id="no-carrinho" type="button" ${podeComprar ? '' : 'disabled'}>
                No carrinho <img src="${icone('carrinho-claro.png')}" alt="">
            </button>
            <button class="botao botao--preto" id="comprar" type="button" ${podeComprar ? '' : 'disabled'}>Comprar</button>
        </div>
        <p class="produto__aviso" id="aviso" role="status">${podeComprar ? '' : 'Produto indisponível no momento.'}</p>
    </div>`;

// Trocar a imagem principal ao clicar numa miniatura
area.querySelectorAll('[data-imagem]').forEach((botao) => {
    botao.addEventListener('click', () => {
        area.querySelector('#imagem-principal').src = imagem(botao.dataset.imagem);
        area.querySelectorAll('[data-imagem]').forEach((outro) => outro.setAttribute('aria-pressed', String(outro === botao)));
    });
});

area.querySelector('#no-carrinho').addEventListener('click', () => {
    // Quando a API estiver pronta: POST /api/clientes/:id/carrinho/itens
    area.querySelector('#aviso').textContent = 'Produto adicionado ao carrinho.';
});

area.querySelector('#comprar').addEventListener('click', () => {
    estado.salvarItensPedido([{ id_produto: produto.id_produto, quantidade: 1 }]);
    window.location.href = rota('Pages/Cliente/pedido-compra.html');
});

// Semelhantes: produtos disponíveis da mesma categoria (ou outros, para completar 4)
const semelhantes = produtos
    .filter((outro) => outro.id_produto !== produto.id_produto && disponivel(outro))
    .sort((a, b) => (b.categoria === produto.categoria) - (a.categoria === produto.categoria))
    .slice(0, 4);

document.querySelector('#semelhantes').innerHTML = semelhantes
    .map((outro) => cardProduto(outro, `Pages/Cliente/produto.html?id=${outro.id_produto}`))
    .join('');
