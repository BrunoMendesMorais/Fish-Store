import { Carrinho } from '../models/carrinho';
import { ErrorApp } from '../models/Error';
import { CarrinhoRepository } from '../repositories/carrinhoRepository';

export class CarrinhoService {
    carrinhoRepository = CarrinhoRepository.getInstance()


    async insereItem(id_cliente: number, dados: Carrinho): Promise<Carrinho> {
        if (!Number.isInteger(id_cliente) || id_cliente <= 0 || id_cliente > 2147483647) {
            throw new ErrorApp(400,'id_cliente deve ser um inteiro positivo valido.');
        }
        if (!dados || !Number.isInteger(dados.id_produto) || dados.id_produto <= 0 || dados.id_produto > 2147483647) {
            throw new ErrorApp(400,'id_produto deve ser um inteiro positivo valido.');
        }
        if (!Number.isInteger(dados.quantidade) || dados.quantidade <= 0 || dados.quantidade > 2147483647) {
            throw new ErrorApp(400,'quantidade deve ser um inteiro positivo valido.');
        }

        const produto = await this.carrinhoRepository.validaProdutoCarrinho(dados.id_produto);
        if (!produto || produto.status !== 'ativo' || produto.estoque <= 0) {
            throw new ErrorApp(409, 'Produto indisponivel para compra.');
        }

        const existente = await this.carrinhoRepository.buscaPorProduto(id_cliente, dados.id_produto);
        const quantidadeTotal = (existente?.quantidade ?? 0) + dados.quantidade;
        if (quantidadeTotal > produto.estoque) {
            throw new ErrorApp(409, 'Quantidade solicitada maior que o estoque disponivel.');
        }

        const item = new Carrinho(0, id_cliente, dados.id_produto, dados.quantidade);
        let salvo: Carrinho;
        if (existente) {
            const atualizado = await this.carrinhoRepository.somaQuantidade(id_cliente, dados.id_produto, dados.quantidade);
            if (!atualizado) throw new ErrorApp(404, 'Item do carrinho nao encontrado.');
            salvo = atualizado;
        } else {
            salvo = await this.carrinhoRepository.insereItem(item);
        }
        const resposta = new Carrinho(salvo.id_item, id_cliente, dados.id_produto, quantidadeTotal);
        resposta.preco_final_unidade = Number(produto.preco_final_unidade);
        resposta.estoque = produto.estoque;
        resposta.status_produto = produto.status;
        resposta.subtotal = Number((quantidadeTotal * Number(produto.preco_final_unidade)).toFixed(2));
        return resposta;
    }

    async listaItens(id_cliente: number): Promise<Carrinho[]> {
        if (!Number.isInteger(id_cliente) || id_cliente <= 0 || id_cliente > 2147483647) {
            throw new ErrorApp(400,'id_cliente deve ser um inteiro positivo valido.');
        }
        return this.carrinhoRepository.listaItensDetalhados(id_cliente);
    }

    async atualizaQuantidade(id_cliente: number, id_item: number, dados: Carrinho): Promise<void> {
        if (!Number.isInteger(id_cliente) || id_cliente <= 0 || id_cliente > 2147483647) {
            throw new ErrorApp(400,'id_cliente deve ser um inteiro positivo valido.');
        }
        if (!Number.isInteger(id_item) || id_item <= 0 || id_item > 2147483647) {
            throw new ErrorApp(400,'id_item deve ser um inteiro positivo valido.');
        }
        if (!dados || !Number.isInteger(dados.quantidade) || dados.quantidade <= 0 || dados.quantidade > 2147483647) {
            throw new ErrorApp(400,'quantidade deve ser um inteiro positivo valido.');
        }
        const produto = await this.carrinhoRepository.validaItemProduto(id_cliente, id_item);
        if (!produto) throw new ErrorApp(404, 'Item do carrinho não encontrado.');
        if (produto.status !== 'ativo' || dados.quantidade > produto.estoque) {
            throw new ErrorApp(409, 'Quantidade indisponível no estoque.');
        }
        const atualizado = await this.carrinhoRepository.atualizaQuantidade(id_cliente, id_item, dados.quantidade);
        if (!atualizado) {
            throw new ErrorApp(404,'Item do carrinho nao encontrado.');
        }
    }

    async removeItem(id_cliente: number, id_item: number): Promise<void> {
        if (!Number.isInteger(id_cliente) || id_cliente <= 0 || id_cliente > 2147483647) {
            throw new ErrorApp(400,'id_cliente deve ser um inteiro positivo valido.');
        }
        if (!Number.isInteger(id_item) || id_item <= 0 || id_item > 2147483647) {
            throw new ErrorApp(400,'id_item deve ser um inteiro positivo valido.');
        }
        const removido = await this.carrinhoRepository.removeItem(id_cliente, id_item);
        if (!removido) {
            throw new ErrorApp(404,'Item do carrinho nao encontrado');
        }
    }

    async limpaCarrinho(id_cliente: number): Promise<void> {
        if (!Number.isInteger(id_cliente) || id_cliente <= 0 || id_cliente > 2147483647) {
            throw new ErrorApp(400,'id_cliente deve ser um inteiro positivo valido.');
        }
        await this.carrinhoRepository.limpaCarrinhoDoCliente(id_cliente);
    }
}
