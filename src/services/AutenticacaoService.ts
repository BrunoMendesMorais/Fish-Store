import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { UsuarioRepository } from '../repositories/UsuarioRepository';
import { criarRespostaErro } from '../utils/erroResponse';

export interface AuthRequest extends Request {
    usuarioId?: number;
    usuarioAdm?: boolean;
}

export async function autenticar(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    const usuarioRepository = UsuarioRepository.getInstance();
    const token = req.cookies?.token;

    if (!token) {
        res.status(401).json(criarRespostaErro(401, 'Usuário não autenticado.', 'NAO_AUTENTICADO'));
        return;
    }

    try {
        const segr = process.env.JWT_SECRET;
        if (!segr) {
            res.status(500).json(criarRespostaErro(500, 'JWT_SECRET não configurado.', 'ERRO_CONFIGURACAO'));
            return;
        }

        const dados = jwt.verify(token, segr) as {
            id: number;
            token: string;
        };

        const estado = await usuarioRepository.getEstadoAuth(dados.id);

        if (!estado || !estado.token || dados.token !== estado.token) {
            res.status(401).json(criarRespostaErro(401, 'Token inválido ou expirado.', 'TOKEN_INVALIDO'));
            return;
        }

        if (!estado.ativo) {
            res.status(403).json(criarRespostaErro(403, 'Conta inativa. Acesso bloqueado.', 'CONTA_INATIVA'));
            return;
        }

        req.usuarioId = dados.id;
        req.usuarioAdm = estado.adm;

        next();
    } catch {
        res.status(401).json(criarRespostaErro(401, 'Token inválido ou expirado.', 'TOKEN_INVALIDO'));
    }
}

export async function exigirAdmin(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    if (!req.usuarioId) {
        res.status(401).json(criarRespostaErro(401, 'Usuário não autenticado.', 'NAO_AUTENTICADO'));
        return;
    }

    try {
        const estado = await UsuarioRepository.getInstance().getEstadoAuth(req.usuarioId);
        if (!estado) {
            res.status(401).json(criarRespostaErro(401, 'Usuário não autenticado.', 'NAO_AUTENTICADO'));
            return;
        }
        if (!estado.ativo) {
            res.status(403).json(criarRespostaErro(403, 'Conta inativa. Acesso bloqueado.', 'CONTA_INATIVA'));
            return;
        }
        if (!estado.adm) {
            res.status(403).json(criarRespostaErro(403, 'Acesso restrito a administradores.', 'ACESSO_NEGADO'));
            return;
        }
        req.usuarioAdm = true;
        next();
    } catch {
        res.status(500).json(criarRespostaErro(500, 'Não foi possível validar as permissões.', 'ERRO_INTERNO'));
    }
}
