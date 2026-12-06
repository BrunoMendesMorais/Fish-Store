
import { PoolConnection, ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { executarComandoSQL } from '../database/mysql';
import { Carrinho } from '../models/carrinho';

export type ItemCarrinhoDetalhado = Carrinho & {
    nome: string;
    preco_unidade: number;
    preco_final_unidade: number;
    desconto: number;
    estoque: number;
    status_produto: string;
    subtotal: number;
};

export class CarrinhoRepository {
    private static instance: CarrinhoRepository;

    private constructor() {}

    static getCreateTableQuery(): string {
        return `
        CREATE TABLE IF NOT EXISTS carrinho_itens (
            id_item INT AUTO_INCREMENT PRIMARY KEY,
            id_produto INT NOT NULL,
            id_cliente INT NOT NULL,
            quantidade INT NOT NULL DEFAULT 1,

            CONSTRAINT fk_carrinho_produto
                FOREIGN KEY (id_produto)
                REFERENCES produto(id_produto),

            CONSTRAINT fk_carrinho_usuario
                FOREIGN KEY (id_cliente)
                REFERENCES usuario(id_cliente)
        ) ENGINE=InnoDB;
        `;
    }

    public static getInstance(): CarrinhoRepository {
        if (!this.instance) {
            this.instance = new CarrinhoRepository();
        }

        return this.instance;
    }

    async insereItem(carrinho: Carrinho): Promise<Carrinho> {
        const resultado = await executarComandoSQL<ResultSetHeader>(
            `INSERT INTO carrinho_itens
            (id_cliente, id_produto, quantidade)
            VALUES (?, ?, ?)`,
            [
                carrinho.id_cliente,
                carrinho.id_produto,
                carrinho.quantidade
            ]
        );

        return new Carrinho(
            resultado.insertId,
            carrinho.id_cliente,
            carrinho.id_produto,
            carrinho.quantidade
        );
    }

    async buscaPorProduto(id_cliente: number, id_produto: number): Promise<Carrinho | undefined> {
        const linhas = await executarComandoSQL<RowDataPacket[]>(
            `SELECT * FROM carrinho_itens
            WHERE id_cliente = ? AND id_produto = ?`,
            [id_cliente, id_produto]
        );

        if (linhas.length === 0) return undefined;

        const linha = linhas[0];
        return new Carrinho(linha.id_item, linha.id_cliente, linha.id_produto, linha.quantidade);
    }

    async validaProdutoCarrinho(id_produto: number): Promise<RowDataPacket | undefined> {
        const linhas = await executarComandoSQL<RowDataPacket[]>(
            `SELECT id_produto, preco_final_unidade, estoque, status
            FROM produto WHERE id_produto = ?`,
            [id_produto]
        );
        return linhas[0];
    }

    async validaItemProduto(id_cliente: number, id_item: number): Promise<RowDataPacket | undefined> {
        const linhas = await executarComandoSQL<RowDataPacket[]>(
            `SELECT p.id_produto, p.status, p.estoque
             FROM carrinho_itens ci
             INNER JOIN produto p ON p.id_produto = ci.id_produto
             WHERE ci.id_cliente = ? AND ci.id_item = ?`,
            [id_cliente, id_item]
        );
        return linhas[0];
    }

    async listaItensDetalhados(id_cliente: number): Promise<ItemCarrinhoDetalhado[]> {
        const linhas = await executarComandoSQL<RowDataPacket[]>(
            `SELECT carrinho_itens.id_item, carrinho_itens.id_cliente,
                carrinho_itens.id_produto, carrinho_itens.quantidade,
                produto.nome, produto.preco_unidade, produto.preco_final_unidade,
                produto.desconto, produto.estoque, produto.status AS status_produto,
                (carrinho_itens.quantidade * produto.preco_final_unidade) AS subtotal
            FROM carrinho_itens
            INNER JOIN produto ON produto.id_produto = carrinho_itens.id_produto
            WHERE carrinho_itens.id_cliente = ?
            ORDER BY carrinho_itens.id_item`,
            [id_cliente]
        );

        return linhas.map((linha) => ({
            id_item: linha.id_item,
            id_cliente: linha.id_cliente,
            id_produto: linha.id_produto,
            quantidade: linha.quantidade,
            nome: linha.nome,
            preco_unidade: Number(linha.preco_unidade),
            preco_final_unidade: Number(linha.preco_final_unidade),
            desconto: Number(linha.desconto),
            estoque: linha.estoque,
            status_produto: linha.status_produto,
            subtotal: Number(linha.subtotal)
        }));
    }

    async somaQuantidade(id_cliente: number, id_produto: number, quantidade: number): Promise<Carrinho | undefined> {
        await executarComandoSQL<ResultSetHeader>(
            `UPDATE carrinho_itens
            SET quantidade = quantidade + ?
            WHERE id_cliente = ? AND id_produto = ?`,
            [quantidade, id_cliente, id_produto]
        );
        return this.buscaPorProduto(id_cliente, id_produto);
    }

    async listaItens(id_cliente: number, conexao?: PoolConnection): Promise<Carrinho[]> {
        let sql = `
            SELECT * FROM carrinho_itens
            WHERE id_cliente = ?
            ORDER BY id_item
        `;

        if (conexao) {
            sql += ' FOR UPDATE';
        }

        const linhas = await executarComandoSQL<RowDataPacket[]>(sql,[id_cliente],conexao);

        return linhas.map((linha) => {
            return new Carrinho(
                linha.id_item,
                linha.id_cliente,
                linha.id_produto,
                linha.quantidade
            );
        });
    }

    async listaItensDetalhadosComLock(id_cliente: number, conexao: PoolConnection): Promise<(ItemCarrinhoDetalhado & { preco_unidade: number; preco_final_unidade: number; desconto: number; estoque: number; status_produto: string; subtotal: number; nome: string; })[]> {
        const linhas = await executarComandoSQL<RowDataPacket[]>(
            `SELECT carrinho_itens.id_item, carrinho_itens.id_cliente,
                carrinho_itens.id_produto, carrinho_itens.quantidade,
                produto.nome, produto.preco_unidade, produto.preco_final_unidade,
                produto.desconto, produto.estoque, produto.status AS status_produto,
                (carrinho_itens.quantidade * produto.preco_final_unidade) AS subtotal
            FROM carrinho_itens
            INNER JOIN produto ON produto.id_produto = carrinho_itens.id_produto
            WHERE carrinho_itens.id_cliente = ?
            ORDER BY carrinho_itens.id_item FOR UPDATE`,
            [id_cliente], conexao
        );

        return linhas.map((linha) => ({
            id_item: linha.id_item,
            id_cliente: linha.id_cliente,
            id_produto: linha.id_produto,
            quantidade: linha.quantidade,
            nome: linha.nome,
            preco_unidade: Number(linha.preco_unidade),
            preco_final_unidade: Number(linha.preco_final_unidade),
            desconto: Number(linha.desconto),
            estoque: linha.estoque,
            status_produto: linha.status_produto,
            subtotal: Number(linha.subtotal)
        }));
    }

    async atualizaQuantidade(id_cliente: number,id_item: number,quantidade: number): Promise<boolean> {
        const resultado = await executarComandoSQL<ResultSetHeader>(
            `UPDATE carrinho_itens
            SET quantidade = ?
            WHERE id_item = ? AND id_cliente = ?`,
            [quantidade, id_item, id_cliente]
        );

        return resultado.affectedRows > 0;
    }

    async removeItem(id_cliente: number,id_item: number): Promise<boolean> {
        const resultado = await executarComandoSQL<ResultSetHeader>(
            `DELETE FROM carrinho_itens
            WHERE id_item = ? AND id_cliente = ?`,
            [id_item, id_cliente]
        );

        return resultado.affectedRows > 0;
    }

    async limpaCarrinho(id_cliente: number,conexao: PoolConnection): Promise<void> {
        await executarComandoSQL(
            `DELETE FROM carrinho_itens WHERE id_cliente = ?`,
            [id_cliente], conexao
        );
    }

    async limpaCarrinhoDoCliente(id_cliente: number): Promise<void> {
        await executarComandoSQL(
            `DELETE FROM carrinho_itens WHERE id_cliente = ?`,
            [id_cliente]
        );
    }
}
