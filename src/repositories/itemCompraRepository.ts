import { PoolConnection, ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import banco from '../database/mysql';
import { ItemCompra } from '../models/itemCompra';

export class ItemCompraRepository {
    private static instance: ItemCompraRepository;
    private constructor() {}

    static getCreateTableQuery(): string {
        return `
        CREATE TABLE IF NOT EXISTS item_compra (
            id_item INT AUTO_INCREMENT PRIMARY KEY,
            id_compra INT NOT NULL,
            id_produto INT NOT NULL,
            quantidade INT NOT NULL,
            preco_unidade DECIMAL(10,2) NOT NULL,
            desconto DECIMAL(10,2) NOT NULL DEFAULT 0.00,
            preco_total_produto DECIMAL(10,2) NOT NULL,

            CONSTRAINT fk_item_compra_compra
                FOREIGN KEY (id_compra)
                REFERENCES compra(id_compra),

            CONSTRAINT fk_item_compra_produto
                FOREIGN KEY (id_produto)
                REFERENCES produto(id_produto),

            CONSTRAINT chk_item_compra_quantidade
                CHECK (quantidade > 0)
        ) ENGINE=InnoDB;
        `;
    }

    public static getInstance(): ItemCompraRepository {
        if (!this.instance) {
            this.instance = new ItemCompraRepository();
        }
        return this.instance;
    }

    private mapearItem(linha: RowDataPacket): ItemCompra {
        return new ItemCompra(
            Number(linha.id_item),
            Number(linha.id_compra),
            Number(linha.id_produto),
            Number(linha.quantidade),
            Number(linha.preco_unidade),
            Number(linha.desconto),
            Number(linha.preco_total_produto),
            linha.nome_produto ? String(linha.nome_produto) : undefined,
            linha.url_img ?? null
        );
    }

    async insereItem(item: ItemCompra, conexao: PoolConnection): Promise<void> {
        await conexao.execute<ResultSetHeader>(
            `INSERT INTO item_compra
             (id_compra, id_produto, quantidade, preco_unidade, desconto, preco_total_produto)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [item.id_compra, item.id_produto, item.quantidade, item.preco_unidade, item.desconto, item.preco_total_produto]
        );
    }

    async listaItens(id_cliente: number, id_compra: number): Promise<ItemCompra[]> {
        const [linhas] = await banco.execute<RowDataPacket[]>(
            `SELECT ic.*, p.nome AS nome_produto,
                    (SELECT pi.url_img
                     FROM produto_img pi
                     WHERE pi.id_produto = ic.id_produto
                     ORDER BY pi.capa DESC, pi.id_img_produto ASC
                     LIMIT 1) AS url_img
             FROM item_compra ic
             INNER JOIN compra c ON c.id_compra = ic.id_compra
             INNER JOIN produto p ON p.id_produto = ic.id_produto
             WHERE c.id_cliente = ? AND c.id_compra = ?
             ORDER BY ic.id_item`,
            [id_cliente, id_compra]
        );

        return linhas.map((linha) => this.mapearItem(linha));
    }

    async listaItensPorCompras(idsCompra: number[]): Promise<Map<number, ItemCompra[]>> {
        const mapa = new Map<number, ItemCompra[]>();
        if (idsCompra.length === 0) {
            return mapa;
        }

        const placeholders = idsCompra.map(() => '?').join(', ');
        const [linhas] = await banco.execute<RowDataPacket[]>(
            `SELECT ic.*, p.nome AS nome_produto,
                    (SELECT pi.url_img
                     FROM produto_img pi
                     WHERE pi.id_produto = ic.id_produto
                     ORDER BY pi.capa DESC, pi.id_img_produto ASC
                     LIMIT 1) AS url_img
             FROM item_compra ic
             INNER JOIN produto p ON p.id_produto = ic.id_produto
             WHERE ic.id_compra IN (${placeholders})
             ORDER BY ic.id_compra ASC, ic.id_item ASC`,
            idsCompra
        );

        for (const linha of linhas) {
            const item = this.mapearItem(linha);
            const lista = mapa.get(item.id_compra);
            if (lista) {
                lista.push(item);
            } else {
                mapa.set(item.id_compra, [item]);
            }
        }

        return mapa;
    }
}
