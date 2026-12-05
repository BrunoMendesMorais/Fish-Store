import { ItemCompra } from '../models/itemCompra';
import { ErrorApp } from '../models/Error';
import { CompraRepository } from '../repositories/compraRepository';
import { ItemCompraRepository } from '../repositories/itemCompraRepository';

export class ItemCompraService {
    compraRepository = CompraRepository.getInstance()
    itemCompraRepository = ItemCompraRepository.getInstance()


    async listaItens(id_cliente: number, id_compra: number): Promise<ItemCompra[]> {
        if (!Number.isInteger(id_cliente) || id_cliente <= 0 || id_cliente > 2147483647) {
            throw new ErrorApp(400, 'id_cliente deve ser um inteiro positivo valido.');
        }
        if (!Number.isInteger(id_compra) || id_compra <= 0 || id_compra > 2147483647) {
            throw new ErrorApp(400, 'id_compra deve ser um inteiro positivo valido.');
        }
        const compra = await this.compraRepository.listaCompraID(id_cliente, id_compra);
        if (!compra) {
            throw new ErrorApp(404, 'Compra nao encontrada.');
        }
        return this.itemCompraRepository.listaItens(id_cliente, id_compra);
    }
}
