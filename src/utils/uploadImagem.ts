import { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { ErrorApp } from '../models/Error';
import { responderErro } from './erroResponse';

const LIMITE_BYTES_IMAGEM = 2 * 1024 * 1024; // 2 MB

export const UPLOADS_ROOT = process.env.UPLOADS_DIR
    ? path.resolve(process.env.UPLOADS_DIR)
    : path.resolve(__dirname, '..', '..', 'uploads');

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: LIMITE_BYTES_IMAGEM }
});

const uploadCampos = upload.fields([
    { name: 'imagem', maxCount: 1 },
    { name: 'file', maxCount: 1 }
]);

type TipoImagemDetectado = 'jpeg' | 'png' | 'webp';

const EXTENSOES_VALIDAS: Record<string, TipoImagemDetectado> = {
    '.jpg': 'jpeg',
    '.jpeg': 'jpeg',
    '.png': 'png',
    '.webp': 'webp'
};

const MIMES_VALIDOS: Record<string, TipoImagemDetectado> = {
    'image/jpeg': 'jpeg',
    'image/jpg': 'jpeg',
    'image/png': 'png',
    'image/webp': 'webp'
};

export function detectarTipoPorMagicBytes(buffer: Buffer): TipoImagemDetectado | null {
    if (!Buffer.isBuffer(buffer) || buffer.length < 12) {
        return null;
    }

    // JPEG: FF D8 FF
    if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
        return 'jpeg';
    }

    // PNG: 89 50 4E 47 0D 0A 1A 0A
    if (
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47 &&
        buffer[4] === 0x0d &&
        buffer[5] === 0x0a &&
        buffer[6] === 0x1a &&
        buffer[7] === 0x0a
    ) {
        return 'png';
    }

    // WEBP: "RIFF" (0..3) + "WEBP" (8..11)
    if (
        buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    ) {
        return 'webp';
    }

    return null;
}

export function validarBufferImagem(file: Express.Multer.File): { extNormalizada: string; tipo: TipoImagemDetectado } {
    if (file.size > LIMITE_BYTES_IMAGEM || file.buffer.length > LIMITE_BYTES_IMAGEM) {
        throw new ErrorApp(
            413,
            'O arquivo excede o tamanho máximo permitido de 2 MB.',
            'ARQUIVO_MUITO_GRANDE',
            [{ campo: 'imagem', mensagem: 'Tamanho máximo permitido: 2 MB.' }]
        );
    }

    const extOriginal = path.extname(file.originalname || '').toLowerCase();
    const tipoExt = EXTENSOES_VALIDAS[extOriginal];
    const tipoMime = MIMES_VALIDOS[(file.mimetype || '').toLowerCase()];
    const tipoMagic = detectarTipoPorMagicBytes(file.buffer);

    if (!tipoExt || !tipoMime || !tipoMagic || tipoExt !== tipoMagic || tipoMime !== tipoMagic) {
        throw new ErrorApp(
            400,
            'Arquivo inválido. Envie apenas imagens .jpg, .jpeg, .png ou .webp de até 2 MB.',
            'FORMATO_ARQUIVO_INVALIDO',
            [{ campo: 'imagem', mensagem: 'Apenas arquivos .jpg, .jpeg, .png ou .webp válidos são aceitos.' }]
        );
    }

    const extNormalizada = extOriginal === '.jpeg' ? '.jpg' : extOriginal;
    return { extNormalizada, tipo: tipoMagic };
}

function normalizarArquivoUnico(req: Request): void {
    const files = req.files as Record<string, Express.Multer.File[]> | undefined;
    if (!req.file && files) {
        req.file = files.imagem?.[0] ?? files.file?.[0];
    }
}

export function uploadImagemOpcional(req: Request, res: Response, next: NextFunction): void {
    uploadCampos(req, res, (erro: unknown) => {
        if (erro) {
            responderErro(res, erro, 'Erro ao processar o arquivo enviado.');
            return;
        }
        normalizarArquivoUnico(req);
        next();
    });
}

export function uploadImagemObrigatoria(req: Request, res: Response, next: NextFunction): void {
    uploadCampos(req, res, (erro: unknown) => {
        if (erro) {
            responderErro(res, erro, 'Erro ao processar o arquivo enviado.');
            return;
        }
        normalizarArquivoUnico(req);
        if (!req.file) {
            responderErro(
                res,
                new ErrorApp(
                    400,
                    'Nenhum arquivo de imagem foi enviado.',
                    'ARQUIVO_OBRIGATORIO',
                    [{ campo: 'imagem', mensagem: 'Envie um arquivo .jpg, .jpeg, .png ou .webp de até 2 MB.' }]
                ),
                'Erro ao processar o arquivo enviado.'
            );
            return;
        }
        next();
    });
}

export async function validarESalvarImagem(
    file: Express.Multer.File,
    subpasta: 'usuarios' | 'produtos',
    req: Request
): Promise<string> {
    const { extNormalizada } = validarBufferImagem(file);

    const diretorioDestino = path.join(UPLOADS_ROOT, subpasta);
    await fs.mkdir(diretorioDestino, { recursive: true });

    const nomeArquivo = `${randomUUID()}${extNormalizada}`;
    const caminhoCompleto = path.join(diretorioDestino, nomeArquivo);
    await fs.writeFile(caminhoCompleto, file.buffer);

    const host = req.get('host');
    const caminhoRelativo = `/uploads/${subpasta}/${nomeArquivo}`;
    return host ? `${req.protocol}://${host}${caminhoRelativo}` : caminhoRelativo;
}

export async function removerArquivoUploadLocal(urlImg: string | null | undefined): Promise<void> {
    if (!urlImg || typeof urlImg !== 'string') {
        return;
    }

    const idx = urlImg.indexOf('/uploads/');
    if (idx === -1) {
        return;
    }

    const caminhoAposUploads = urlImg.slice(idx + '/uploads/'.length).split('?')[0].split('#')[0];
    if (!caminhoAposUploads) {
        return;
    }

    const baseDir = UPLOADS_ROOT;
    const alvo = path.resolve(baseDir, caminhoAposUploads);

    // Proteção contra path traversal
    if (!alvo.startsWith(baseDir + path.sep)) {
        return;
    }

    try {
        await fs.unlink(alvo);
    } catch (erro: unknown) {
        const err = erro as NodeJS.ErrnoException;
        if (err?.code !== 'ENOENT') {
            console.error('Erro ao remover arquivo local de imagem:', err);
        }
    }
}
