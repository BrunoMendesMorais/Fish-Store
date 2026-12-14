import mysql, { PoolConnection, RowDataPacket } from 'mysql2/promise';
import fs from 'node:fs';
import path from 'node:path';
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

export interface ConfiguracaoBanco {
    host: string;
    port: number;
    user: string;
    password: string;
    database: string;
    dateStrings: boolean;
    connectTimeout: number;
    ssl?: {
        minVersion: 'TLSv1.2';
        rejectUnauthorized: boolean;
        ca?: string;
    };
}

export function montarConfiguracaoBanco(env: NodeJS.ProcessEnv = process.env): ConfiguracaoBanco {
    let host = env.DB_HOST ?? 'localhost';
    let port = Number(env.DB_PORT ?? 3306);
    let user = env.DB_USER ?? 'root';
    let password = env.DB_PASSWORD ?? '';
    let database = env.DB_NAME ?? 'FISH_STORE';
    let exigeSslUrl = false;

    if (env.DATABASE_URL && env.DATABASE_URL.trim()) {
        const parsed = new URL(env.DATABASE_URL.trim());
        host = parsed.hostname;
        port = parsed.port ? Number(parsed.port) : 3306;
        user = decodeURIComponent(parsed.username);
        password = decodeURIComponent(parsed.password);
        database = parsed.pathname.replace(/^\/+/, '') || database;

        const sslParam = (parsed.searchParams.get('ssl-mode') ?? parsed.searchParams.get('ssl') ?? '').toLowerCase();
        exigeSslUrl = ['required', 'verify_ca', 'verify_identity', 'true', '1'].includes(sslParam);
    }

    const exigeSslTidb = host.toLowerCase().endsWith('.tidbcloud.com');
    const usarSsl = env.DB_SSL === 'true' || (env.DB_SSL !== 'false' && (exigeSslUrl || exigeSslTidb));

    let ca: string | undefined;
    if (env.DB_SSL_CA_PATH && env.DB_SSL_CA_PATH.trim()) {
        ca = fs.readFileSync(path.resolve(env.DB_SSL_CA_PATH.trim()), 'utf8');
    } else if (env.DB_SSL_CA && env.DB_SSL_CA.trim()) {
        ca = env.DB_SSL_CA.replace(/\\n/g, '\n');
    }

    const ssl = usarSsl
        ? {
              minVersion: 'TLSv1.2' as const,
              rejectUnauthorized: env.DB_SSL_REJECT_UNAUTHORIZED !== 'false',
              ...(ca ? { ca } : {})
          }
        : undefined;

    return {
        host,
        port,
        user,
        password,
        database,
        dateStrings: true,
        connectTimeout: 15000,
        ...(ssl ? { ssl } : {})
    };
}

const dbConfig = montarConfiguracaoBanco();

export const banco = mysql.createPool({
    ...dbConfig,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 10000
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

interface InfoColuna {
    IS_NULLABLE: string;
    COLUMN_DEFAULT: string | null;
}

async function obterInfoColuna(tabela: string, coluna: string): Promise<InfoColuna | null> {
    const linhas = await executarComandoSQL<RowDataPacket[]>(
        `SELECT IS_NULLABLE, COLUMN_DEFAULT FROM INFORMATION_SCHEMA.COLUMNS
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?
         LIMIT 1`,
        [tabela, coluna]
    );
    if (linhas.length === 0) return null;
    return {
        IS_NULLABLE: String(linhas[0].IS_NULLABLE),
        COLUMN_DEFAULT: linhas[0].COLUMN_DEFAULT !== null && linhas[0].COLUMN_DEFAULT !== undefined
            ? String(linhas[0].COLUMN_DEFAULT)
            : null
    };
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
    if (!(await obterInfoColuna('usuario', 'ativo'))) {
        await executarComandoSQL('ALTER TABLE usuario ADD COLUMN ativo BOOLEAN NOT NULL DEFAULT TRUE');
    }
    const colToken = await obterInfoColuna('usuario', 'token');
    if (colToken && colToken.IS_NULLABLE !== 'YES') {
        await executarComandoSQL('ALTER TABLE usuario MODIFY COLUMN token VARCHAR(512) NULL');
    }
    const colTel = await obterInfoColuna('usuario', 'telefone');
    if (colTel && colTel.IS_NULLABLE !== 'NO') {
        await executarComandoSQL(
            "UPDATE usuario SET telefone = '000000000000' WHERE telefone IS NULL OR TRIM(telefone) = ''"
        );
        await executarComandoSQL('ALTER TABLE usuario MODIFY COLUMN telefone VARCHAR(20) NOT NULL');
    }

    // Compra: data_entrega, status padrão Em-aberto, id_pagamento nullable
    if (!(await obterInfoColuna('compra', 'data_entrega'))) {
        await executarComandoSQL('ALTER TABLE compra ADD COLUMN data_entrega DATETIME NULL AFTER data');
    }
    const colCompraStatus = await obterInfoColuna('compra', 'status');
    if (colCompraStatus && colCompraStatus.COLUMN_DEFAULT !== 'Em-aberto') {
        await executarComandoSQL("UPDATE compra SET status = 'Em-aberto' WHERE status = 'Em aberto'");
        await executarComandoSQL("UPDATE compra SET status = 'Entregue' WHERE status = 'Encerrado'");
        await executarComandoSQL("ALTER TABLE compra MODIFY COLUMN status VARCHAR(30) NOT NULL DEFAULT 'Em-aberto'");
    }
    const colPag = await obterInfoColuna('compra', 'id_pagamento');
    if (colPag && colPag.IS_NULLABLE !== 'YES') {
        await executarComandoSQL('ALTER TABLE compra MODIFY COLUMN id_pagamento INT NULL');
    }

    // Produto: desconto NOT NULL DEFAULT 0.00
    const colDesc = await obterInfoColuna('produto', 'desconto');
    if (colDesc && colDesc.IS_NULLABLE !== 'NO') {
        await executarComandoSQL('UPDATE produto SET desconto = 0.00 WHERE desconto IS NULL');
        await executarComandoSQL('ALTER TABLE produto MODIFY COLUMN desconto DECIMAL(10,2) NOT NULL DEFAULT 0.00');
    }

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
        await testarConexao();

        for (const query of schemas) {
            await executarComandoSQL(query);
        }

        await aplicarMigracoes();
        await TipoPagamentoRepository.inicializarPadrao();

        const deveRodarSeed =
            process.env.SKIP_SEED !== 'true' &&
            (process.env.NODE_ENV !== 'production' || process.env.RUN_SEED === 'true');

        if (deveRodarSeed) {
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
