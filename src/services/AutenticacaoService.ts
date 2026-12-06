import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { UsuarioRepository } from '../repositories/UsuarioRepository';
import { ErrorApp } from '../models/Error';

export interface AuthRequest extends Request {
    usuarioId?: number;
}
export async function autenticar(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    const usuarioRepository = UsuarioRepository.getInstance();

    const token = req.cookies?.token;

    if (!token) {
        res.status(401).json({
            mensagem: 'Usuário não autenticado'
        });
        return;
    }

    try {
        const segr = process.env.JWT_SECRET;

        if (!segr) {
            throw new ErrorApp(500, 'JWT_SECRET não configurado');
        }

        const dados = jwt.verify(token, segr) as {
            id: number;
            token: string;
        };

        const usuarioToken = await usuarioRepository.getToken(dados.id);

        if (!usuarioToken || dados.token !== usuarioToken) {
            throw new ErrorApp(401, 'Token inválido');
        }

        req.usuarioId = dados.id;

        next();
        return;

    } catch {
        res.status(401).json({
            mensagem: 'Token inválido ou expirado'
        });
    }
}

export async function exigirAdmin(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    if (!req.usuarioId) {
        res.status(401).json({ mensagem: 'Usuário não autenticado' });
        return;
    }

    try {
        const usuario = await UsuarioRepository.getInstance().listaUsuarioPorId(req.usuarioId);
        if (!usuario?.adm) {
            res.status(403).json({ mensagem: 'Acesso restrito a administradores.' });
            return;
        }
        next();
    } catch {
        res.status(500).json({ mensagem: 'Não foi possível validar as permissões.' });
    }
}
