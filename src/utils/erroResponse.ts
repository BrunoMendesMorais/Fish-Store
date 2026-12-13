import { Response } from 'express';
import multer from 'multer';
import { ErroCampo, ErrorApp } from '../models/Error';

export interface RespostaErroPadrao {
    timestamp: string;
    status: number;
    codigo: string;
    mensagem: string;
    erros: ErroCampo[];
}

const CODIGOS_PADRAO: Record<number, string> = {
    400: 'VALIDACAO_INVALIDA',
    401: 'NAO_AUTENTICADO',
    403: 'ACESSO_NEGADO',
    404: 'RECURSO_NAO_ENCONTRADO',
    409: 'CONFLITO',
    413: 'ARQUIVO_MUITO_GRANDE',
    422: 'REGRA_DE_NEGOCIO',
    500: 'ERRO_INTERNO'
};

export function codigoPadraoPorStatus(status: number): string {
    return CODIGOS_PADRAO[status] ?? (status >= 500 ? 'ERRO_INTERNO' : 'ERRO_REQUISICAO');
}

export function criarRespostaErro(
    status: number,
    mensagem: string,
    codigo?: string,
    erros: ErroCampo[] = []
): RespostaErroPadrao {
    return {
        timestamp: new Date().toISOString(),
        status,
        codigo: codigo ?? codigoPadraoPorStatus(status),
        mensagem,
        erros
    };
}

export function responderErro(res: Response, erro: unknown, mensagemPadrao: string): Response {
    if (erro instanceof ErrorApp) {
        return res.status(erro.status).json(
            criarRespostaErro(erro.status, erro.message, erro.codigo, erro.erros)
        );
    }

    if (erro instanceof multer.MulterError) {
        if (erro.code === 'LIMIT_FILE_SIZE') {
            return res.status(413).json(
                criarRespostaErro(
                    413,
                    'O arquivo excede o tamanho máximo permitido de 2 MB.',
                    'ARQUIVO_MUITO_GRANDE',
                    [{ campo: erro.field || 'imagem', mensagem: 'Tamanho máximo permitido: 2 MB.' }]
                )
            );
        }
        return res.status(400).json(
            criarRespostaErro(
                400,
                `Erro no upload do arquivo: ${erro.message}`,
                'ERRO_UPLOAD',
                [{ campo: erro.field || 'imagem', mensagem: erro.message }]
            )
        );
    }

    console.error(erro);
    return res.status(500).json(criarRespostaErro(500, mensagemPadrao, 'ERRO_INTERNO'));
}
