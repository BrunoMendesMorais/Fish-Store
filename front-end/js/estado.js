// Guarda dados entre uma tela e outra (itens escolhidos no carrinho, endereço de entrega).
// Usa sessionStorage: os dados somem quando a aba do navegador é fechada.
// Quando as telas forem ligadas à API, esses dados passam a vir do back-end.

function ler(chave, padrao) {
    try {
        const valor = sessionStorage.getItem(chave);
        return valor ? JSON.parse(valor) : padrao;
    } catch {
        return padrao;
    }
}

function salvar(chave, valor) {
    try {
        sessionStorage.setItem(chave, JSON.stringify(valor));
    } catch {
        // Sem sessionStorage (ex: modo privado bloqueado) a tela continua funcionando com os dados de exemplo
    }
}

export const estado = {
    lerItensPedido: (padrao) => ler('fs-itens-pedido', padrao),
    salvarItensPedido: (itens) => salvar('fs-itens-pedido', itens),
    lerEnderecoEntrega: (padrao) => ler('fs-endereco-entrega', padrao),
    salvarEnderecoEntrega: (id) => salvar('fs-endereco-entrega', id)
};
