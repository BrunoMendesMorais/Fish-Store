import { Response } from 'express';
import { EnderecoService } from '../services/enderecoService';
import { AuthRequest } from '../services/AutenticacaoService';
import { ErrorApp } from '../models/Error';
import { responderErro } from '../utils/erroResponse';

export class EnderecoController {
    enderecoService = new EnderecoService();

    private validarProprietario(req: AuthRequest): void {
        if (Number(req.params.id_cliente) !== req.usuarioId) {
            throw new ErrorApp(403, 'O ID do cliente na URL deve corresponder ao usuário autenticado.', 'ACESSO_NEGADO');
        }
    }

    async insereEndereco(req: AuthRequest, res: Response) {
        try {
            this.validarProprietario(req);
            const endereco = await this.enderecoService.insereEndereco(Number(req.params.id_cliente), req.body);
            res.status(201).json(endereco);
        } catch (erro) {
            responderErro(res, erro, 'Erro ao cadastrar endereço.');
        }
    }

    async listaEnderecos(req: AuthRequest, res: Response) {
        try {
            this.validarProprietario(req);
            const enderecos = await this.enderecoService.listaEnderecos(Number(req.params.id_cliente));
            res.status(200).json(enderecos);
        } catch (erro) {
            responderErro(res, erro, 'Erro ao listar endereços.');
        }
    }

    async buscaEnderecoID(req: AuthRequest, res: Response) {
        try {
            this.validarProprietario(req);
            const endereco = await this.enderecoService.buscaEnderecoID(
                Number(req.params.id_cliente),
                Number(req.params.id_endereco)
            );
            res.status(200).json(endereco);
        } catch (erro) {
            responderErro(res, erro, 'Erro ao consultar endereço.');
        }
    }

    async atualizaEndereco(req: AuthRequest, res: Response) {
        try {
            this.validarProprietario(req);
            await this.enderecoService.atualizaEndereco(
                Number(req.params.id_cliente),
                Number(req.params.id_endereco),
                req.body
            );
            res.status(204).end();
        } catch (erro) {
            responderErro(res, erro, 'Erro ao atualizar endereço.');
        }
    }

    async removeEndereco(req: AuthRequest, res: Response) {
        try {
            this.validarProprietario(req);
            await this.enderecoService.removeEndereco(
                Number(req.params.id_cliente),
                Number(req.params.id_endereco)
            );
            res.status(204).end();
        } catch (erro) {
            responderErro(res, erro, 'Erro ao excluir endereço.');
        }
    }
}
