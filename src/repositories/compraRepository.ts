
import { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import banco, { executarComandoSQL } from '../database/mysql';
import { Compra } from '../models/compra';
import { ErrorApp } from '../models/Error';
import { EnderecoCompra } from '../models/EnderecoCompra';
import { ItemCompra } from '../models/itemCompra';
import { ItemCompraRepository } from './itemCompraRepository';
import { EnderecoCompraRepository } from './EnderecoCompraRepository';

export class CompraRepository {
    private static instance: CompraRepository;
    private constructor() {}

    static getCreateTableQuery(): string {
        return `
        CREATE TABLE IF NOT EXISTS compra (
            id_compra INT AUTO_INCREMENT PRIMARY KEY,
            id_cliente INT NOT NULL,
            data DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            status VARCHAR(30) NOT NULL DEFAULT 'Em aberto',
            valor_total DECIMAL(10,2) NOT NULL,
            sub_total DECIMAL(10,2) NOT NULL,
            valor_frete DECIMAL(10,2) NOT NULL DEFAULT 0.00,
            id_pagamento INT NOT NULL,

            CONSTRAINT fk_compra_usuario
                FOREIGN KEY (id_cliente)
                REFERENCES usuario(id_cliente),

            CONSTRAINT fk_compra_tipo_pagamento
                FOREIGN KEY (id_pagamento)
                REFERENCES tipo_pagamento(id_pagamento)
        ) ENGINE=InnoDB;
        `;
    }

    public static getInstance(): CompraRepository {
        if (!this.instance) {
            this.instance = new CompraRepository();
        }

        return this.instance;
    }

    async finalizarCompra(id_cliente: number, id_pagamento: number, id_endereco: number): Promise<Compra> {
        const conexao = await banco.getConnection();
        let idCompra = 0;
        try {
            await conexao.beginTransaction();

            const [pagamentos] = await conexao.execute<RowDataPacket[]>(
                'SELECT id_pagamento FROM tipo_pagamento WHERE id_pagamento = ?',
                [id_pagamento]
            );
            if (pagamentos.length === 0) throw new ErrorApp(400, 'Forma de pagamento inválida.');

            const [enderecos] = await conexao.execute<RowDataPacket[]>(
                `SELECT cep, cidade, uf, bairro, logradouro, numero
                 FROM endereco_cliente WHERE id_endereco = ? AND id_cliente = ? FOR UPDATE`,
                [id_endereco, id_cliente]
            );
            if (enderecos.length === 0) throw new ErrorApp(404, 'Endereço não encontrado para este cliente.');

            const [itens] = await conexao.execute<RowDataPacket[]>(
                `SELECT ci.id_produto, ci.quantidade, p.nome, p.preco_final_unidade,
                        p.desconto, p.estoque, p.status
                 FROM carrinho_itens ci
                 INNER JOIN produto p ON p.id_produto = ci.id_produto
                 WHERE ci.id_cliente = ?
                 ORDER BY ci.id_produto
                 FOR UPDATE`,
                [id_cliente]
            );
            if (itens.length === 0) throw new ErrorApp(409, 'O carrinho está vazio.');

            let subtotal = 0;
            for (const item of itens) {
                if (item.status !== 'ativo') throw new ErrorApp(409, `O produto ${item.nome} está indisponível.`);
                if (item.estoque < item.quantidade) throw new ErrorApp(409, `Estoque insuficiente para o produto ${item.nome}.`);
                subtotal += Number(item.preco_final_unidade) * Number(item.quantidade);
            }
            subtotal = Number(subtotal.toFixed(2));

            const [insercao] = await conexao.execute<ResultSetHeader>(
                `INSERT INTO compra (id_cliente, valor_total, sub_total, valor_frete, id_pagamento)
                 VALUES (?, ?, ?, 0, ?)`,
                [id_cliente, subtotal, subtotal, id_pagamento]
            );
            idCompra = insercao.insertId;

            const itemRepository = ItemCompraRepository.getInstance();
            for (const item of itens) {
                const preco = Number(item.preco_final_unidade);
                await itemRepository.insereItem(new ItemCompra(
                    0,
                    idCompra,
                    item.id_produto,
                    item.quantidade,
                    preco,
                    Number(item.desconto),
                    Number((preco * Number(item.quantidade)).toFixed(2))
                ), conexao);

                const [atualizacao] = await conexao.execute<ResultSetHeader>(
                    `UPDATE produto SET estoque = estoque - ?
                     WHERE id_produto = ? AND status = 'ativo' AND estoque >= ?`,
                    [item.quantidade, item.id_produto, item.quantidade]
                );
                if (atualizacao.affectedRows !== 1) throw new ErrorApp(409, `Estoque insuficiente para o produto ${item.nome}.`);
            }

            const endereco = enderecos[0];
            await EnderecoCompraRepository.inserir(new EnderecoCompra(
                0, idCompra, endereco.cep, endereco.cidade, endereco.uf,
                endereco.bairro, endereco.logradouro, endereco.numero
            ), conexao);

            await conexao.execute('DELETE FROM carrinho_itens WHERE id_cliente = ?', [id_cliente]);
            await conexao.commit();
        } catch (erro) {
            await conexao.rollback();
            throw erro;
        } finally {
            conexao.release();
        }

        const compra = await this.listaCompraID(id_cliente, idCompra);
        if (!compra) throw new ErrorApp(500, 'A compra foi criada, mas não pôde ser consultada.');
        return compra;
    }

    async listaCompras(id_cliente: number): Promise<Compra[]> {

        const linhas = await executarComandoSQL<RowDataPacket[]>(
            `SELECT * FROM compra
            WHERE id_cliente = ?
            ORDER BY id_compra`,
            [id_cliente]
        );

        return linhas.map((linha) => {
            return new Compra(
                linha.id_compra,
                linha.id_cliente,
                linha.data,
                linha.status,
                Number(linha.valor_total),
                Number(linha.sub_total),
                Number(linha.valor_frete),
                linha.id_pagamento
            );
        });
    }

    async listaCompraID(
        id_cliente: number,
        id_compra: number
    ): Promise<Compra | undefined> {

        const linhas = await executarComandoSQL<RowDataPacket[]>(
            `SELECT * FROM compra
            WHERE id_compra = ? AND id_cliente = ?`,
            [id_compra, id_cliente]
        );

        if (linhas.length === 0) {
            return undefined;
        }

        const linha = linhas[0];

        return new Compra(
            linha.id_compra,
            linha.id_cliente,
            linha.data,
            linha.status,
            Number(linha.valor_total),
            Number(linha.sub_total),
            Number(linha.valor_frete),
            linha.id_pagamento
        );
    }

    async cancelarCompra(id_cliente: number, id_compra: number){
        const conexao = await banco.getConnection();
        try {
            await conexao.beginTransaction();
            const [compras] = await conexao.execute<RowDataPacket[]>(
                'SELECT status FROM compra WHERE id_compra = ? AND id_cliente = ? FOR UPDATE',
                [id_compra, id_cliente]
            );
            if (compras.length === 0) throw new ErrorApp(404, 'Compra não encontrada.');
            if (compras[0].status !== 'Em aberto') throw new ErrorApp(409, 'Apenas compras em aberto podem ser canceladas.');

            const [itens] = await conexao.execute<RowDataPacket[]>(
                'SELECT id_produto, quantidade FROM item_compra WHERE id_compra = ?',
                [id_compra]
            );
            await conexao.execute(
                `UPDATE compra SET status = 'Cancelado'
                 WHERE id_compra = ? AND id_cliente = ? AND status = 'Em aberto'`,
                [id_compra, id_cliente]
            );
            for (const item of itens) {
                await conexao.execute(
                    'UPDATE produto SET estoque = estoque + ? WHERE id_produto = ?',
                    [item.quantidade, item.id_produto]
                );
            }
            await conexao.commit();
        } catch (erro) {
            await conexao.rollback();
            throw erro;
        } finally {
            conexao.release();
        }

        return this.listaCompraID(id_cliente, id_compra);
    }

    async listaCompraPorId(id_compra: number): Promise<Compra | undefined> {
        const linhas = await executarComandoSQL<RowDataPacket[]>(
            `SELECT * FROM compra WHERE id_compra = ?`,
            [id_compra]
        );

        if (linhas.length === 0) return undefined;

        const linha = linhas[0];
        return new Compra(
            linha.id_compra,
            linha.id_cliente,
            linha.data,
            linha.status,
            Number(linha.valor_total),
            Number(linha.sub_total),
            Number(linha.valor_frete),
            linha.id_pagamento
        );
    }

    async atualizaStatus(id_compra: number, status: string, statusAtual: string): Promise<Compra | undefined> {
        const resultado = await executarComandoSQL<ResultSetHeader>(
            `UPDATE compra SET status = ? WHERE id_compra = ? AND status = ?`,
            [status, id_compra, statusAtual]
        );

        if (resultado.affectedRows === 0) return undefined;
        return this.listaCompraPorId(id_compra);
    }
}
