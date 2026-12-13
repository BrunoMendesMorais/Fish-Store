import { Usuario } from "../models/Usuario";
import banco, { executarComandoSQL } from "../database/mysql";
import { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { randomBytes } from "node:crypto";

export interface EstadoAuthUsuario {
    token: string | null;
    ativo: boolean;
    adm: boolean;
}

export interface ResultadoExclusaoUsuario {
    inativado: boolean;
    linkImagemRemovida: string | null;
}

export class UsuarioRepository {
    private static instance: UsuarioRepository;

    static getCreateTableQuery(): string {
        return `
        CREATE TABLE IF NOT EXISTS usuario (
            id_cliente INT AUTO_INCREMENT PRIMARY KEY,
            email VARCHAR(150) NOT NULL UNIQUE,
            senha VARCHAR(255) NOT NULL,
            token VARCHAR(512) NULL,
            nome VARCHAR(100) NOT NULL,
            telefone VARCHAR(20) NOT NULL,
            adm BOOLEAN NOT NULL DEFAULT FALSE,
            link_imagem VARCHAR(500),
            ativo BOOLEAN NOT NULL DEFAULT TRUE
        ) ENGINE=InnoDB;
        `;
    }

    private constructor() { }

    public static getInstance(): UsuarioRepository {
        if (!this.instance) {
            this.instance = new UsuarioRepository();
        }
        return this.instance;
    }

    private mapearUsuario(linha: any): Usuario {
        return new Usuario(
            linha.id_cliente,
            linha.email,
            linha.senha ?? "",
            linha.token ?? null,
            linha.nome,
            linha.telefone ?? "",
            Boolean(linha.adm),
            linha.link_imagem ?? null,
            linha.ativo === undefined ? true : Boolean(linha.ativo)
        );
    }

    async listaUsuarios(): Promise<Usuario[]> {
        const linhas = await executarComandoSQL(
            `SELECT id_cliente, email, nome, telefone, adm, link_imagem, ativo
             FROM usuario
             ORDER BY id_cliente`,
            []
        );

        return linhas.map((linha: any) => this.mapearUsuario(linha));
    }

    async listaUsuarioPorId(id: number): Promise<Usuario | null> {
        const resultado = await executarComandoSQL(
            `SELECT id_cliente, email, nome, telefone, adm, link_imagem, ativo
             FROM usuario
             WHERE id_cliente = ?`,
            [id]
        );

        return resultado.length > 0 ? this.mapearUsuario(resultado[0]) : null;
    }

    async listaUsuarioPorEmail(email: string): Promise<Usuario | null> {
        const resultado = await executarComandoSQL(
            "SELECT * FROM usuario WHERE LOWER(email) = LOWER(?)",
            [email]
        );

        return resultado.length > 0 ? this.mapearUsuario(resultado[0]) : null;
    }

    async existeUsuarioPorEmail(email: string): Promise<boolean> {
        const resultado = await executarComandoSQL(
            "SELECT id_cliente FROM usuario WHERE LOWER(email) = LOWER(?)",
            [email]
        );

        return resultado.length > 0;
    }

    async cadastraUsuario(usuario: Usuario): Promise<Usuario | null> {
        const insercao = await executarComandoSQL<ResultSetHeader>(
            `INSERT INTO usuario
                (email, senha, token, nome, telefone, adm, link_imagem, ativo)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                usuario.email,
                usuario.senha,
                usuario.token ?? null,
                usuario.nome,
                usuario.telefone,
                usuario.adm,
                usuario.link_imagem ?? null,
                usuario.ativo
            ]
        );

        const resultado = await executarComandoSQL(
            `SELECT id_cliente, email, nome, telefone, adm, link_imagem, ativo
             FROM usuario
             WHERE id_cliente = ?`,
            [insercao.insertId]
        );

        return resultado.length > 0 ? this.mapearUsuario(resultado[0]) : null;
    }

    async atualizarUsuario(usuarioAtualizado: Usuario): Promise<boolean> {
        const resultado = await executarComandoSQL<ResultSetHeader>(
            `UPDATE usuario
             SET
                 email = ?,
                 nome = ?,
                 telefone = ?
             WHERE id_cliente = ?`,
            [
                usuarioAtualizado.email,
                usuarioAtualizado.nome,
                usuarioAtualizado.telefone,
                usuarioAtualizado.id_cliente
            ]
        );

        if (resultado.affectedRows > 0) return true;

        const existe = await this.listaUsuarioPorId(usuarioAtualizado.id_cliente);
        return existe !== null;
    }

    async atualizarSenha(id: number, senhaHash: string): Promise<boolean> {
        const resultado = await executarComandoSQL<ResultSetHeader>(
            "UPDATE usuario SET senha = ? WHERE id_cliente = ?",
            [senhaHash, id]
        );

        if (resultado.affectedRows > 0) return true;

        const existe = await this.listaUsuarioPorId(id);
        return existe !== null;
    }

    async atualizarToken(id: number): Promise<string> {
        const token = randomBytes(32).toString('hex');

        const resultado = await executarComandoSQL<ResultSetHeader>(
            "UPDATE usuario SET token = ? WHERE id_cliente = ?",
            [token, id]
        );
        return resultado.affectedRows > 0 ? token : '';
    }

    async getToken(id: number): Promise<string | null> {
        const resultado = await executarComandoSQL(
            "SELECT token FROM usuario WHERE id_cliente = ?",
            [id]
        );

        if (!resultado || resultado.length === 0) {
            return null;
        }

        return resultado[0].token ?? null;
    }

    async getEstadoAuth(id: number): Promise<EstadoAuthUsuario | null> {
        const resultado = await executarComandoSQL<RowDataPacket[]>(
            "SELECT token, ativo, adm FROM usuario WHERE id_cliente = ?",
            [id]
        );

        if (!resultado || resultado.length === 0) {
            return null;
        }

        return {
            token: resultado[0].token ?? null,
            ativo: Boolean(resultado[0].ativo),
            adm: Boolean(resultado[0].adm)
        };
    }

    async encerrarSessao(id: number): Promise<void> {
        await executarComandoSQL(
            "UPDATE usuario SET token = NULL WHERE id_cliente = ?",
            [id]
        );
    }

    async atualizarImagemPerfil(id: number, linkImagem: string | null): Promise<boolean> {
        await executarComandoSQL(
            "UPDATE usuario SET link_imagem = ? WHERE id_cliente = ?",
            [linkImagem, id]
        );

        const resultado = await executarComandoSQL(
            "SELECT id_cliente FROM usuario WHERE id_cliente = ?",
            [id]
        );

        return resultado.length > 0;
    }

    async atualizarStatusAtivo(id: number, ativo: boolean): Promise<Usuario | null> {
        const sql = ativo
            ? "UPDATE usuario SET ativo = TRUE WHERE id_cliente = ?"
            : "UPDATE usuario SET ativo = FALSE, token = NULL WHERE id_cliente = ?";
        await executarComandoSQL<ResultSetHeader>(sql, [id]);
        return this.listaUsuarioPorId(id);
    }

    async excluirOuInativarUsuario(id: number): Promise<ResultadoExclusaoUsuario | null> {
        const conexao = await banco.getConnection();
        try {
            await conexao.beginTransaction();

            const [usuarios] = await conexao.execute<RowDataPacket[]>(
                'SELECT id_cliente, link_imagem FROM usuario WHERE id_cliente = ? FOR UPDATE',
                [id]
            );
            if (usuarios.length === 0) {
                await conexao.rollback();
                return null;
            }

            const [compras] = await conexao.execute<RowDataPacket[]>(
                'SELECT id_compra FROM compra WHERE id_cliente = ? LIMIT 1',
                [id]
            );

            if (compras.length > 0) {
                await conexao.execute(
                    'UPDATE usuario SET ativo = FALSE, token = NULL WHERE id_cliente = ?',
                    [id]
                );
                await conexao.commit();
                return { inativado: true, linkImagemRemovida: null };
            }

            const linkImagem = usuarios[0].link_imagem ?? null;
            await conexao.execute('DELETE FROM carrinho_itens WHERE id_cliente = ?', [id]);
            await conexao.execute('DELETE FROM endereco_cliente WHERE id_cliente = ?', [id]);
            await conexao.execute('DELETE FROM usuario WHERE id_cliente = ?', [id]);
            await conexao.commit();
            return { inativado: false, linkImagemRemovida: linkImagem };
        } catch (erro) {
            await conexao.rollback();
            throw erro;
        } finally {
            conexao.release();
        }
    }
}
