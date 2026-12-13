import { PoolConnection, ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import banco, { executarComandoSQL } from '../database/mysql';
import { Carrinho } from '../models/carrinho';
import { ErrorApp } from '../models/Error';

export type ItemCarrinhoDetalhado = Carrinho & {
    nome: string;
    preco_unidade: number;
    preco_final_unidade: number;
    desconto: number;
    estoque: number;
    status_produto: 'disponivel' | 'indisponivel';
    subtotal: number;
    subtotal_bruto: number;
    desconto_total: number;
    url_img: string | null;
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
                REFERENCES usuario(id_cliente),

            CONSTRAINT uq_carrinho_cliente_produto
                UNIQUE (id_cliente, id_produto),

            CONSTRAINT chk_carrinho_quantidade
                CHECK (quantidade > 0)
        ) ENGINE=InnoDB;
        `;
    }

    public static getInstance(): CarrinhoRepository {
        if (!this.instance) {
            this.instance = new CarrinhoRepository();
        }

        return this.instance;
    }

    private mapearItemDetalhado(linha: RowDataPacket): ItemCarrinhoDetalhado {
        const quantidade = Number(linha.quantidade);
        const precoUnidade = Number(linha.preco_unidade);
        const precoFinal = Number(linha.preco_final_unidade);
        const desconto = Number(linha.desconto ?? 0);
        const estoque = Number(linha.estoque);
        const disponivel = linha.status_produto === 'ativo' && estoque > 0 && quantidade <= estoque;

        return {
            id_item: Number(linha.id_item),
            id_cliente: Number(linha.id_cliente),
            id_produto: Number(linha.id_produto),
            quantidade,
            nome: String(linha.nome),
            preco_unidade: precoUnidade,
            preco_final_unidade: precoFinal,
            desconto,
            estoque,
            status_produto: disponivel ? 'disponivel' : 'indisponivel',
            subtotal: Number((quantidade * precoFinal).toFixed(2)),
            subtotal_bruto: Number((quantidade * precoUnidade).toFixed(2)),
            desconto_total: Number((quantidade * desconto).toFixed(2)),
            url_img: linha.url_img ?? null
        };
    }

    async adicionarOuSomarItem(id_cliente: number, id_produto: number, quantidade: number): Promise<ItemCarrinhoDetalhado> {
        const conexao = await banco.getConnection();
        try {
            await conexao.beginTransaction();

            const [produtos] = await conexao.execute<RowDataPacket[]>(
                `SELECT id_produto, nome, preco_unidade, preco_final_unidade, desconto, estoque, status,
                        (SELECT pi.url_img FROM produto_img pi WHERE pi.id_produto = produto.id_produto ORDER BY pi.capa DESC, pi.id_img_produto ASC LIMIT 1) AS url_img
                 FROM produto
                 WHERE id_produto = ?
                 FOR UPDATE`,
                [id_produto]
            );
            if (produtos.length === 0) {
                throw new ErrorApp(404, 'Produto não encontrado.', 'PRODUTO_NAO_ENCONTRADO');
            }
            const produto = produtos[0];
            if (produto.status !== 'ativo' || Number(produto.estoque) <= 0) {
                throw new ErrorApp(422, 'Produto indisponível para compra.', 'PRODUTO_INDISPONIVEL');
            }

            const [existentes] = await conexao.execute<RowDataPacket[]>(
                `SELECT id_item, quantidade
                 FROM carrinho_itens
                 WHERE id_cliente = ? AND id_produto = ?
                 FOR UPDATE`,
                [id_cliente, id_produto]
            );

            const quantidadeAtual = existentes.length > 0 ? Number(existentes[0].quantidade) : 0;
            const quantidadeTotal = quantidadeAtual + quantidade;

            if (quantidadeTotal > Number(produto.estoque)) {
                throw new ErrorApp(
                    422,
                    `A quantidade solicitada excede o estoque disponível para '${produto.nome}'.`,
                    'ESTOQUE_INSUFICIENTE',
                    [{ campo: 'quantidade', mensagem: `Estoque disponível: ${produto.estoque} unidade(s).` }]
                );
            }

            let idItem: number;
            if (existentes.length > 0) {
                idItem = Number(existentes[0].id_item);
                await conexao.execute(
                    `UPDATE carrinho_itens SET quantidade = ? WHERE id_item = ? AND id_cliente = ?`,
                    [quantidadeTotal, idItem, id_cliente]
                );
            } else {
                const [insercao] = await conexao.execute<ResultSetHeader>(
                    `INSERT INTO carrinho_itens (id_cliente, id_produto, quantidade) VALUES (?, ?, ?)`,
                    [id_cliente, id_produto, quantidadeTotal]
                );
                idItem = insercao.insertId;
            }

            await conexao.commit();

            const precoUnidade = Number(produto.preco_unidade);
            const precoFinal = Number(produto.preco_final_unidade);
            const desconto = Number(produto.desconto ?? 0);

            return {
                id_item: idItem,
                id_cliente,
                id_produto,
                quantidade: quantidadeTotal,
                nome: String(produto.nome),
                preco_unidade: precoUnidade,
                preco_final_unidade: precoFinal,
                desconto,
                estoque: Number(produto.estoque),
                status_produto: 'disponivel',
                subtotal: Number((quantidadeTotal * precoFinal).toFixed(2)),
                subtotal_bruto: Number((quantidadeTotal * precoUnidade).toFixed(2)),
                desconto_total: Number((quantidadeTotal * desconto).toFixed(2)),
                url_img: produto.url_img ?? null
            };
        } catch (erro) {
            await conexao.rollback();
            throw erro;
        } finally {
            conexao.release();
        }
    }

    async listaItensDetalhados(id_cliente: number): Promise<ItemCarrinhoDetalhado[]> {
        const linhas = await executarComandoSQL<RowDataPacket[]>(
            `SELECT ci.id_item, ci.id_cliente, ci.id_produto, ci.quantidade,
                    p.nome, p.preco_unidade, p.preco_final_unidade,
                    p.desconto, p.estoque, p.status AS status_produto,
                    (SELECT pi.url_img
                     FROM produto_img pi
                     WHERE pi.id_produto = p.id_produto
                     ORDER BY pi.capa DESC, pi.id_img_produto ASC
                     LIMIT 1) AS url_img
             FROM carrinho_itens ci
             INNER JOIN produto p ON p.id_produto = ci.id_produto
             WHERE ci.id_cliente = ?
             ORDER BY ci.id_item`,
            [id_cliente]
        );

        return linhas.map((linha) => this.mapearItemDetalhado(linha));
    }

    async atualizaQuantidadeComValidacao(id_cliente: number, id_item: number, quantidade: number): Promise<void> {
        const conexao = await banco.getConnection();
        try {
            await conexao.beginTransaction();
            const [linhas] = await conexao.execute<RowDataPacket[]>(
                `SELECT ci.id_item, p.id_produto, p.nome, p.status, p.estoque
                 FROM carrinho_itens ci
                 INNER JOIN produto p ON p.id_produto = ci.id_produto
                 WHERE ci.id_cliente = ? AND ci.id_item = ?
                 FOR UPDATE`,
                [id_cliente, id_item]
            );
            if (linhas.length === 0) {
                throw new ErrorApp(404, 'Item do carrinho não encontrado.', 'ITEM_CARRINHO_NAO_ENCONTRADO');
            }
            const item = linhas[0];
            if (item.status !== 'ativo' || Number(item.estoque) <= 0) {
                throw new ErrorApp(422, `O produto '${item.nome}' está indisponível.`, 'PRODUTO_INDISPONIVEL');
            }
            if (quantidade > Number(item.estoque)) {
                throw new ErrorApp(
                    422,
                    `Quantidade indisponível no estoque para '${item.nome}'.`,
                    'ESTOQUE_INSUFICIENTE',
                    [{ campo: 'quantidade', mensagem: `Estoque disponível: ${item.estoque} unidade(s).` }]
                );
            }

            await conexao.execute(
                `UPDATE carrinho_itens SET quantidade = ? WHERE id_item = ? AND id_cliente = ?`,
                [quantidade, id_item, id_cliente]
            );
            await conexao.commit();
        } catch (erro) {
            await conexao.rollback();
            throw erro;
        } finally {
            conexao.release();
        }
    }

    async removeItem(id_cliente: number, id_item: number): Promise<boolean> {
        const resultado = await executarComandoSQL<ResultSetHeader>(
            `DELETE FROM carrinho_itens
             WHERE id_item = ? AND id_cliente = ?`,
            [id_item, id_cliente]
        );

        return resultado.affectedRows > 0;
    }

    async limpaCarrinhoDoCliente(id_cliente: number, conexao?: PoolConnection): Promise<void> {
        await executarComandoSQL(
            `DELETE FROM carrinho_itens WHERE id_cliente = ?`,
            [id_cliente],
            conexao
        );
    }
}
