import { Response } from 'express';
import { CarrinhoService } from '../services/carrinhoService';
import { ErrorApp } from '../models/Error';
import { AuthRequest } from '../services/AutenticacaoService';
import { responderErro } from '../utils/erroResponse';

export class CarrinhoController {
    carrinhoService = new CarrinhoService();

    private validarProprietario(req: AuthRequest): void {
        if (Number(req.params.id_cliente) !== req.usuarioId) {
            throw new ErrorApp(403, 'O ID do cliente na URL deve corresponder ao usuário autenticado.', 'ACESSO_NEGADO');
        }
    }

    async insereItem(req: AuthRequest, res: Response) {
        try {
            this.validarProprietario(req);
            const item = await this.carrinhoService.insereItem(Number(req.params.id_cliente), req.body);
            res.status(201).json(item);
        } catch (erro) {
            responderErro(res, erro, 'Erro ao adicionar item ao carrinho.');
        }
    }

    async listaItens(req: AuthRequest, res: Response) {
        try {
            this.validarProprietario(req);
            const itens = await this.carrinhoService.listaItens(Number(req.params.id_cliente));
            res.status(200).json(itens);
        } catch (erro) {
            responderErro(res, erro, 'Erro ao listar itens do carrinho.');
        }
    }

    async atualizaQuantidade(req: AuthRequest, res: Response) {
        try {
            this.validarProprietario(req);
            await this.carrinhoService.atualizaQuantidade(
                Number(req.params.id_cliente),
                Number(req.params.id_item),
                req.body
            );
            res.status(204).end();
        } catch (erro) {
            responderErro(res, erro, 'Erro ao atualizar quantidade do item.');
        }
    }

    async removeItem(req: AuthRequest, res: Response) {
        try {
            this.validarProprietario(req);
            await this.carrinhoService.removeItem(Number(req.params.id_cliente), Number(req.params.id_item));
            res.status(204).end();
        } catch (erro) {
            responderErro(res, erro, 'Erro ao remover item do carrinho.');
        }
    }

    async limpaCarrinho(req: AuthRequest, res: Response) {
        try {
            this.validarProprietario(req);
            await this.carrinhoService.limpaCarrinho(Number(req.params.id_cliente));
            res.status(204).end();
        } catch (erro) {
            responderErro(res, erro, 'Erro ao limpar o carrinho.');
        }
    }
}
