import { ProdutoImg } from "../models/ProdutoImg";
import banco, { executarComandoSQL } from "../database/mysql";
import { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { ErrorApp } from '../models/Error';

export class ProdutoImgRepository {
    private static instance: ProdutoImgRepository;

    static getCreateTableQuery(): string {
        return `
        CREATE TABLE IF NOT EXISTS produto_img (
            id_img_produto INT AUTO_INCREMENT PRIMARY KEY,
            id_produto INT NOT NULL,
            url_img VARCHAR(500) NOT NULL,
            capa BOOLEAN NOT NULL DEFAULT FALSE,

            CONSTRAINT fk_produto_img_produto
                FOREIGN KEY (id_produto)
                REFERENCES produto(id_produto)
        ) ENGINE=InnoDB;
        `;
    }

    private constructor() {}

    public static getInstance(): ProdutoImgRepository {
        if (!this.instance) {
            this.instance = new ProdutoImgRepository();
        }
        return this.instance;
    }

    private mapearImagem(linha: any): ProdutoImg {
        return new ProdutoImg(
            linha.id_img_produto,
            linha.id_produto,
            linha.url_img,
            Boolean(linha.capa)
        );
    }

    async listaImagensPorProduto(id_produto: number): Promise<ProdutoImg[]> {
        const linhas = await executarComandoSQL(
            `SELECT * FROM produto_img
             WHERE id_produto = ?
             ORDER BY capa DESC, id_img_produto ASC`,
            [id_produto]
        );

        return linhas.map((linha: any) => this.mapearImagem(linha));
    }

    async listaImagensPorProdutos(ids: number[]): Promise<Map<number, ProdutoImg[]>> {
        const mapa = new Map<number, ProdutoImg[]>();
        if (ids.length === 0) {
            return mapa;
        }

        const placeholders = ids.map(() => '?').join(', ');
        const linhas = await executarComandoSQL<RowDataPacket[]>(
            `SELECT * FROM produto_img
             WHERE id_produto IN (${placeholders})
             ORDER BY id_produto ASC, capa DESC, id_img_produto ASC`,
            ids
        );

        for (const linha of linhas) {
            const img = this.mapearImagem(linha);
            const lista = mapa.get(img.id_produto);
            if (lista) {
                lista.push(img);
            } else {
                mapa.set(img.id_produto, [img]);
            }
        }

        return mapa;
    }

    async listaImagemPorId(id_img_produto: number): Promise<ProdutoImg | null> {
        const resultado = await executarComandoSQL(
            `SELECT * FROM produto_img WHERE id_img_produto = ?`,
            [id_img_produto]
        );

        return resultado.length > 0 ? this.mapearImagem(resultado[0]) : null;
    }

    async cadastraImagem(imagem: ProdutoImg): Promise<ProdutoImg | null> {
        const conexao = await banco.getConnection();
        try {
            await conexao.beginTransaction();
            const [produtos] = await conexao.execute<RowDataPacket[]>(
                'SELECT id_produto FROM produto WHERE id_produto = ? FOR UPDATE',
                [imagem.id_produto]
            );
            if (produtos.length === 0) {
                throw new ErrorApp(404, 'Produto não encontrado.', 'PRODUTO_NAO_ENCONTRADO');
            }

            const [linhas] = await conexao.execute<RowDataPacket[]>(
                'SELECT COUNT(*) AS total FROM produto_img WHERE id_produto = ?',
                [imagem.id_produto]
            );
            const totalAtual = Number(linhas[0].total);
            if (totalAtual >= 4) {
                throw new ErrorApp(422, 'Um produto pode ter no máximo 4 imagens.', 'LIMITE_IMAGENS_EXCEDIDO');
            }

            const definirComoCapa = imagem.capa || totalAtual === 0;
            if (definirComoCapa) {
                await conexao.execute(
                    'UPDATE produto_img SET capa = FALSE WHERE id_produto = ?',
                    [imagem.id_produto]
                );
            }

            const [insercao] = await conexao.execute<ResultSetHeader>(
                'INSERT INTO produto_img (id_produto, url_img, capa) VALUES (?, ?, ?)',
                [imagem.id_produto, imagem.url_img, definirComoCapa]
            );
            const [resultado] = await conexao.execute<RowDataPacket[]>(
                'SELECT * FROM produto_img WHERE id_img_produto = ?',
                [insercao.insertId]
            );
            await conexao.commit();
            return resultado.length ? this.mapearImagem(resultado[0]) : null;
        } catch (erro) {
            await conexao.rollback();
            throw erro;
        } finally {
            conexao.release();
        }
    }

    async definirCapa(id_produto: number, id_img_produto: number): Promise<ProdutoImg> {
        const conexao = await banco.getConnection();
        try {
            await conexao.beginTransaction();
            const [produtos] = await conexao.execute<RowDataPacket[]>(
                'SELECT id_produto FROM produto WHERE id_produto = ? FOR UPDATE',
                [id_produto]
            );
            if (produtos.length === 0) {
                throw new ErrorApp(404, 'Produto não encontrado.', 'PRODUTO_NAO_ENCONTRADO');
            }

            const [imagens] = await conexao.execute<RowDataPacket[]>(
                'SELECT * FROM produto_img WHERE id_img_produto = ?',
                [id_img_produto]
            );
            if (imagens.length === 0 || Number(imagens[0].id_produto) !== id_produto) {
                throw new ErrorApp(404, 'Imagem não encontrada para este produto.', 'IMAGEM_NAO_ENCONTRADA');
            }

            await conexao.execute('UPDATE produto_img SET capa = FALSE WHERE id_produto = ?', [id_produto]);
            await conexao.execute('UPDATE produto_img SET capa = TRUE WHERE id_img_produto = ?', [id_img_produto]);

            const [atualizada] = await conexao.execute<RowDataPacket[]>(
                'SELECT * FROM produto_img WHERE id_img_produto = ?',
                [id_img_produto]
            );
            await conexao.commit();
            return this.mapearImagem(atualizada[0]);
        } catch (erro) {
            await conexao.rollback();
            throw erro;
        } finally {
            conexao.release();
        }
    }

    async deletarImagem(id_produto: number, id_img_produto: number): Promise<{ url_img: string }> {
        const conexao = await banco.getConnection();
        try {
            await conexao.beginTransaction();
            const [produtos] = await conexao.execute<RowDataPacket[]>(
                'SELECT id_produto FROM produto WHERE id_produto = ? FOR UPDATE',
                [id_produto]
            );
            if (produtos.length === 0) {
                throw new ErrorApp(404, 'Produto não encontrado.', 'PRODUTO_NAO_ENCONTRADO');
            }

            const [imagens] = await conexao.execute<RowDataPacket[]>(
                'SELECT * FROM produto_img WHERE id_img_produto = ?',
                [id_img_produto]
            );
            if (imagens.length === 0) {
                throw new ErrorApp(404, 'Imagem não encontrada.', 'IMAGEM_NAO_ENCONTRADA');
            }
            const img = imagens[0];
            if (Number(img.id_produto) !== id_produto) {
                throw new ErrorApp(404, 'A imagem não pertence a este produto.', 'IMAGEM_NAO_ENCONTRADA');
            }

            await conexao.execute('DELETE FROM produto_img WHERE id_img_produto = ?', [id_img_produto]);

            if (Boolean(img.capa)) {
                const [restantes] = await conexao.execute<RowDataPacket[]>(
                    'SELECT id_img_produto FROM produto_img WHERE id_produto = ? ORDER BY id_img_produto ASC LIMIT 1',
                    [id_produto]
                );
                if (restantes.length > 0) {
                    await conexao.execute(
                        'UPDATE produto_img SET capa = TRUE WHERE id_img_produto = ?',
                        [restantes[0].id_img_produto]
                    );
                }
            }

            await conexao.commit();
            return { url_img: String(img.url_img) };
        } catch (erro) {
            await conexao.rollback();
            throw erro;
        } finally {
            conexao.release();
        }
    }

    async deletarImagensPorProduto(id_produto: number): Promise<boolean> {
        await executarComandoSQL(
            "DELETE FROM produto_img WHERE id_produto = ?",
            [id_produto]
        );

        return true;
    }

    async substituirImagensDoProduto(id_produto: number, imagens: ProdutoImg[]): Promise<{ imagensSalvas: ProdutoImg[]; urlsAntigas: string[] }> {
        const conexao = await banco.getConnection();
        const imagensSalvas: ProdutoImg[] = [];
        try {
            await conexao.beginTransaction();
            const [produtos] = await conexao.execute<RowDataPacket[]>(
                'SELECT id_produto FROM produto WHERE id_produto = ? FOR UPDATE',
                [id_produto]
            );
            if (!produtos.length) throw new ErrorApp(404, 'Produto não encontrado.', 'PRODUTO_NAO_ENCONTRADO');

            const [antigas] = await conexao.execute<RowDataPacket[]>(
                'SELECT url_img FROM produto_img WHERE id_produto = ?',
                [id_produto]
            );
            const urlsAntigas = antigas.map((a) => String(a.url_img));

            await conexao.execute('DELETE FROM produto_img WHERE id_produto = ?', [id_produto]);
            for (let i = 0; i < imagens.length; i++) {
                const imagem = imagens[i];
                const capa = imagens.some((img) => img.capa) ? imagem.capa : i === 0;
                const [insercao] = await conexao.execute<ResultSetHeader>(
                    'INSERT INTO produto_img (id_produto, url_img, capa) VALUES (?, ?, ?)',
                    [id_produto, imagem.url_img, capa]
                );
                imagensSalvas.push(new ProdutoImg(insercao.insertId, id_produto, imagem.url_img, capa));
            }
            await conexao.commit();
            return { imagensSalvas, urlsAntigas };
        } catch (erro) {
            await conexao.rollback();
            throw erro;
        } finally {
            conexao.release();
        }
    }
}
