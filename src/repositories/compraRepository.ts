import { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import banco, { executarComandoSQL } from '../database/mysql';
import { Compra } from '../models/compra';
import { ErrorApp } from '../models/Error';
import { EnderecoCompra } from '../models/EnderecoCompra';
import { ItemCompra } from '../models/itemCompra';
import { ItemCompraRepository } from './itemCompraRepository';
import { EnderecoCompraRepository } from './EnderecoCompraRepository';
import { paraIso8601 } from '../utils/datas';

export interface ItemSolicitadoCompra {
    id_produto: number;
    quantidade: number;
}

export class CompraRepository {
    private static instance: CompraRepository;
    private constructor() {}

    static getCreateTableQuery(): string {
        return `
        CREATE TABLE IF NOT EXISTS compra (
            id_compra INT AUTO_INCREMENT PRIMARY KEY,
            id_cliente INT NOT NULL,
            data DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            data_entrega DATETIME NULL,
            status VARCHAR(30) NOT NULL DEFAULT 'Em-aberto',
            valor_total DECIMAL(10,2) NOT NULL,
            sub_total DECIMAL(10,2) NOT NULL,
            valor_frete DECIMAL(10,2) NOT NULL DEFAULT 0.00,
            id_pagamento INT NULL,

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

    private async enriquecerCompras(linhas: RowDataPacket[]): Promise<Compra[]> {
        if (linhas.length === 0) {
            return [];
        }

        const idsCompra = linhas.map((l) => Number(l.id_compra));
        const [enderecosMap, itensMap] = await Promise.all([
            EnderecoCompraRepository.buscarPorCompras(idsCompra),
            ItemCompraRepository.getInstance().listaItensPorCompras(idsCompra)
        ]);

        return linhas.map((linha) => {
            const idCompra = Number(linha.id_compra);
            return new Compra(
                idCompra,
                Number(linha.id_cliente),
                paraIso8601(linha.data) ?? String(linha.data),
                String(linha.status),
                Number(linha.valor_total),
                Number(linha.sub_total),
                Number(linha.valor_frete),
                linha.id_pagamento !== null && linha.id_pagamento !== undefined ? Number(linha.id_pagamento) : null,
                paraIso8601(linha.data_entrega),
                linha.nome_cliente ? String(linha.nome_cliente) : undefined,
                enderecosMap.get(idCompra) ?? null,
                itensMap.get(idCompra) ?? []
            );
        });
    }

    async finalizarCompra(
        id_cliente: number,
        id_endereco: number,
        itensSolicitados?: ItemSolicitadoCompra[],
        origemCarrinho: boolean = true
    ): Promise<Compra> {
        const conexao = await banco.getConnection();
        let idCompra = 0;

        try {
            await conexao.beginTransaction();

            const [usuarios] = await conexao.execute<RowDataPacket[]>(
                'SELECT ativo FROM usuario WHERE id_cliente = ? FOR UPDATE',
                [id_cliente]
            );
            if (usuarios.length === 0) {
                throw new ErrorApp(404, 'Cliente não encontrado.', 'USUARIO_NAO_ENCONTRADO');
            }
            if (!Boolean(usuarios[0].ativo)) {
                throw new ErrorApp(403, 'Conta inativa não pode finalizar compras.', 'CONTA_INATIVA');
            }

            const [enderecos] = await conexao.execute<RowDataPacket[]>(
                `SELECT cep, cidade, uf, bairro, logradouro, numero
                 FROM endereco_cliente WHERE id_endereco = ? AND id_cliente = ? FOR UPDATE`,
                [id_endereco, id_cliente]
            );
            if (enderecos.length === 0) {
                throw new ErrorApp(404, 'Endereço não encontrado para este cliente.', 'ENDERECO_NAO_ENCONTRADO');
            }

            // Pagamento automático padrão (nunca exigido do cliente na requisição)
            const [pagamentos] = await conexao.execute<RowDataPacket[]>(
                `SELECT id_pagamento FROM tipo_pagamento
                 ORDER BY (nome = 'Padrão') DESC, id_pagamento ASC
                 LIMIT 1`
            );
            const idPagamentoPadrao = pagamentos.length > 0 ? Number(pagamentos[0].id_pagamento) : null;

            interface ItemParaCompra {
                id_produto: number;
                quantidade: number;
                nome: string;
                preco_unidade: number;
                desconto: number;
                estoque: number;
                status: string;
            }

            let itensParaCompra: ItemParaCompra[] = [];
            let idsProdutosParaRemoverDoCarrinho: number[] = [];

            if (itensSolicitados && itensSolicitados.length > 0) {
                const mapaQtd = new Map<number, number>();
                for (const item of itensSolicitados) {
                    mapaQtd.set(item.id_produto, (mapaQtd.get(item.id_produto) ?? 0) + item.quantidade);
                }
                const idsOrdenados = Array.from(mapaQtd.keys()).sort((a, b) => a - b);
                idsProdutosParaRemoverDoCarrinho = idsOrdenados;

                const placeholders = idsOrdenados.map(() => '?').join(', ');
                const [produtos] = await conexao.execute<RowDataPacket[]>(
                    `SELECT id_produto, nome, preco_unidade, desconto, estoque, status
                     FROM produto
                     WHERE id_produto IN (${placeholders})
                     ORDER BY id_produto
                     FOR UPDATE`,
                    idsOrdenados
                );

                const mapaProdutos = new Map<number, RowDataPacket>();
                for (const p of produtos) {
                    mapaProdutos.set(Number(p.id_produto), p);
                }

                for (const idProd of idsOrdenados) {
                    const p = mapaProdutos.get(idProd);
                    if (!p) {
                        throw new ErrorApp(404, `Produto #${idProd} não encontrado.`, 'PRODUTO_NAO_ENCONTRADO');
                    }
                    itensParaCompra.push({
                        id_produto: idProd,
                        quantidade: mapaQtd.get(idProd)!,
                        nome: String(p.nome),
                        preco_unidade: Number(p.preco_unidade),
                        desconto: Number(p.desconto ?? 0),
                        estoque: Number(p.estoque),
                        status: String(p.status)
                    });
                }
            } else {
                const [itensCarrinho] = await conexao.execute<RowDataPacket[]>(
                    `SELECT ci.id_produto, ci.quantidade, p.nome, p.preco_unidade,
                            p.desconto, p.estoque, p.status
                     FROM carrinho_itens ci
                     INNER JOIN produto p ON p.id_produto = ci.id_produto
                     WHERE ci.id_cliente = ?
                     ORDER BY ci.id_produto
                     FOR UPDATE`,
                    [id_cliente]
                );
                if (itensCarrinho.length === 0) {
                    throw new ErrorApp(422, 'O carrinho está vazio.', 'CARRINHO_VAZIO');
                }
                itensParaCompra = itensCarrinho.map((item) => ({
                    id_produto: Number(item.id_produto),
                    quantidade: Number(item.quantidade),
                    nome: String(item.nome),
                    preco_unidade: Number(item.preco_unidade),
                    desconto: Number(item.desconto ?? 0),
                    estoque: Number(item.estoque),
                    status: String(item.status)
                }));
            }

            let subTotalBruto = 0;
            let valorTotalLiquido = 0;

            for (const item of itensParaCompra) {
                if (item.status !== 'ativo') {
                    throw new ErrorApp(422, `O produto '${item.nome}' está indisponível.`, 'PRODUTO_INDISPONIVEL');
                }
                if (item.estoque < item.quantidade) {
                    throw new ErrorApp(
                        422,
                        `A quantidade solicitada excede o estoque disponível para '${item.nome}'.`,
                        'ESTOQUE_INSUFICIENTE',
                        [{ campo: 'quantidade', mensagem: `Estoque disponível: ${item.estoque} unidade(s).` }]
                    );
                }

                const precoLiquidoUnitario = Math.max(item.preco_unidade - item.desconto, 0);
                subTotalBruto += item.preco_unidade * item.quantidade;
                valorTotalLiquido += precoLiquidoUnitario * item.quantidade;
            }

            const subTotal = Number(subTotalBruto.toFixed(2));
            const valorFrete = 0;
            const valorTotal = Number((valorTotalLiquido + valorFrete).toFixed(2));

            const [insercao] = await conexao.execute<ResultSetHeader>(
                `INSERT INTO compra (id_cliente, status, valor_total, sub_total, valor_frete, id_pagamento)
                 VALUES (?, 'Em-aberto', ?, ?, ?, ?)`,
                [id_cliente, valorTotal, subTotal, valorFrete, idPagamentoPadrao]
            );
            idCompra = insercao.insertId;

            const itemRepository = ItemCompraRepository.getInstance();
            for (const item of itensParaCompra) {
                const precoLiquidoUnitario = Number(Math.max(item.preco_unidade - item.desconto, 0).toFixed(2));
                const precoTotalProduto = Number((precoLiquidoUnitario * item.quantidade).toFixed(2));

                await itemRepository.insereItem(
                    new ItemCompra(
                        0,
                        idCompra,
                        item.id_produto,
                        item.quantidade,
                        item.preco_unidade,
                        item.desconto,
                        precoTotalProduto
                    ),
                    conexao
                );

                const [atualizacao] = await conexao.execute<ResultSetHeader>(
                    `UPDATE produto SET estoque = estoque - ?
                     WHERE id_produto = ? AND status = 'ativo' AND estoque >= ?`,
                    [item.quantidade, item.id_produto, item.quantidade]
                );
                if (atualizacao.affectedRows !== 1) {
                    throw new ErrorApp(
                        422,
                        `Estoque insuficiente para o produto '${item.nome}'.`,
                        'ESTOQUE_INSUFICIENTE'
                    );
                }
            }

            const endereco = enderecos[0];
            await EnderecoCompraRepository.inserir(
                new EnderecoCompra(
                    0,
                    idCompra,
                    endereco.cep,
                    endereco.cidade,
                    endereco.uf,
                    endereco.bairro,
                    endereco.logradouro,
                    endereco.numero
                ),
                conexao
            );

            if (!itensSolicitados || itensSolicitados.length === 0) {
                await conexao.execute('DELETE FROM carrinho_itens WHERE id_cliente = ?', [id_cliente]);
            } else if (origemCarrinho && idsProdutosParaRemoverDoCarrinho.length > 0) {
                const placeholders = idsProdutosParaRemoverDoCarrinho.map(() => '?').join(', ');
                await conexao.execute(
                    `DELETE FROM carrinho_itens WHERE id_cliente = ? AND id_produto IN (${placeholders})`,
                    [id_cliente, ...idsProdutosParaRemoverDoCarrinho]
                );
            }

            await conexao.commit();
        } catch (erro) {
            await conexao.rollback();
            throw erro;
        } finally {
            conexao.release();
        }

        const compra = await this.listaCompraPorId(idCompra);
        if (!compra) throw new ErrorApp(500, 'A compra foi criada, mas não pôde ser consultada.');
        return compra;
    }

    async listaCompras(id_cliente: number): Promise<Compra[]> {
        const linhas = await executarComandoSQL<RowDataPacket[]>(
            `SELECT c.*, u.nome AS nome_cliente
             FROM compra c
             INNER JOIN usuario u ON u.id_cliente = c.id_cliente
             WHERE c.id_cliente = ?
             ORDER BY c.data DESC, c.id_compra DESC`,
            [id_cliente]
        );

        return this.enriquecerCompras(linhas);
    }

    async listaCompraID(id_cliente: number, id_compra: number): Promise<Compra | undefined> {
        const linhas = await executarComandoSQL<RowDataPacket[]>(
            `SELECT c.*, u.nome AS nome_cliente
             FROM compra c
             INNER JOIN usuario u ON u.id_cliente = c.id_cliente
             WHERE c.id_compra = ? AND c.id_cliente = ?`,
            [id_compra, id_cliente]
        );

        const compras = await this.enriquecerCompras(linhas);
        return compras[0];
    }

    async listaTodasCompras(status?: string): Promise<Compra[]> {
        const condicao = status ? 'WHERE c.status = ?' : '';
        const valores = status ? [status] : [];

        const linhas = await executarComandoSQL<RowDataPacket[]>(
            `SELECT c.*, u.nome AS nome_cliente
             FROM compra c
             INNER JOIN usuario u ON u.id_cliente = c.id_cliente
             ${condicao}
             ORDER BY c.data DESC, c.id_compra DESC`,
            valores
        );

        return this.enriquecerCompras(linhas);
    }

    async listaCompraPorId(id_compra: number): Promise<Compra | undefined> {
        const linhas = await executarComandoSQL<RowDataPacket[]>(
            `SELECT c.*, u.nome AS nome_cliente
             FROM compra c
             INNER JOIN usuario u ON u.id_cliente = c.id_cliente
             WHERE c.id_compra = ?`,
            [id_compra]
        );

        const compras = await this.enriquecerCompras(linhas);
        return compras[0];
    }

    async cancelarCompra(id_cliente: number, id_compra: number, isAdmin: boolean = false): Promise<Compra> {
        const conexao = await banco.getConnection();
        try {
            await conexao.beginTransaction();
            const query = isAdmin
                ? 'SELECT id_compra, status FROM compra WHERE id_compra = ? FOR UPDATE'
                : 'SELECT id_compra, status FROM compra WHERE id_compra = ? AND id_cliente = ? FOR UPDATE';
            const params = isAdmin ? [id_compra] : [id_compra, id_cliente];

            const [compras] = await conexao.execute<RowDataPacket[]>(query, params);
            if (compras.length === 0) {
                throw new ErrorApp(404, 'Compra não encontrada.', 'PEDIDO_NAO_ENCONTRADO');
            }
            if (compras[0].status !== 'Em-aberto') {
                throw new ErrorApp(
                    422,
                    'Apenas compras com status Em-aberto podem ser canceladas.',
                    'TRANSICAO_STATUS_INVALIDA'
                );
            }

            const [itens] = await conexao.execute<RowDataPacket[]>(
                'SELECT id_produto, quantidade FROM item_compra WHERE id_compra = ?',
                [id_compra]
            );
            await conexao.execute(
                `UPDATE compra SET status = 'Cancelado' WHERE id_compra = ? AND status = 'Em-aberto'`,
                [id_compra]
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

        const atualizada = await this.listaCompraPorId(id_compra);
        if (!atualizada) throw new ErrorApp(404, 'Compra não encontrada.', 'PEDIDO_NAO_ENCONTRADO');
        return atualizada;
    }

    async atualizarStatusAdmin(id_compra: number, novoStatus: 'Entregue' | 'Cancelado'): Promise<Compra> {
        const conexao = await banco.getConnection();
        try {
            await conexao.beginTransaction();

            const [compras] = await conexao.execute<RowDataPacket[]>(
                'SELECT id_compra, status FROM compra WHERE id_compra = ? FOR UPDATE',
                [id_compra]
            );
            if (compras.length === 0) {
                throw new ErrorApp(404, 'Pedido não encontrado.', 'PEDIDO_NAO_ENCONTRADO');
            }

            const statusAtual = String(compras[0].status);
            if (statusAtual !== 'Em-aberto') {
                throw new ErrorApp(
                    422,
                    `Pedido com status '${statusAtual}' não permite alteração de status.`,
                    'TRANSICAO_STATUS_INVALIDA'
                );
            }

            if (novoStatus === 'Entregue') {
                await conexao.execute(
                    `UPDATE compra SET status = 'Entregue', data_entrega = NOW()
                     WHERE id_compra = ? AND status = 'Em-aberto'`,
                    [id_compra]
                );
            } else {
                const [itens] = await conexao.execute<RowDataPacket[]>(
                    'SELECT id_produto, quantidade FROM item_compra WHERE id_compra = ?',
                    [id_compra]
                );
                await conexao.execute(
                    `UPDATE compra SET status = 'Cancelado'
                     WHERE id_compra = ? AND status = 'Em-aberto'`,
                    [id_compra]
                );
                for (const item of itens) {
                    await conexao.execute(
                        'UPDATE produto SET estoque = estoque + ? WHERE id_produto = ?',
                        [item.quantidade, item.id_produto]
                    );
                }
            }

            await conexao.commit();
        } catch (erro) {
            await conexao.rollback();
            throw erro;
        } finally {
            conexao.release();
        }

        const atualizada = await this.listaCompraPorId(id_compra);
        if (!atualizada) throw new ErrorApp(404, 'Pedido não encontrado.', 'PEDIDO_NAO_ENCONTRADO');
        return atualizada;
    }
}
