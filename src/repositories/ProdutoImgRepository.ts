import { ProdutoImg } from "../models/ProdutoImg";
import banco, { executarComandoSQL } from "../database/mysql";
import { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { ErrorApp } from '../models/Error';

export class ProdutoImgRepository {
    private static instance: ProdutoImgRepository
    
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

    private constructor(){}

    public static getInstance(): ProdutoImgRepository{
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
            `SELECT * FROM produto_img WHERE id_produto = ?`,
            [id_produto]
        );

        return linhas.map((linha: any) => this.mapearImagem(linha));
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
            await conexao.execute('SELECT id_produto FROM produto WHERE id_produto = ? FOR UPDATE', [imagem.id_produto]);
            const [linhas] = await conexao.execute<RowDataPacket[]>(
                'SELECT COUNT(*) AS total FROM produto_img WHERE id_produto = ?', [imagem.id_produto]
            );
            if (Number(linhas[0].total) >= 4) throw new ErrorApp(409, 'Um produto pode ter no máximo 4 imagens.');
            if (imagem.capa) {
                await conexao.execute('UPDATE produto_img SET capa = FALSE WHERE id_produto = ?', [imagem.id_produto]);
            }
            const [insercao] = await conexao.execute<ResultSetHeader>(
                'INSERT INTO produto_img (id_produto, url_img, capa) VALUES (?, ?, ?)',
                [imagem.id_produto, imagem.url_img, imagem.capa]
            );
            const [resultado] = await conexao.execute<RowDataPacket[]>(
                'SELECT * FROM produto_img WHERE id_img_produto = ?', [insercao.insertId]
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

    async deletarImagem(id_img_produto: number): Promise<boolean> {
        await executarComandoSQL(
            "DELETE FROM produto_img WHERE id_img_produto = ?",
            [id_img_produto]
        );

        const resultado = await executarComandoSQL(
            "SELECT id_img_produto FROM produto_img WHERE id_img_produto = ?",
            [id_img_produto]
        );

        return resultado.length === 0;
    }

    async deletarImagensPorProduto(id_produto: number): Promise<boolean> {
        await executarComandoSQL(
            "DELETE FROM produto_img WHERE id_produto = ?",
            [id_produto]
        );

        return true;
    }

    async substituirImagensDoProduto(id_produto: number, imagens: ProdutoImg[]): Promise<ProdutoImg[]>{
        const conexao = await banco.getConnection();
        const imagensSalvas: ProdutoImg[] = [];
        try {
            await conexao.beginTransaction();
            const [produtos] = await conexao.execute<RowDataPacket[]>(
                'SELECT id_produto FROM produto WHERE id_produto = ? FOR UPDATE', [id_produto]
            );
            if (!produtos.length) throw new ErrorApp(404, 'Produto não encontrado.');
            await conexao.execute('DELETE FROM produto_img WHERE id_produto = ?', [id_produto]);
            for (const imagem of imagens) {
                const [insercao] = await conexao.execute<ResultSetHeader>(
                    'INSERT INTO produto_img (id_produto, url_img, capa) VALUES (?, ?, ?)',
                    [id_produto, imagem.url_img, imagem.capa]
                );
                imagensSalvas.push(new ProdutoImg(insercao.insertId, id_produto, imagem.url_img, imagem.capa));
            }
            await conexao.commit();
            return imagensSalvas;
        } catch (erro) {
            await conexao.rollback();
            throw erro;
        } finally {
            conexao.release();
        }
    }
}
