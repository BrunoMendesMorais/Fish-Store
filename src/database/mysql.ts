import mysql, { PoolConnection, RowDataPacket } from 'mysql2/promise';
import dotenv from 'dotenv';
dotenv.config();

import { CategoriaRepository } from '../repositories/CategoriaRepository';
import { UsuarioRepository } from '../repositories/UsuarioRepository';
import { TipoPagamentoRepository } from '../repositories/TipoPagamentoRepository';
import { ProdutoRepository } from '../repositories/ProdutoRepository';
import { ProdutoImgRepository } from '../repositories/ProdutoImgRepository';
import { EnderecoClienteRepository } from '../repositories/EnderecoClienteRepository';
import { CompraRepository } from '../repositories/compraRepository';
import { ItemCompraRepository } from '../repositories/itemCompraRepository';
import { EnderecoCompraRepository } from '../repositories/EnderecoCompraRepository';
import { CarrinhoRepository } from '../repositories/carrinhoRepository';
import { executarSeedInicial } from './seed';

const dbConfig = {
    host: process.env.DB_HOST ?? 'localhost',
    port: Number(process.env.DB_PORT ?? 3306),
    user: process.env.DB_USER ?? 'root',
    password: process.env.DB_PASSWORD ?? '',
    database: process.env.DB_NAME ?? 'FISH_STORE',
    dateStrings: true
};

export const banco = mysql.createPool({
    ...dbConfig,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

export async function executarComandoSQL<T = any>(
    query: string,
    valores: any[] = [],
    conexao?: PoolConnection
): Promise<T> {
    try {
        const executor = conexao ?? banco;
        const [resultado] = await executor.execute(query, valores);
        return resultado as T;
    } catch (error) {
        console.error('Erro ao executar a query:', error);
        throw error;
    }
}

export async function testarConexao(): Promise<void> {
    try {
        const connection = await banco.getConnection();
        console.log('Conexão bem-sucedida com o banco de dados MySQL');
        connection.release();
    } catch (err) {
        console.error('Erro ao conectar ao banco de dados:', err);
        throw err;
    }
}

async function colunaExiste(tabela: string, coluna: string): Promise<boolean> {
    const linhas = await executarComandoSQL<RowDataPacket[]>(
        `SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?
         LIMIT 1`,
        [tabela, coluna]
    );
    return linhas.length > 0;
}

async function indiceExiste(tabela: string, indice: string): Promise<boolean> {
    const linhas = await executarComandoSQL<RowDataPacket[]>(
        `SELECT 1 FROM INFORMATION_SCHEMA.STATISTICS
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND INDEX_NAME = ?
         LIMIT 1`,
        [tabela, indice]
    );
    return linhas.length > 0;
}

async function aplicarMigracoes(): Promise<void> {
    // Usuário: ativo, token nullable, telefone NOT NULL
    if (!(await colunaExiste('usuario', 'ativo'))) {
        await executarComandoSQL('ALTER TABLE usuario ADD COLUMN ativo BOOLEAN NOT NULL DEFAULT TRUE');
    }
    await executarComandoSQL('ALTER TABLE usuario MODIFY COLUMN token VARCHAR(512) NULL');
    await executarComandoSQL(
        "UPDATE usuario SET telefone = '000000000000' WHERE telefone IS NULL OR TRIM(telefone) = ''"
    );
    await executarComandoSQL('ALTER TABLE usuario MODIFY COLUMN telefone VARCHAR(20) NOT NULL');

    // Compra: data_entrega, status padrão Em-aberto, id_pagamento nullable
    if (!(await colunaExiste('compra', 'data_entrega'))) {
        await executarComandoSQL('ALTER TABLE compra ADD COLUMN data_entrega DATETIME NULL AFTER data');
    }
    await executarComandoSQL("UPDATE compra SET status = 'Em-aberto' WHERE status = 'Em aberto'");
    await executarComandoSQL("UPDATE compra SET status = 'Entregue' WHERE status = 'Encerrado'");
    await executarComandoSQL("ALTER TABLE compra MODIFY COLUMN status VARCHAR(30) NOT NULL DEFAULT 'Em-aberto'");
    await executarComandoSQL('ALTER TABLE compra MODIFY COLUMN id_pagamento INT NULL');

    // Produto: desconto NOT NULL DEFAULT 0.00
    await executarComandoSQL('UPDATE produto SET desconto = 0.00 WHERE desconto IS NULL');
    await executarComandoSQL('ALTER TABLE produto MODIFY COLUMN desconto DECIMAL(10,2) NOT NULL DEFAULT 0.00');

    // Carrinho: unicidade por (id_cliente, id_produto)
    if (!(await indiceExiste('carrinho_itens', 'uq_carrinho_cliente_produto'))) {
        await executarComandoSQL(
            `DELETE c1 FROM carrinho_itens c1
             INNER JOIN carrinho_itens c2
               ON c1.id_cliente = c2.id_cliente
              AND c1.id_produto = c2.id_produto
              AND c1.id_item > c2.id_item`
        );
        await executarComandoSQL(
            'ALTER TABLE carrinho_itens ADD CONSTRAINT uq_carrinho_cliente_produto UNIQUE (id_cliente, id_produto)'
        );
    }
}

export async function inicializarBanco(): Promise<void> {
    console.log('Sincronizando schemas do banco de dados...');

    const schemas = [
        CategoriaRepository.getCreateTableQuery(),
        UsuarioRepository.getCreateTableQuery(),
        TipoPagamentoRepository.getCreateTableQuery(),
        ProdutoRepository.getCreateTableQuery(),
        ProdutoImgRepository.getCreateTableQuery(),
        EnderecoClienteRepository.getCreateTableQuery(),
        CompraRepository.getCreateTableQuery(),
        ItemCompraRepository.getCreateTableQuery(),
        EnderecoCompraRepository.getCreateTableQuery(),
        CarrinhoRepository.getCreateTableQuery()
    ];

    try {
        const bootstrap = await mysql.createConnection({
            host: dbConfig.host,
            port: dbConfig.port,
            user: dbConfig.user,
            password: dbConfig.password
        });
        const nomeBanco = dbConfig.database.replace(/`/g, '``');
        try {
            await bootstrap.execute(
                `CREATE DATABASE IF NOT EXISTS \`${nomeBanco}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
            );
        } finally {
            await bootstrap.end();
        }

        await testarConexao();

        for (const query of schemas) {
            await executarComandoSQL(query);
        }

        await aplicarMigracoes();
        await TipoPagamentoRepository.inicializarPadrao();

        if (process.env.SKIP_SEED !== 'true') {
            await executarSeedInicial();
        }

        console.log('Todos os repositórios foram inicializados com sucesso.');
    } catch (err) {
        console.error('Erro crítico na sincronização dos repositórios:', err);
        throw err;
    }
}

export async function fecharConexao(): Promise<void> {
    await banco.end();
    console.log('Pool de conexões encerrado.');
}

export default banco;
