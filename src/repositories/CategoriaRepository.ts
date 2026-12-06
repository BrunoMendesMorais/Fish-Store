
import { Categoria } from "../models/Categoria";
import { executarComandoSQL } from "../database/mysql";
import { ResultSetHeader } from 'mysql2/promise';


export class CategoriaRepository {
    private static instance: CategoriaRepository

    private constructor() {}

    static getCreateTableQuery(): string {
        return `
        CREATE TABLE IF NOT EXISTS categoria (
            id_categoria INT AUTO_INCREMENT PRIMARY KEY,
            nome VARCHAR(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
            CONSTRAINT uq_categoria_nome UNIQUE (nome)
        ) ENGINE=InnoDB;
        `;
    }

    public static getInstance(): CategoriaRepository{
        if(!this.instance){
            this.instance =  new CategoriaRepository;
        }
        return this.instance;
    }

    private mapearCategoria(linha: any): Categoria {
        return new Categoria(
            linha.id_categoria,
            linha.nome
        );
    }

    async listaCategorias(): Promise<Categoria[]> {
        const linhas = await executarComandoSQL(
            `SELECT id_categoria, nome
            FROM categoria`,
            []
        );

        const categorias: Categoria[] = linhas.map((linha: any) => {
            return this.mapearCategoria(linha);
        });

        return categorias;
    }

    async listaCategoriaPorId(id: number): Promise <Categoria | null>{
        const resultado = await executarComandoSQL(
            `SELECT id_categoria, nome
            FROM categoria
            WHERE id_categoria = ?`,
            [id]
        );

        return resultado.length > 0 ? this.mapearCategoria(resultado[0]) : null;
    }

    async existeCategoriaPorNome(nome: string): Promise<boolean>{
        const resultado = await executarComandoSQL(
            `SELECT id_categoria from categoria WHERE LOWER(nome) = LOWER(?)`,
            [nome]
        );

        return resultado.length > 0;
        
    }

    async existeOutraCategoriaComNome(nome: string, id: number): Promise<boolean>{
        const resultado = await executarComandoSQL(
            `SELECT id_categoria
            FROM categoria
            WHERE LOWER(nome) = LOWER(?)
            AND id_categoria <> ?`,
            [nome, id]
        );
        return resultado.length > 0;
    }

    async cadastraCategoria(categoria: Categoria): Promise<Categoria | null>{
        const insercao = await executarComandoSQL<ResultSetHeader>(
            `INSERT INTO categoria (nome)
            VALUES (?)`,
            [categoria.nome]
        );

        const resultado = await executarComandoSQL(
            `SELECT id_categoria, nome
            FROM categoria
            WHERE id_categoria = ?`,
            [insercao.insertId]
        );

        return resultado.length > 0 ? this.mapearCategoria(resultado[0]): null;
    }

    async atualizarCategoria(categoria: Categoria): Promise<boolean>{
        const resultado = await executarComandoSQL<import('mysql2/promise').ResultSetHeader>(
            `UPDATE categoria
            SET nome = ?
            WHERE id_categoria = ?`,
            [
                categoria.nome,
                categoria.id_categoria
            ]
        );

        if (resultado.affectedRows > 0) return true;

        const categoriaAtual = await this.listaCategoriaPorId(categoria.id_categoria);
        return categoriaAtual !== null;
    }

    async possuiProdutosAssociados(id: number): Promise<boolean>{
        const resultado = await executarComandoSQL(
            `SELECT id_produto
            FROM produto
            WHERE id_categoria = ?
            LIMIT 1`,
            [id]
        );

        return resultado.length > 0;
    }

    async excluirCategoria(id: number): Promise<boolean>{
        const resultado = await executarComandoSQL<import('mysql2/promise').ResultSetHeader>(
            `DELETE FROM categoria
            WHERE id_categoria = ?
            AND NOT EXISTS (
                SELECT 1 FROM produto WHERE produto.id_categoria = categoria.id_categoria
            )`,
            [id]
        );

        return resultado.affectedRows > 0;
    }

}
