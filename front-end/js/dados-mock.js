// Dados de exemplo para montar as telas enquanto elas não estão ligadas à API.
// Os campos seguem os nomes das tabelas do banco (documentação do projeto).

export const categorias = [
    { id_categoria: 1, nome: 'vara de pesca' },
    { id_categoria: 2, nome: 'linha de pesca' },
    { id_categoria: 3, nome: 'peixe' },
    { id_categoria: 4, nome: 'Carretel' }
];

const descricaoVara = 'Vara de pesca topzera descrição curta com características da vara topzera ela tem um tamanho top e pesca peixes tops de mais, já vem topzera de fabrica';

export const produtos = [
    { id_produto: 1, nome: 'vara de pesca topzera', descricao: descricaoVara, preco_unidade: 2199.99, desconto: 200, preco_final_unidade: 1999.99, categoria: 1, estoque: 20, status: true, imagens: ['produto-vara.png', 'produto-carretilha.png', 'produto-vara.png', 'produto-carretilha.png'] },
    { id_produto: 2, nome: 'vara de madeira topzera', descricao: 'Vara de madeira com carretilha, leve e resistente.', preco_unidade: 1099.99, desconto: 100, preco_final_unidade: 999.99, categoria: 1, estoque: 8, status: true, imagens: ['produto-carretilha.png'] },
    { id_produto: 3, nome: 'isca maximized verde', descricao: 'Isca artificial de superfície na cor verde.', preco_unidade: 59.99, desconto: 10, preco_final_unidade: 49.99, categoria: 2, estoque: 35, status: true, imagens: ['produto-isca-verde.png'] },
    { id_produto: 4, nome: 'isca maximized amarela', descricao: 'Isca artificial de superfície na cor amarela.', preco_unidade: 59.99, desconto: 10, preco_final_unidade: 49.99, categoria: 2, estoque: 0, status: true, imagens: ['produto-isca-amarela.png'] },
    { id_produto: 5, nome: 'caranguejo aranha', descricao: 'Caranguejo aranha fresco.', preco_unidade: 89.99, desconto: 0, preco_final_unidade: 89.99, categoria: 3, estoque: 12, status: true, imagens: ['produto-caranguejo.png'] },
    { id_produto: 6, nome: 'carretilha profissional', descricao: 'Carretilha com 6 rolamentos.', preco_unidade: 499.99, desconto: 50, preco_final_unidade: 449.99, categoria: 4, estoque: 5, status: false, imagens: ['produto-carretilha.png'] }
];

export const usuario = {
    id_cliente: 1,
    nome: 'Cliente Pescado da Silva',
    email: 'clientepescadodasilva@cliente.com',
    telefone: '55 99 9999-9999',
    adm: false
};

export const enderecos = [
    { id_endereco: 1, id_cliente: 1, cep: '12345-678', cidade: 'Cidade da pesca', uf: 'RJ', bairro: 'bairro pescador', logradouro: 'rua riacho', numero: '1999' },
    { id_endereco: 2, id_cliente: 1, cep: '87654-321', cidade: 'Vila do anzol', uf: 'SP', bairro: 'centro', logradouro: 'avenida do lago', numero: '42' }
];

export const carrinho = [
    { id_item: 1, id_produto: 1, quantidade: 1 },
    { id_item: 2, id_produto: 3, quantidade: 2 },
    { id_item: 3, id_produto: 4, quantidade: 1 }
];

// Status possíveis do pedido
export const STATUS = {
    ABERTO: 'Em-aberto',
    ENTREGUE: 'Entregue',
    CANCELADO: 'Cancelado'
};

export const pedidos = [
    {
        id_compra: 213543875891, cliente: 'Compra tudo da Silva', data: '2026-09-10', data_entrega: null, status: STATUS.ABERTO,
        sub_total: 4199.97, valor_total: 3999.97, endereco: enderecos[0],
        itens: [{ id_produto: 1, quantidade: 2, preco_unidade: 1999.99, preco_antigo: 2199.99 }]
    },
    {
        id_compra: 213543875892, cliente: 'Compra nada Dias', data: '2026-09-10', data_entrega: null, status: STATUS.CANCELADO,
        sub_total: 1099.99, valor_total: 999.99, endereco: enderecos[0],
        itens: [{ id_produto: 2, quantidade: 1, preco_unidade: 999.99, preco_antigo: 1099.99 }]
    },
    {
        id_compra: 213543875893, cliente: 'Compro isca de oliveira', data: '2026-09-10', data_entrega: '2026-09-12', status: STATUS.ENTREGUE,
        sub_total: 119.98, valor_total: 99.98, endereco: enderecos[1],
        itens: [{ id_produto: 3, quantidade: 2, preco_unidade: 49.99, preco_antigo: 59.99 }]
    },
    {
        id_compra: 213543875894, cliente: 'Compro isca de oliveira', data: '2026-09-10', data_entrega: '2026-09-12', status: STATUS.ENTREGUE,
        sub_total: 359.94, valor_total: 299.94, endereco: enderecos[1],
        itens: [{ id_produto: 4, quantidade: 6, preco_unidade: 49.99, preco_antigo: 59.99 }]
    },
    {
        id_compra: 213543875895, cliente: 'Compra tudo da Silva', data: '2026-09-09', data_entrega: '2026-09-11', status: STATUS.ENTREGUE,
        sub_total: 179.98, valor_total: 179.98, endereco: enderecos[0],
        itens: [{ id_produto: 5, quantidade: 2, preco_unidade: 89.99, preco_antigo: 89.99 }]
    }
];

export function buscarProduto(id) {
    return produtos.find((produto) => produto.id_produto === Number(id));
}

export function buscarPedido(id) {
    return pedidos.find((pedido) => pedido.id_compra === Number(id));
}

export function nomeCategoria(id) {
    return categorias.find((categoria) => categoria.id_categoria === id)?.nome ?? '';
}

// Produto disponível para compra: ativo e com estoque (RN10)
export function disponivel(produto) {
    return produto.status && produto.estoque > 0;
}
