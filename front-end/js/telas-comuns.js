// Funções usadas por mais de uma página
import { buscarProduto } from './dados-mock.js';
import { escaparHtml, formatarData, formatarDataBarra } from './formatar.js';

// HTML de um <fs-card-produto> a partir de um produto
export function cardProduto(produto, href) {
    const inativo = !produto.status || produto.estoque <= 0;
    return `
        <fs-card-produto
            nome="${escaparHtml(produto.nome)}"
            imagem="${escaparHtml(produto.imagens[0])}"
            estoque="${produto.estoque}"
            preco="${produto.preco_final_unidade}"
            preco-antigo="${produto.preco_unidade}"
            href="${escaparHtml(href)}"
            ${inativo ? 'inativo' : ''}>
        </fs-card-produto>`;
}

// Filtra produtos pelo texto (nome ou descrição) e pela categoria escolhida na <fs-busca>
export function filtrarProdutos(lista, { texto, categoria }, categorias) {
    const termo = (texto ?? '').toLowerCase();
    const idCategoria = categorias.find((c) => c.nome === categoria)?.id_categoria;

    return lista.filter((produto) => {
        const combinaTexto = !termo
            || produto.nome.toLowerCase().includes(termo)
            || produto.descricao.toLowerCase().includes(termo);
        const combinaCategoria = !categoria || produto.categoria === idCategoria;
        return combinaTexto && combinaCategoria;
    });
}

// Lista de pedidos agrupada por data, no formato das telas Histórico e Lista Pedidos
export function listaPedidosPorData(pedidos, { adm }) {
    const grupos = new Map();
    pedidos.forEach((pedido) => {
        if (!grupos.has(pedido.data)) grupos.set(pedido.data, []);
        grupos.get(pedido.data).push(pedido);
    });

    const destino = adm ? 'Pages/adm/detalhe-pedido.html' : 'Pages/Cliente/visualizar-compra.html';

    return [...grupos.entries()].map(([data, lista]) => `
        <section>
            <h2 class="pedidos__data">${formatarData(data)}</h2>
            <div class="grade-pedidos">
                ${lista.map((pedido) => {
                    const primeiro = pedido.itens[0];
                    const produto = buscarProduto(primeiro.id_produto);
                    return `
                        <fs-card-pedido
                            imagem="${escaparHtml(produto.imagens[0])}"
                            status="${pedido.status}"
                            ${pedido.data_entrega ? `entrega="${formatarDataBarra(pedido.data_entrega)}"` : ''}
                            valor="${pedido.valor_total}"
                            descricao="${escaparHtml(`${produto.nome} | ${primeiro.quantidade}un`)}"
                            cliente="${escaparHtml(pedido.cliente)}"
                            href="${destino}?id=${pedido.id_compra}"
                            ${adm ? 'adm' : ''}>
                        </fs-card-pedido>`;
                }).join('')}
            </div>
        </section>`).join('');
}

// Coluna da esquerda + lateral de um pedido já feito (Visualizar compra e Detalhe Pedido)
export function detalhePedido(pedido, { acoesAdm = '', alterar = '' } = {}) {
    const end = pedido.endereco;
    const desconto = pedido.sub_total - pedido.valor_total;

    const itens = pedido.itens.map((item) => {
        const produto = buscarProduto(item.id_produto);
        return `
            <fs-item-carrinho modo="leitura"
                nome="${escaparHtml(produto.nome)}"
                imagem="${escaparHtml(produto.imagens[0])}"
                preco="${item.preco_unidade}"
                preco-antigo="${item.preco_antigo}"
                quantidade="${item.quantidade}"
                href="Pages/Cliente/produto.html?id=${produto.id_produto}">
            </fs-item-carrinho>`;
    }).join('');

    return `
        <div class="coluna">
            <fs-endereco uf="${escaparHtml(end.uf)}" cidade="${escaparHtml(end.cidade)}" bairro="${escaparHtml(end.bairro)}"
                logradouro="${escaparHtml(end.logradouro)}" numero="${escaparHtml(end.numero)}"
                ${alterar ? `alterar="${alterar}"` : ''}></fs-endereco>
            <section class="caixa-produtos">
                <h1 class="caixa-produtos__titulo">Produtos</h1>
                <div class="coluna">${itens}</div>
            </section>
        </div>
        <aside class="coluna">
            <fs-resumo subtotal="${pedido.sub_total}" desconto="${desconto}" total="${pedido.valor_total}"></fs-resumo>
            <fs-status id="status" status="${pedido.status}"></fs-status>
            ${acoesAdm}
        </aside>`;
}
