import { Response } from 'express';
import { CompraService } from '../services/compraService';
import { ErrorApp } from '../models/Error';
import { AuthRequest } from '../services/AutenticacaoService'

export class CompraController {
    compraService = new CompraService();

    async finalizarCompra(req: AuthRequest, res: Response) {
        try {
            if (Number(req.params.id_cliente) !== req.usuarioId) {
                throw new ErrorApp(403, 'O ID do cliente na URL deve corresponder ao usuário autenticado.');
            }
            const compra = await this.compraService.finalizarCompra(
                Number(req.usuarioId), Number(req.body?.id_pagamento), Number(req.body?.id_endereco)
            );
            return res.status(201).json(compra);
        } catch (erro) {
            if (erro instanceof ErrorApp) return res.status(erro.status).json({ mensagem: erro.message });
            console.error(erro);
            return res.status(500).json({ mensagem: 'Erro ao finalizar a compra.' });
        }
    }
    

    async listaCompras(req: AuthRequest, res: Response) {
        try {
            if (Number(req.params.id_cliente) !== req.usuarioId) {
                throw new ErrorApp(403, 'O ID do cliente na URL deve corresponder ao usuário autenticado.');
            }
            const compras = await this.compraService.listaCompras(Number(req.params.id_cliente));
            res.status(200).json(compras);
        } catch (erro) {
            if(erro instanceof ErrorApp)
                res.status(erro.status).json(erro.message)
            else {
                console.error(erro);
                res.status(500).json({ message: 'Erro do servidor.' });
            }
        }
    }

    async listaCompraID(req: AuthRequest, res: Response) {
        try {
            if (Number(req.params.id_cliente) !== req.usuarioId) {
                throw new ErrorApp(403, 'O ID do cliente na URL deve corresponder ao usuário autenticado.');
            }
            const compra = await this.compraService.listaCompraID(Number(req.params.id_cliente), Number(req.params.id_compra));
            res.status(200).json(compra);
        } catch (erro) {
            if(erro instanceof ErrorApp)
                res.status(erro.status).json(erro.message)
            else {
                console.error(erro);
                res.status(500).json({ message: 'Erro do servidor.' });
            }
        }
    }

    async cancelarCompra(req: AuthRequest, res: Response){
        try {
            if (Number(req.params.id_cliente) !== req.usuarioId) {
                throw new ErrorApp(403, 'O ID do cliente na URL deve corresponder ao usuário autenticado.');
            }
            const compra = await this.compraService.cancelarCompra(Number(req.usuarioId), Number(req.params.id_compra))
            res.status(200).json(compra)
        } catch(erro) {
            if(erro instanceof ErrorApp)
                res.status(erro.status).json(erro.message)
            else {
                console.error(erro);
                res.status(500).json({ message: 'Erro do servidor.' });
            }
        }
    }

    async atualizaStatus(req: AuthRequest, res: Response){
        try {
            const compra = await this.compraService.atualizaStatus(Number(req.usuarioId), Number(req.params.id_compra));
            res.status(200).json(compra)
        } catch(erro) {
            if(erro instanceof ErrorApp)
                res.status(erro.status).json(erro.message)
            else {
                console.error(erro);
                res.status(500).json({ message: 'Erro do servidor.' });
            }
        }
    }
}
