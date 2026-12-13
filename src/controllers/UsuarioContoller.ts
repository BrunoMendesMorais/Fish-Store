import { Response } from 'express';
import UsuarioService from '../services/UsuarioService';
import { ErrorApp } from '../models/Error';
import { AuthRequest } from '../services/AutenticacaoService';
import { responderErro } from '../utils/erroResponse';
import { removerArquivoUploadLocal, validarESalvarImagem } from '../utils/uploadImagem';

function cookieOpcoes(maxAgeMs?: number) {
    const rawSameSite = (process.env.COOKIE_SAMESITE ?? 'lax').toLowerCase();
    const sameSite: 'lax' | 'none' | 'strict' =
        rawSameSite === 'none' || rawSameSite === 'strict' ? rawSameSite : 'lax';
    const secure = process.env.NODE_ENV === 'production' || sameSite === 'none';

    return {
        httpOnly: true,
        secure,
        sameSite,
        ...(maxAgeMs !== undefined ? { maxAge: maxAgeMs } : {})
    };
}

export class UsuarioController {
    async cadastrar(req: AuthRequest, res: Response): Promise<Response> {
        try {
            const { nome, email, senha, telefone } = req.body ?? {};
            if (
                typeof nome !== 'string' ||
                !nome.trim() ||
                nome.trim().length > 100 ||
                typeof email !== 'string' ||
                !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
                email.trim().length > 150 ||
                typeof senha !== 'string' ||
                senha.length < 8 ||
                senha.length > 72
            ) {
                throw new ErrorApp(
                    400,
                    'Nome, e-mail válido, senha (mínimo 8 caracteres) e telefone (12 dígitos) são obrigatórios.',
                    'VALIDACAO_INVALIDA'
                );
            }

            const resultado = await UsuarioService.cadastrar(nome, email, senha, telefone);
            res.cookie('token', resultado.tokenSessao, cookieOpcoes(resultado.expiracaoSegundos * 1000));
            return res.status(201).json({
                mensagem: 'Usuário cadastrado com sucesso.',
                usuario: resultado.usuario
            });
        } catch (erro) {
            return responderErro(res, erro, 'Erro interno ao cadastrar usuário.');
        }
    }

    async login(req: AuthRequest, res: Response): Promise<Response> {
        try {
            const { email, senha } = req.body ?? {};
            if (typeof email !== 'string' || typeof senha !== 'string' || !email.trim() || !senha) {
                throw new ErrorApp(400, 'E-mail e senha são obrigatórios.', 'VALIDACAO_INVALIDA');
            }
            const resultado = await UsuarioService.login(email, senha);
            res.cookie('token', resultado.tokenSessao, cookieOpcoes(resultado.expiracaoSegundos * 1000));
            return res.status(200).json({
                mensagem: 'Login realizado com sucesso.',
                usuario: resultado.usuario
            });
        } catch (erro) {
            return responderErro(res, erro, 'Erro interno ao realizar login.');
        }
    }

    async logout(req: AuthRequest, res: Response): Promise<Response> {
        try {
            if (!req.usuarioId) throw new ErrorApp(401, 'Usuário não autenticado.', 'NAO_AUTENTICADO');
            await UsuarioService.logout(req.usuarioId);
            res.clearCookie('token', cookieOpcoes());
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
            if (!req.usuarioId) throw new ErrorApp(401, 'Usuário não autenticado.', 'NAO_AUTENTICADO');
            return res.status(200).json(await UsuarioService.perfil(req.usuarioId));
        } catch (erro) {
            return responderErro(res, erro, 'Erro interno ao consultar perfil.');
        }
    }

    async uploadImagemPerfil(req: AuthRequest, res: Response): Promise<Response> {
        let urlSalva: string | null = null;
        try {
            if (!req.usuarioId) throw new ErrorApp(401, 'Usuário não autenticado.', 'NAO_AUTENTICADO');
            if (!req.file) {
                throw new ErrorApp(
                    400,
                    'Nenhum arquivo de imagem foi enviado.',
                    'ARQUIVO_OBRIGATORIO',
                    [{ campo: 'imagem', mensagem: 'Envie uma imagem .jpg, .jpeg, .png ou .webp de até 2 MB.' }]
                );
            }
            urlSalva = await validarESalvarImagem(req.file, 'usuarios', req);
            return res.status(200).json(await UsuarioService.atualizarImagemUpload(req.usuarioId, urlSalva));
        } catch (erro) {
            if (urlSalva) await removerArquivoUploadLocal(urlSalva);
            return responderErro(res, erro, 'Erro interno ao enviar a imagem de perfil.');
        }
    }

    async removerImagemPerfil(req: AuthRequest, res: Response): Promise<Response> {
        try {
            if (!req.usuarioId) throw new ErrorApp(401, 'Usuário não autenticado.', 'NAO_AUTENTICADO');
            return res.status(200).json(await UsuarioService.removerImagem(req.usuarioId));
        } catch (erro) {
            return responderErro(res, erro, 'Erro interno ao remover a imagem de perfil.');
        }
    }

    async atualizaImagem(req: AuthRequest, res: Response): Promise<Response> {
        let urlSalva: string | null = null;
        try {
            if (!req.usuarioId) throw new ErrorApp(401, 'Usuário não autenticado.', 'NAO_AUTENTICADO');
            if (req.file) {
                urlSalva = await validarESalvarImagem(req.file, 'usuarios', req);
                return res.status(200).json(await UsuarioService.atualizarImagemUpload(req.usuarioId, urlSalva));
            }
            return res.status(200).json(await UsuarioService.atualizarImagem(req.usuarioId, req.body?.link_imagem));
        } catch (erro) {
            if (urlSalva) await removerArquivoUploadLocal(urlSalva);
            return responderErro(res, erro, 'Erro interno ao atualizar a imagem.');
        }
    }

    async atualizar(req: AuthRequest, res: Response): Promise<Response> {
        try {
            if (!req.usuarioId) throw new ErrorApp(401, 'Usuário não autenticado.', 'NAO_AUTENTICADO');
            return res.status(200).json(await UsuarioService.atualizar(req.usuarioId, req.body ?? {}));
        } catch (erro) {
            return responderErro(res, erro, 'Erro interno ao atualizar usuário.');
        }
    }

    async encerrarPropriaConta(req: AuthRequest, res: Response): Promise<Response> {
        try {
            if (!req.usuarioId) throw new ErrorApp(401, 'Usuário não autenticado.', 'NAO_AUTENTICADO');
            const resultado = await UsuarioService.excluirOuInativarUsuario(req.usuarioId);
            res.clearCookie('token', cookieOpcoes());
            return res.status(200).json(resultado);
        } catch (erro) {
            return responderErro(res, erro, 'Erro interno ao encerrar a conta.');
        }
    }

    async atualizarStatusAtivo(req: AuthRequest, res: Response): Promise<Response> {
        try {
            const id = Number(req.params.id_cliente);
            if (!Number.isInteger(id) || id <= 0) {
                throw new ErrorApp(400, 'ID de cliente inválido.', 'ID_INVALIDO');
            }
            const usuario = await UsuarioService.atualizarStatusAtivo(id, req.body?.ativo);
            return res.status(200).json(usuario);
        } catch (erro) {
            return responderErro(res, erro, 'Erro interno ao atualizar status do usuário.');
        }
    }

    async excluirUsuarioAdmin(req: AuthRequest, res: Response): Promise<Response> {
        try {
            const id = Number(req.params.id_cliente);
            if (!Number.isInteger(id) || id <= 0) {
                throw new ErrorApp(400, 'ID de cliente inválido.', 'ID_INVALIDO');
            }
            const resultado = await UsuarioService.excluirOuInativarUsuario(id);
            return res.status(200).json(resultado);
        } catch (erro) {
            return responderErro(res, erro, 'Erro interno ao excluir usuário.');
        }
    }
}

export const usuarioController = new UsuarioController();
