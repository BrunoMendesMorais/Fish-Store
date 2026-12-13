import { PoolConnection, ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import banco from '../database/mysql';
import { EnderecoCompra } from '../models/EnderecoCompra';

export class EnderecoCompraRepository {
    static getCreateTableQuery(): string {
        return `
        CREATE TABLE IF NOT EXISTS endereco_compra (
            id_endereco_compra INT AUTO_INCREMENT PRIMARY KEY,
            id_compra INT NOT NULL UNIQUE,
            cep VARCHAR(9) NOT NULL,
            cidade VARCHAR(100) NOT NULL,
            uf CHAR(2) NOT NULL,
            bairro VARCHAR(100) NOT NULL,
            logradouro VARCHAR(150) NOT NULL,
            numero VARCHAR(20) NOT NULL,

            CONSTRAINT fk_endereco_compra_compra
                FOREIGN KEY (id_compra)
                REFERENCES compra(id_compra)
        ) ENGINE=InnoDB;
        `;
    }

    static async inserir(endereco: EnderecoCompra, conexao: PoolConnection): Promise<number> {
        const [resultado] = await conexao.execute<ResultSetHeader>(
            `INSERT INTO endereco_compra (id_compra, cep, cidade, uf, bairro, logradouro, numero)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [endereco.id_compra, endereco.cep, endereco.cidade, endereco.uf, endereco.bairro, endereco.logradouro, endereco.numero]
        );
        return resultado.insertId;
    }

    static async buscarPorCompras(idsCompra: number[]): Promise<Map<number, EnderecoCompra>> {
        const mapa = new Map<number, EnderecoCompra>();
        if (idsCompra.length === 0) {
            return mapa;
        }

        const placeholders = idsCompra.map(() => '?').join(', ');
        const [linhas] = await banco.execute<RowDataPacket[]>(
            `SELECT * FROM endereco_compra WHERE id_compra IN (${placeholders})`,
            idsCompra
        );

        for (const linha of linhas) {
            const end = new EnderecoCompra(
                Number(linha.id_endereco_compra),
                Number(linha.id_compra),
                String(linha.cep),
                String(linha.cidade),
                String(linha.uf),
                String(linha.bairro),
                String(linha.logradouro),
                String(linha.numero)
            );
            mapa.set(end.id_compra, end);
        }

        return mapa;
    }
}
