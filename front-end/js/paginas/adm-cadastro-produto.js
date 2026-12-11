import '../componentes.js';
import { categorias, buscarProduto } from '../dados-mock.js';
import { icone, imagem, parametro, rota } from '../caminhos.js';
import { escaparHtml, formatarPreco } from '../formatar.js';

const LIMITE_IMAGENS = 4; // RN11: até 4 imagens por produto

const form = document.querySelector('#form-produto');
const erro = document.querySelector('#erro');
const botaoStatus = document.querySelector('#status');
const areaCategorias = document.querySelector('#categorias');
const areaImagens = document.querySelector('#imagens');

const produto = parametro('id') ? buscarProduto(parametro('id')) : null;

let ativo = produto ? produto.status : true;
let categoria = produto?.categoria ?? null;
let capa = 0;
// Cada imagem: { src, arquivo? } (arquivo é o File escolhido no computador)
let imagens = (produto?.imagens ?? []).map((nome) => ({ src: imagem(nome) }));

// ---------- Edição ou cadastro ----------
if (produto) {
    document.querySelector('#titulo').textContent = produto.nome;
    document.querySelector('#salvar').textContent = 'Salvar';
    form.nome.value = produto.nome;
    form.descricao.value = produto.descricao;
    form.preco.value = produto.preco_unidade;
    form.desconto.value = produto.desconto;
    form.estoque.value = produto.estoque;
}

// ---------- Status ----------
function mostrarStatus() {
    botaoStatus.setAttribute('aria-pressed', String(ativo));
    botaoStatus.querySelector('span').textContent = ativo ? 'Disponível para venda' : 'Indisponível para venda';
}

botaoStatus.addEventListener('click', () => {
    ativo = !ativo;
    mostrarStatus();
});

// ---------- Preço final = preço - desconto ----------
function calcularPrecoFinal() {
    const final = Number(form.preco.value || 0) - Number(form.desconto.value || 0);
    form.preco_final.value = formatarPreco(Math.max(final, 0));
}

form.preco.addEventListener('input', calcularPrecoFinal);
form.desconto.addEventListener('input', calcularPrecoFinal);

// ---------- Categoria ----------
areaCategorias.innerHTML = categorias.map((cat) => `
    <button type="button" role="radio" data-id="${cat.id_categoria}" aria-pressed="${cat.id_categoria === categoria}"
        aria-checked="${cat.id_categoria === categoria}">${escaparHtml(cat.nome)}</button>`).join('');

areaCategorias.addEventListener('click', (evento) => {
    const botao = evento.target.closest('button');
    if (!botao) return;
    categoria = Number(botao.dataset.id);
    areaCategorias.querySelectorAll('button').forEach((outro) => {
        const marcado = outro === botao;
        outro.setAttribute('aria-pressed', String(marcado));
        outro.setAttribute('aria-checked', String(marcado));
    });
});

// ---------- Imagens (máximo 4, uma é a capa) ----------
function desenharImagens() {
    const itens = imagens.map((img, indice) => `
        <div class="imagens__item${indice === capa ? ' imagens__item--capa' : ''}">
            <div class="imagens__foto">
                <img src="${img.src}" alt="Imagem ${indice + 1} do produto">
                <button class="botao-icone" type="button" data-remover="${indice}" aria-label="Remover imagem ${indice + 1}">
                    <img src="${icone('lixeira.png')}" alt="">
                </button>
            </div>
            <button class="imagens__capa" type="button" data-capa="${indice}">
                ${indice === capa ? 'capa' : 'definir como capa'}
            </button>
        </div>`).join('');

    const adicionar = imagens.length < LIMITE_IMAGENS ? `
        <label class="imagens__adicionar" aria-label="Adicionar imagem">
            +
            <input type="file" accept="image/*" id="nova-imagem">
        </label>` : '';

    areaImagens.innerHTML = itens + adicionar;

    areaImagens.querySelector('#nova-imagem')?.addEventListener('change', (evento) => {
        const arquivo = evento.target.files[0];
        if (arquivo) {
            imagens.push({ src: URL.createObjectURL(arquivo), arquivo });
            desenharImagens();
        }
    });
}

areaImagens.addEventListener('click', (evento) => {
    const remover = evento.target.closest('[data-remover]');
    const definirCapa = evento.target.closest('[data-capa]');

    if (remover) {
        const indice = Number(remover.dataset.remover);
        imagens.splice(indice, 1);
        if (capa >= imagens.length || indice === capa) capa = 0;
        else if (indice < capa) capa -= 1;
        desenharImagens();
    } else if (definirCapa) {
        capa = Number(definirCapa.dataset.capa);
        desenharImagens();
    }
});

// ---------- Salvar ----------
form.addEventListener('submit', (evento) => {
    evento.preventDefault();
    const preco = Number(form.preco.value);
    const desconto = Number(form.desconto.value || 0);
    const estoque = Number(form.estoque.value);

    if (!form.nome.value.trim()) {
        erro.textContent = 'Informe o nome do produto.';
    } else if (form.preco.value === '' || preco < 0) {
        erro.textContent = 'O preço não pode ser negativo.';          // RN08
    } else if (desconto < 0 || desconto > preco) {
        erro.textContent = 'O desconto deve ficar entre 0 e o preço.';
    } else if (form.estoque.value === '' || estoque < 0 || !Number.isInteger(estoque)) {
        erro.textContent = 'O estoque deve ser um número inteiro, 0 ou maior.'; // RN09
    } else if (!categoria) {
        erro.textContent = 'Escolha uma categoria.';                   // RN29
    } else {
        erro.textContent = '';
        // Quando a API estiver pronta: POST /api/produtos (novo) ou PUT /api/produtos/:id (edição)
        window.location.href = rota('Pages/adm/produtos.html');
    }
});

mostrarStatus();
calcularPrecoFinal();
desenharImagens();
