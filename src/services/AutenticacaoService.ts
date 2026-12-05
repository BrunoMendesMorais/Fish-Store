import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { UsuarioRepository } from '../repositories/UsuarioRepository';
import { Usuario } from '../models/Usuario';
import { ErrorApp } from '../models/Error';

export interface AuthRequest extends Request {
    usuarioId?: number;
}
//Ainda preciso testar, meu postman não está funcionando
export async function autenticar(req: AuthRequest, res: Response,next: NextFunction) {
    const usuarioRepository = UsuarioRepository.getInstance();

    const token = req.cookies?.token;

    if (!token) {
        return res.status(401).json({
            mensagem: 'Usuário não autenticado'
        });
    }

    try {
        const segr = process.env.JWT_SECRET;

        if (!segr) {
            throw new Error('JWT_SECRET não configurado');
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

        return next();

    } catch {
        return res.status(401).json({
            mensagem: 'Token inválido ou expirado'
        });
    }
}