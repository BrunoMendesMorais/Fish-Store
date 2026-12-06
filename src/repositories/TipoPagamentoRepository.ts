import { RowDataPacket } from 'mysql2/promise';
import banco from '../database/mysql';

export class TipoPagamentoRepository {
    static getCreateTableQuery(): string {
        return `
        CREATE TABLE IF NOT EXISTS tipo_pagamento (
            id_pagamento INT AUTO_INCREMENT PRIMARY KEY,
            nome VARCHAR(50) NOT NULL UNIQUE
        ) ENGINE=InnoDB;
        `;
    }

    static async listar(): Promise<RowDataPacket[]> {
        const [linhas] = await banco.execute<RowDataPacket[]>(
            'SELECT id_pagamento, nome FROM tipo_pagamento ORDER BY id_pagamento'
        );
        return linhas;
    }

    static async inicializarPadrao(): Promise<void> {
        for (const nome of ['Cartão de crédito', 'Cartão de débito', 'Pix']) {
            await banco.execute(
                `INSERT INTO tipo_pagamento (nome)
                 SELECT ? WHERE NOT EXISTS (SELECT 1 FROM tipo_pagamento WHERE nome = ?)`,
                [nome, nome]
            );
        }
    }
}
