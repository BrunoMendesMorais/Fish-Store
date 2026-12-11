// Endereço da API (back-end deste mesmo repositório). Usado quando as telas forem ligadas ao back-end.
export const API_URL = 'http://localhost:3000/api';

// Rotas reais da API (src/routes/router.ts). Hoje as telas ainda usam js/dados-mock.js.
export const ROTAS = {
    login: '/login',
    logout: '/logout',
    usuario: '/usuario',
    perfil: '/usuario/perfil',
    imagemPerfil: '/usuario/imagem',
    enderecos: (idCliente) => `/clientes/${idCliente}/enderecos`,
    endereco: (idCliente, idEndereco) => `/clientes/${idCliente}/enderecos/${idEndereco}`,
    categorias: '/categorias',
    produtos: '/produtos',
    produto: (idProduto) => `/produtos/${idProduto}`,
    imagensProduto: (idProduto) => `/produtos/${idProduto}/imagens`,
    carrinho: (idCliente) => `/usuario/${idCliente}/carrinho/itens`,
    itemCarrinho: (idCliente, idItem) => `/usuario/${idCliente}/carrinho/itens/${idItem}`,
    compras: (idCliente) => `/usuario/${idCliente}/compras`,
    compra: (idCliente, idCompra) => `/usuario/${idCliente}/compras/${idCompra}`,
    cancelarCompra: (idCliente, idCompra) => `/usuario/${idCliente}/compras/${idCompra}/cancelamento`,
    pagamentos: '/pagamentos'
};

export async function requisicao(caminho, opcoes = {}) {
    const resposta = await fetch(`${API_URL}${caminho}`, {
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include', // a sessão da API fica no cookie "token"
        ...opcoes
    });

    if (!resposta.ok) {
        const erro = await resposta.json().catch(() => ({}));
        throw new Error(erro.mensagem ?? erro.message ?? `Erro ${resposta.status}`);
    }

    return resposta.status === 204 ? null : resposta.json();
}
