import { Response } from 'express';
import { CompraService } from '../services/compraService';
import { ErrorApp } from '../models/Error';
import { AuthRequest } from '../services/AutenticacaoService';
import { responderErro } from '../utils/erroResponse';

export class CompraController {
    compraService = new CompraService();

    private validarProprietario(req: AuthRequest): void {
        if (Number(req.params.id_cliente) !== req.usuarioId) {
            throw new ErrorApp(403, 'O ID do cliente na URL deve corresponder ao usuário autenticado.', 'ACESSO_NEGADO');
        }
    }

    async finalizarCompra(req: AuthRequest, res: Response) {
        try {
            this.validarProprietario(req);
            const compra = await this.compraService.finalizarCompra(Number(req.usuarioId), req.body ?? {});
            return res.status(201).json(compra);
        } catch (erro) {
            return responderErro(res, erro, 'Erro ao finalizar a compra.');
        }
    }

    async listaCompras(req: AuthRequest, res: Response) {
        try {
            this.validarProprietario(req);
            const compras = await this.compraService.listaCompras(Number(req.params.id_cliente));
            return res.status(200).json(compras);
        } catch (erro) {
            return responderErro(res, erro, 'Erro ao listar compras.');
        }
    }

    async listaCompraID(req: AuthRequest, res: Response) {
        try {
            this.validarProprietario(req);
            const compra = await this.compraService.listaCompraID(
                Number(req.params.id_cliente),
                Number(req.params.id_compra)
            );
            return res.status(200).json(compra);
        } catch (erro) {
            return responderErro(res, erro, 'Erro ao consultar compra.');
        }
    }

    async cancelarCompra(req: AuthRequest, res: Response) {
        try {
            const isAdmin = Boolean(req.usuarioAdm);
            if (!isAdmin) {
                this.validarProprietario(req);
            }
            const compra = await this.compraService.cancelarCompra(
                Number(req.usuarioId),
                Number(req.params.id_compra),
                isAdmin
            );
            return res.status(200).json(compra);
        } catch (erro) {
            return responderErro(res, erro, 'Erro ao cancelar compra.');
        }
    }

    async atualizaStatus(req: AuthRequest, res: Response) {
        try {
            const compra = await this.compraService.atualizaStatus(
                Number(req.params.id_compra),
                req.body?.status
            );
            return res.status(200).json(compra);
        } catch (erro) {
            return responderErro(res, erro, 'Erro ao atualizar status do pedido.');
        }
    }

    async listarTodasAdmin(req: AuthRequest, res: Response) {
        try {
            const compras = await this.compraService.listaTodasCompras(req.query?.status);
            return res.status(200).json(compras);
        } catch (erro) {
            return responderErro(res, erro, 'Erro ao listar pedidos.');
        }
    }

    async buscarPorIdAdmin(req: AuthRequest, res: Response) {
        try {
            const compra = await this.compraService.listaCompraAdminPorId(Number(req.params.id_compra));
            return res.status(200).json(compra);
        } catch (erro) {
            return responderErro(res, erro, 'Erro ao consultar pedido.');
        }
    }
}
