import { Response } from 'express';
import UsuarioService from '../services/UsuarioService';
import { ErrorApp } from '../models/Error';
import { AuthRequest } from '../services/AutenticacaoService';

function responderErro(res: Response, erro: unknown, mensagemPadrao: string): Response {
    if (erro instanceof ErrorApp) return res.status(erro.status).json({ mensagem: erro.message });
    console.error(erro);
    return res.status(500).json({ mensagem: mensagemPadrao });
}

export class UsuarioController {
    async cadastrar(req: AuthRequest, res: Response): Promise<Response> {
        try {
            const { nome, email, senha, telefone } = req.body ?? {};
            if (typeof nome !== 'string' || !nome.trim() || nome.trim().length > 100 || typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || email.trim().length > 150 || typeof senha !== 'string' || senha.length < 8 || senha.length > 72) {
                throw new ErrorApp(400, 'Nome, e-mail e senha com pelo menos 8 caracteres são obrigatórios.');
            }
            if (telefone !== undefined && telefone !== null && (typeof telefone !== 'string' || telefone.trim().length > 20)) {
                throw new ErrorApp(400, 'Telefone inválido.');
            }
            const usuario = await UsuarioService.cadastrar(nome, email, senha, telefone);
            return res.status(201).json({ mensagem: 'Usuário cadastrado com sucesso.', usuario });
        } catch (erro) {
            return responderErro(res, erro, 'Erro interno ao cadastrar usuário.');
        }
    }

    async login(req: AuthRequest, res: Response): Promise<Response> {
        try {
            const { email, senha } = req.body ?? {};
            if (typeof email !== 'string' || typeof senha !== 'string' || !email.trim() || !senha) {
                throw new ErrorApp(400, 'E-mail e senha são obrigatórios.');
            }
            const resultado = await UsuarioService.login(email, senha);
            res.cookie('token', resultado.tokenSessao, {
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production',
                sameSite: 'lax',
                maxAge: 15 * 60 * 1000
            });
            return res.status(200).json({ mensagem: 'Login realizado com sucesso.', usuario: resultado.usuario });
        } catch (erro) {
            return responderErro(res, erro, 'Erro interno ao realizar login.');
        }
    }

    async logout(req: AuthRequest, res: Response): Promise<Response> {
        try {
            if (!req.usuarioId) throw new ErrorApp(401, 'Usuário não autenticado.');
            await UsuarioService.logout(req.usuarioId);
            res.clearCookie('token', {
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production',
                sameSite: 'lax'
            });
            return res.status(200).json({ mensagem: 'Logout realizado com sucesso.' });
        } catch (erro) {
            return responderErro(res, erro, 'Erro interno ao encerrar a sessão.');
        }
    }

    async listar(_req: AuthRequest, res: Response): Promise<Response> {
        try {
            return res.status(200).json(await UsuarioService.listar());
        } catch (erro) {
            return responderErro(res, erro, 'Erro interno ao listar usuários.');
        }
    }

    async perfil(req: AuthRequest, res: Response): Promise<Response> {
        try {
            if (!req.usuarioId) throw new ErrorApp(401, 'Usuário não autenticado.');
            return res.status(200).json(await UsuarioService.perfil(req.usuarioId));
        } catch (erro) {
            return responderErro(res, erro, 'Erro interno ao consultar perfil.');
        }
    }

    async atualizaImagem(req: AuthRequest, res: Response): Promise<Response> {
        try {
            if (!req.usuarioId) throw new ErrorApp(401, 'Usuário não autenticado.');
            return res.status(200).json(await UsuarioService.atualizarImagem(req.usuarioId, req.body?.link_imagem));
        } catch (erro) {
            return responderErro(res, erro, 'Erro interno ao atualizar a imagem.');
        }
    }

    async atualizar(req: AuthRequest, res: Response): Promise<Response> {
        try {
            if (!req.usuarioId) throw new ErrorApp(401, 'Usuário não autenticado.');
            return res.status(200).json(await UsuarioService.atualizar(req.usuarioId, req.body ?? {}));
        } catch (erro) {
            return responderErro(res, erro, 'Erro interno ao atualizar usuário.');
        }
    }
}

export const usuarioController = new UsuarioController();
