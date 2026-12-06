import { Compra } from '../models/compra';
import { CompraRepository } from '../repositories/compraRepository';
import { ErrorApp } from '../models/Error';
import { UsuarioRepository } from '../repositories/UsuarioRepository';

export class CompraService {
    compraRepository = CompraRepository.getInstance()

    async finalizarCompra(id_cliente: number, id_pagamento: number, id_endereco: number): Promise<Compra> {
        for (const [id, nome] of [[id_cliente, 'id_cliente'], [id_pagamento, 'id_pagamento'], [id_endereco, 'id_endereco']] as [number, string][]) {
            if (!Number.isInteger(id) || id <= 0 || id > 2147483647) {
                throw new ErrorApp(400, `${nome} deve ser um inteiro positivo válido.`);
            }
        }
        return this.compraRepository.finalizarCompra(id_cliente, id_pagamento, id_endereco);
    }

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
        if(compra.status !== 'Em aberto'){
            throw new ErrorApp(409, 'Apenas compras em aberto podem ser canceladas')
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

        const transicoes: Record<string, string> = {
            'Em aberto': 'Encerrado'
        };
        const novoStatus = transicoes[compra.status];
        if (!novoStatus) {
            throw new ErrorApp(409, `A compra com status ${compra.status} nao pode ser encerrada por esta operacao.`);
        }

        const atualizada = await this.compraRepository.atualizaStatus(id_compra, novoStatus, compra.status);
        if (!atualizada) {
            throw new ErrorApp(404, 'Nao foi possivel atualizar o status da compra.');
        }
        return atualizada;
    }
}
