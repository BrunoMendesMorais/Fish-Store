import { Response } from 'express';
import { EnderecoService } from '../services/enderecoService';
import { AuthRequest } from '../services/AutenticacaoService';
import { ErrorApp } from '../models/Error';

export class EnderecoController {
    enderecoService = new EnderecoService();

    private trataErro(res: Response, erro: unknown, mensagemPadrao: string) {
        if (erro instanceof ErrorApp) {
            res.status(erro.status).json({ message: erro.message });
        } else if (erro instanceof Error && (erro.cause === 400 || erro.cause === 404)) {
            res.status(Number(erro.cause)).json({ message: erro.message });
        } else {
            console.error(erro);
            res.status(500).json({ message: mensagemPadrao });
        }
    }

    private validarProprietario(req: AuthRequest): void {
        if (Number(req.params.id_cliente) !== req.usuarioId) {
            throw new ErrorApp(403, 'O ID do cliente na URL deve corresponder ao usuário autenticado.');
        }
    }

    async insereEndereco(req: AuthRequest, res: Response) {
        try {
            this.validarProprietario(req);
            const endereco = await this.enderecoService.insereEndereco(Number(req.params.id_cliente), req.body);
            res.status(201).json(endereco);
        } catch (erro) {
            this.trataErro(res, erro, 'Erro ao cadastrar endereco.');
        }
    }

    async listaEnderecos(req: AuthRequest, res: Response) {
        try {
            this.validarProprietario(req);
            const enderecos = await this.enderecoService.listaEnderecos(Number(req.params.id_cliente));
            res.status(200).json(enderecos);
        } catch (erro) {
            this.trataErro(res, erro, 'Erro ao listar enderecos.');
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
            this.trataErro(res, erro, 'Erro ao consultar endereco.');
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
            this.trataErro(res, erro, 'Erro ao atualizar endereco.');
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
            this.trataErro(res, erro, 'Erro ao excluir endereco.');
        }
    }
}
