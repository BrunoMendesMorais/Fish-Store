
import { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { executarComandoSQL } from '../database/mysql';
import { Compra } from '../models/compra';
import { ErrorApp } from '../models/Error';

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
        const resultado = await executarComandoSQL<ResultSetHeader>(
            `UPDATE compra
            SET status = 'Cancelado'
            WHERE id_compra = ? AND id_cliente = ? AND status = 'Em aberto'`,
            [id_compra, id_cliente]
        );

        if(resultado.affectedRows === 0){
            const compra = await this.listaCompraID(id_cliente, id_compra);
            if (compra) throw new ErrorApp(409, 'Apenas compras em aberto podem ser canceladas.');
            return undefined;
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
