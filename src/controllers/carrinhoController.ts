import { Response } from 'express';
import { CarrinhoService } from '../services/carrinhoService';
import { ErrorApp } from '../models/Error'
import { AuthRequest } from '../services/AutenticacaoService';

export class CarrinhoController {
    carrinhoService = new CarrinhoService()

    async insereItem(req: AuthRequest, res: Response) {
        try {
            if (Number(req.params.id_cliente) !== req.usuarioId) {
                throw new ErrorApp(403, 'O ID do cliente na URL deve corresponder ao usuário autenticado.');
            }
            const item = await this.carrinhoService.insereItem(Number(req.params.id_cliente), req.body);
            res.status(201).json(item);
        } catch (erro) {
            if(erro instanceof ErrorApp)
                res.status(erro.status).json(erro.message)
            else {
                console.error(erro);
                res.status(500).json({ message: 'Erro do servidor.' });
            }
        }
    }

    async listaItens(req: AuthRequest, res: Response) {
        try {
            if (Number(req.params.id_cliente) !== req.usuarioId) {
                throw new ErrorApp(403, 'O ID do cliente na URL deve corresponder ao usuário autenticado.');
            }
            const itens = await this.carrinhoService.listaItens(Number(req.params.id_cliente));
            res.status(200).json(itens);
        } catch (erro) {
            if(erro instanceof ErrorApp)
                res.status(erro.status).json(erro.message)
            else {
                console.error(erro);
                res.status(500).json({ message: 'Erro do servidor.' });
            }
        }
    }

    async atualizaQuantidade(req: AuthRequest, res: Response) {
        try {
            if (Number(req.params.id_cliente) !== req.usuarioId) {
                throw new ErrorApp(403, 'O ID do cliente na URL deve corresponder ao usuário autenticado.');
            }
            await this.carrinhoService.atualizaQuantidade(Number(req.params.id_cliente), Number(req.params.id_item), req.body);
            res.status(204).end();
        } catch (erro) {
            if(erro instanceof ErrorApp)
                res.status(erro.status).json(erro.message)
            else {
                console.error(erro);
                res.status(500).json({ message: 'Erro do servidor.' });
            }
        }
    }

    async removeItem(req: AuthRequest, res: Response) {
        try {
            if (Number(req.params.id_cliente) !== req.usuarioId) {
                throw new ErrorApp(403, 'O ID do cliente na URL deve corresponder ao usuário autenticado.');
            }
            await this.carrinhoService.removeItem(Number(req.params.id_cliente), Number(req.params.id_item));
            res.status(204).end();
        } catch (erro) {
            if(erro instanceof ErrorApp)
                res.status(erro.status).json(erro.message)
            else {
                console.error(erro);
                res.status(500).json({ message: 'Erro do servidor.' });
            }
        }
    }

    async limpaCarrinho(req: AuthRequest, res: Response) {
        try {
            if (Number(req.params.id_cliente) !== req.usuarioId) {
                throw new ErrorApp(403, 'O ID do cliente na URL deve corresponder ao usuÃ¡rio autenticado.');
            }
            await this.carrinhoService.limpaCarrinho(Number(req.params.id_cliente));
            res.status(204).end();
        } catch (erro) {
            if(erro instanceof ErrorApp)
                res.status(erro.status).json(erro.message)
            else {
                console.error(erro);
                res.status(500).json({ message: 'Erro do servidor.' });
            }
        }
    }
}
