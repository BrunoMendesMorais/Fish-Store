import { Compra } from '../models/compra';
import { CompraRepository } from '../repositories/compraRepository';
import { ErrorApp } from '../models/Error';
import { UsuarioRepository } from '../repositories/UsuarioRepository';

export class CompraService {
    compraRepository = CompraRepository.getInstance()


    // async finalizaCompra(id_cliente: number): Promise<Compra> {
    //     if (!Number.isInteger(id_cliente) || id_cliente <= 0 || id_cliente > 2147483647) {
    //         throw new Error('id_cliente deve ser um inteiro positivo valido.', { cause: 400 });
    //     }
    //     const compra = await this.compraRepository.finalizaCompra(id_cliente);
    //     if (!compra) {
    //         throw new Error('O carrinho esta vazio.', { cause: 409 });
    //     }
    //     return compra;
    // }

    async listaCompras(id_cliente: number): Promise<Compra[]> {
        if (!Number.isInteger(id_cliente) || id_cliente <= 0 || id_cliente > 2147483647) {
            throw new ErrorApp(400,'id_cliente deve ser um inteiro positivo valido.');
        }
        return this.compraRepository.listaCompras(id_cliente);
    }

    async listaCompraID(id_cliente: number, id_compra: number): Promise<Compra> {
        if (!Number.isInteger(id_cliente) || id_cliente <= 0 || id_cliente > 2147483647) {
            throw new ErrorApp(400,'id_cliente deve ser um inteiro positivo valido.');
        }
        if (!Number.isInteger(id_compra) || id_compra <= 0 || id_compra > 2147483647) {
            throw new ErrorApp(400,'id_compra deve ser um inteiro positivo valido.');
        }
        const compra = await this.compraRepository.listaCompraID(id_cliente, id_compra);
        if (!compra) {
            throw new ErrorApp(404,'Nao existe compra com este ID');
        }
        return compra;
    }

    async cancelarCompra(id_cliente: number, id_compra: number){
        const compra = await this.listaCompraID(id_cliente, id_compra)
        if(compra.status != 'Em aberto'){
            throw new ErrorApp(409, 'Apenas compras em aberto podem ser canceladas')
        }
        if(compra.id_cliente != id_cliente){
            throw new ErrorApp(400, 'O esta compra nao pertence a este cliente.')
        }
        return this.compraRepository.cancelarCompra(id_cliente, id_compra)
    }

    async atualizaStatus(id_cliente: number, id_compra: number){
        if (!Number.isInteger(id_cliente) || id_cliente <= 0 || id_cliente > 2147483647) {
            throw new ErrorApp(400, 'id_cliente deve ser um inteiro positivo valido.');
        }
        if (!Number.isInteger(id_compra) || id_compra <= 0 || id_compra > 2147483647) {
            throw new ErrorApp(400, 'id_compra deve ser um inteiro positivo valido.');
        }

        const usuario = await UsuarioRepository.getInstance().listaUsuarioPorId(id_cliente);
        if (!usuario?.adm) {
            throw new ErrorApp(403, 'Apenas administradores podem atualizar o status da compra.');
        }

        const compra = await this.compraRepository.listaCompraPorId(id_compra);
        if (!compra) {
            throw new ErrorApp(404, 'Nao existe compra com este ID.');
        }

        const novoStatus = compra.status === 'Em aberto' ? 'Encerrado' : 'Em aberto';
        const atualizada = await this.compraRepository.atualizaStatus(id_compra, novoStatus);
        if (!atualizada) {
            throw new ErrorApp(404, 'Nao foi possivel atualizar o status da compra.');
        }
        return atualizada;
    }
}
