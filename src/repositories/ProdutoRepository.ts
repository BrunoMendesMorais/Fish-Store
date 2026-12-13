import { Produto } from "../models/Produto";
import banco, { executarComandoSQL } from "../database/mysql";
import { ResultSetHeader, RowDataPacket } from 'mysql2/promise';

export interface FiltrosProduto {
    apenasAtivos?: boolean;
    busca?: string;
    id_categoria?: number;
    status?: string;
    page?: number;
    size?: number;
}

export interface ResultadoExclusaoProduto {
    encontrado: boolean;
    softDelete: boolean;
    urlsRemovidas: string[];
}

export class ProdutoRepository {
    private static instance: ProdutoRepository;

    private constructor() {}

    static getCreateTableQuery(): string {
        return `
        CREATE TABLE IF NOT EXISTS produto (
            id_produto INT AUTO_INCREMENT PRIMARY KEY,
            nome VARCHAR(150) NOT NULL,
            descricao TEXT,
            preco_unidade DECIMAL(10,2) NOT NULL,
            preco_final_unidade DECIMAL(10,2) NOT NULL,
            desconto DECIMAL(10,2) NOT NULL DEFAULT 0.00,
            id_categoria INT NOT NULL,
            estoque INT NOT NULL DEFAULT 0,
            status VARCHAR(30) NOT NULL DEFAULT 'ativo',

            CONSTRAINT fk_produto_categoria
                FOREIGN KEY (id_categoria)
                REFERENCES categoria(id_categoria),
            CONSTRAINT chk_produto_preco_unidade CHECK (preco_unidade >= 0),
            CONSTRAINT chk_produto_desconto CHECK (desconto >= 0 AND desconto <= preco_unidade),
            CONSTRAINT chk_produto_preco_final CHECK (preco_final_unidade >= 0),
            CONSTRAINT chk_produto_estoque CHECK (estoque >= 0)
        ) ENGINE=InnoDB;
        `;
    }

    public static getInstance(): ProdutoRepository {
        if (!this.instance) {
            this.instance = new ProdutoRepository();
        }
        return this.instance;
    }

    private mapearProduto(linha: any): Produto {
        return new Produto(
            linha.id_produto,
            linha.nome,
            linha.descricao ?? null,
            Number(linha.preco_unidade),
            Number(linha.preco_final_unidade),
            Number(linha.desconto ?? 0),
            linha.id_categoria,
            linha.estoque,
            linha.status
        );
    }

    async listarComFiltros(filtros: FiltrosProduto): Promise<{ itens: Produto[]; total: number }> {
        const condicoes: string[] = [];
        const valores: any[] = [];

        if (filtros.apenasAtivos) {
            condicoes.push("status = 'ativo'");
        } else if (filtros.status) {
            condicoes.push("status = ?");
            valores.push(filtros.status);
        }

        if (filtros.id_categoria !== undefined) {
            condicoes.push("id_categoria = ?");
            valores.push(filtros.id_categoria);
        }

        if (filtros.busca && filtros.busca.trim()) {
            const termo = `%${filtros.busca.trim()}%`;
            condicoes.push("(LOWER(nome) LIKE LOWER(?) OR LOWER(COALESCE(descricao, '')) LIKE LOWER(?))");
            valores.push(termo, termo);
        }

        const whereSql = condicoes.length > 0 ? `WHERE ${condicoes.join(' AND ')}` : '';

        const [contagem] = await executarComandoSQL<RowDataPacket[]>(
            `SELECT COUNT(*) AS total FROM produto ${whereSql}`,
            valores
        );
        const total = Number(contagem?.total ?? 0);

        let paginacaoSql = '';
        if (
            filtros.page !== undefined &&
            filtros.size !== undefined &&
            Number.isInteger(filtros.page) &&
            Number.isInteger(filtros.size) &&
            filtros.page > 0 &&
            filtros.size > 0
        ) {
            const offset = (filtros.page - 1) * filtros.size;
            paginacaoSql = ` LIMIT ${filtros.size} OFFSET ${offset}`;
        }

        const linhas = await executarComandoSQL<RowDataPacket[]>(
            `SELECT * FROM produto ${whereSql} ORDER BY id_produto ASC${paginacaoSql}`,
            valores
        );

        return {
            itens: linhas.map((linha) => this.mapearProduto(linha)),
            total
        };
    }

    async listaProduto(): Promise<Produto[]> {
        const { itens } = await this.listarComFiltros({ apenasAtivos: true });
        return itens;
    }

    async listaProdutoPorId(id: number): Promise<Produto | null> {
        const resultado = await executarComandoSQL(
            `SELECT * FROM produto WHERE id_produto = ?`,
            [id]
        );
        return resultado.length > 0 ? this.mapearProduto(resultado[0]) : null;
    }

    async listaProdutoPorCategoria(id_categoria: number): Promise<Produto[]> {
        const { itens } = await this.listarComFiltros({ apenasAtivos: true, id_categoria });
        return itens;
    }

    async listarSemelhantes(id_produto: number, id_categoria: number, limite = 4): Promise<Produto[]> {
        const limiteSeguro = Math.max(1, Math.min(20, Math.trunc(limite)));
        const linhas = await executarComandoSQL<RowDataPacket[]>(
            `SELECT * FROM produto
             WHERE id_produto <> ? AND status = 'ativo' AND estoque > 0
             ORDER BY (id_categoria = ?) DESC, id_produto ASC
             LIMIT ${limiteSeguro}`,
            [id_produto, id_categoria]
        );
        return linhas.map((linha) => this.mapearProduto(linha));
    }

    async cadastrarProduto(produto: Produto): Promise<Produto | null> {
        const insercao = await executarComandoSQL<ResultSetHeader>(
            `INSERT INTO produto (nome, descricao, preco_unidade, preco_final_unidade, desconto, id_categoria, estoque, status)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                produto.nome,
                produto.descricao ?? null,
                produto.preco_unidade,
                produto.preco_final_unidade,
                produto.desconto,
                produto.id_categoria,
                produto.estoque,
                produto.status
            ]
        );
        const resultado = await executarComandoSQL(
            `SELECT * FROM produto WHERE id_produto = ?`,
            [insercao.insertId]
        );
        return resultado.length > 0 ? this.mapearProduto(resultado[0]) : null;
    }

    async atualizarProduto(produto: Produto): Promise<boolean> {
        await executarComandoSQL(
            `UPDATE produto
             SET
                nome = ?,
                descricao = ?,
                preco_unidade = ?,
                preco_final_unidade = ?,
                desconto = ?,
                id_categoria = ?,
                estoque = ?,
                status = ?
             WHERE id_produto = ?`,
            [
                produto.nome,
                produto.descricao ?? null,
                produto.preco_unidade,
                produto.preco_final_unidade,
                produto.desconto,
                produto.id_categoria,
                produto.estoque,
                produto.status,
                produto.id_produto
            ]
        );
        const resultado = await executarComandoSQL(
            `SELECT id_produto FROM produto WHERE id_produto = ?`,
            [produto.id_produto]
        );
        return resultado.length > 0;
    }

    async deletarProduto(id: number): Promise<ResultadoExclusaoProduto> {
        const conexao = await banco.getConnection();
        try {
            await conexao.beginTransaction();
            const [produtos] = await conexao.execute<RowDataPacket[]>(
                'SELECT id_produto FROM produto WHERE id_produto = ? FOR UPDATE',
                [id]
            );
            if (!produtos.length) {
                await conexao.rollback();
                return { encontrado: false, softDelete: false, urlsRemovidas: [] };
            }
            const [pedidos] = await conexao.execute<RowDataPacket[]>(
                'SELECT id_item FROM item_compra WHERE id_produto = ? LIMIT 1',
                [id]
            );
            if (pedidos.length) {
                await conexao.execute("UPDATE produto SET status = 'inativo' WHERE id_produto = ?", [id]);
                await conexao.commit();
                return { encontrado: true, softDelete: true, urlsRemovidas: [] };
            }

            const [imgs] = await conexao.execute<RowDataPacket[]>(
                'SELECT url_img FROM produto_img WHERE id_produto = ?',
                [id]
            );
            const urlsRemovidas = imgs.map((i) => String(i.url_img));

            await conexao.execute('DELETE FROM carrinho_itens WHERE id_produto = ?', [id]);
            await conexao.execute('DELETE FROM produto_img WHERE id_produto = ?', [id]);
            await conexao.execute<ResultSetHeader>('DELETE FROM produto WHERE id_produto = ?', [id]);
            await conexao.commit();
            return { encontrado: true, softDelete: false, urlsRemovidas };
        } catch (erro) {
            await conexao.rollback();
            throw erro;
        } finally {
            conexao.release();
        }
    }

    async atualizarStatus(id: number, status: string): Promise<boolean> {
        await executarComandoSQL(
            `UPDATE produto SET status = ? WHERE id_produto = ?`,
            [status, id]
        );
        const resultado = await executarComandoSQL(
            `SELECT id_produto FROM produto WHERE id_produto = ?`,
            [id]
        );
        return resultado.length > 0;
    }

    async atualizarEstoque(id: number, estoque: number): Promise<boolean> {
        await executarComandoSQL(
            `UPDATE produto SET estoque = ? WHERE id_produto = ?`,
            [estoque, id]
        );
        const resultado = await executarComandoSQL(
            `SELECT id_produto FROM produto WHERE id_produto = ?`,
            [id]
        );
        return resultado.length > 0;
    }
}
