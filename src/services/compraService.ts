import { Compra } from '../models/compra';
import { CompraRepository, ItemSolicitadoCompra } from '../repositories/compraRepository';
import { ErrorApp } from '../models/Error';

const STATUS_VALIDOS = ['Em-aberto', 'Entregue', 'Cancelado'] as const;

export class CompraService {
    compraRepository = CompraRepository.getInstance();

    private validarIdPositivo(id: unknown, nome: string): number {
        const num = Number(id);
        if (!Number.isInteger(num) || num <= 0 || num > 2147483647) {
            throw new ErrorApp(400, `${nome} deve ser um inteiro positivo válido.`, 'VALIDACAO_INVALIDA');
        }
        return num;
    }

    async finalizarCompra(
        id_cliente: number,
        dados: { id_endereco?: unknown; itens?: unknown; origem_carrinho?: unknown }
    ): Promise<Compra> {
        const idClienteValidado = this.validarIdPositivo(id_cliente, 'id_cliente');
        const idEnderecoValidado = this.validarIdPositivo(dados?.id_endereco, 'id_endereco');

        let itensSolicitados: ItemSolicitadoCompra[] | undefined;
        if (dados?.itens !== undefined) {
            if (!Array.isArray(dados.itens) || dados.itens.length === 0) {
                throw new ErrorApp(
                    400,
                    'O campo itens deve ser um array com pelo menos 1 item válido.',
                    'VALIDACAO_INVALIDA',
                    [{ campo: 'itens', mensagem: 'Informe ao menos um item para compra.' }]
                );
            }
            itensSolicitados = dados.itens.map((item: any, idx: number) => {
                if (!item || typeof item !== 'object') {
                    throw new ErrorApp(400, `Item na posição ${idx} é inválido.`, 'VALIDACAO_INVALIDA');
                }
                return {
                    id_produto: this.validarIdPositivo(item.id_produto, `itens[${idx}].id_produto`),
                    quantidade: this.validarIdPositivo(item.quantidade, `itens[${idx}].quantidade`)
                };
            });
        }

        let origemCarrinho = true;
        if (dados?.origem_carrinho !== undefined) {
            if (typeof dados.origem_carrinho !== 'boolean') {
                throw new ErrorApp(400, 'origem_carrinho deve ser booleano.', 'VALIDACAO_INVALIDA');
            }
            origemCarrinho = dados.origem_carrinho;
        }

        return this.compraRepository.finalizarCompra(
            idClienteValidado,
            idEnderecoValidado,
            itensSolicitados,
            origemCarrinho
        );
    }

    async listaCompras(id_cliente: number): Promise<Compra[]> {
        const id = this.validarIdPositivo(id_cliente, 'id_cliente');
        return this.compraRepository.listaCompras(id);
    }

    async listaCompraID(id_cliente: number, id_compra: number): Promise<Compra> {
        const idCliente = this.validarIdPositivo(id_cliente, 'id_cliente');
        const idCompra = this.validarIdPositivo(id_compra, 'id_compra');

        const compra = await this.compraRepository.listaCompraID(idCliente, idCompra);
        if (!compra) {
            throw new ErrorApp(404, 'Não existe compra com este ID.', 'PEDIDO_NAO_ENCONTRADO');
        }
        return compra;
    }

    async listaTodasCompras(status?: unknown): Promise<Compra[]> {
        let statusFiltro: string | undefined;
        if (status !== undefined && status !== '') {
            if (typeof status !== 'string' || !STATUS_VALIDOS.includes(status.trim() as any)) {
                throw new ErrorApp(
                    400,
                    "Status de filtro inválido. Use 'Em-aberto', 'Entregue' ou 'Cancelado'.",
                    'STATUS_INVALIDO'
                );
            }
            statusFiltro = status.trim();
        }
        return this.compraRepository.listaTodasCompras(statusFiltro);
    }

    async listaCompraAdminPorId(id_compra: number): Promise<Compra> {
        const idCompra = this.validarIdPositivo(id_compra, 'id_compra');
        const compra = await this.compraRepository.listaCompraPorId(idCompra);
        if (!compra) {
            throw new ErrorApp(404, 'Pedido não encontrado.', 'PEDIDO_NAO_ENCONTRADO');
        }
        return compra;
    }

    async cancelarCompra(id_cliente: number, id_compra: number, isAdmin: boolean = false): Promise<Compra> {
        const idCliente = this.validarIdPositivo(id_cliente, 'id_cliente');
        const idCompra = this.validarIdPositivo(id_compra, 'id_compra');
        return this.compraRepository.cancelarCompra(idCliente, idCompra, isAdmin);
    }

    async atualizaStatus(id_compra: number, status: unknown): Promise<Compra> {
        const idCompra = this.validarIdPositivo(id_compra, 'id_compra');
        if (status !== 'Entregue' && status !== 'Cancelado') {
            throw new ErrorApp(
                400,
                "Status inválido. Informe 'Entregue' ou 'Cancelado'.",
                'STATUS_INVALIDO',
                [{ campo: 'status', mensagem: "Valores aceitos: 'Entregue' ou 'Cancelado'." }]
            );
        }

        return this.compraRepository.atualizarStatusAdmin(idCompra, status);
    }
}
