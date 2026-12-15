import express, { NextFunction, Request, Response } from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import swaggerUi from 'swagger-ui-express';
import 'dotenv/config';

import router from './routes/router';
import { inicializarBanco } from './database/mysql';
import { openApiSpec } from './docs/openapi';
import { criarRespostaErro, responderErro } from './utils/erroResponse';
import { UPLOADS_ROOT } from './utils/uploadImagem';

const app = express();
app.set('trust proxy', 1);

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';

export function normalizarOrigem(valor: string): string {
    const limpo = valor.trim().replace(/^['"]|['"]$/g, '').trim();
    if (!limpo) return '';
    if (limpo === '*') return '*';

    if (/^https?:\/\//i.test(limpo)) {
        try {
            return new URL(limpo).origin.toLowerCase();
        } catch {
            return limpo.replace(/\/+$/, '').toLowerCase();
        }
    }

    return limpo.replace(/\/+$/, '').toLowerCase();
}

export function carregarOrigensPermitidas(corsEnv: string | undefined = process.env.CORS_ORIGIN): string[] {
    const lista = (corsEnv ?? '')
        .split(/[,;\s]+/)
        .map((o) => normalizarOrigem(o))
        .filter(Boolean);

    return lista.length > 0 ? lista : ['http://localhost:4200'];
}

export function origemEhPermitida(origin: string | undefined, permitidas: string[]): boolean {
    if (!origin) return true;
    if (permitidas.includes('*')) return true;

    const origemNorm = normalizarOrigem(origin);
    if (!origemNorm) return false;

    for (const regra of permitidas) {
        if (regra === origemNorm) {
            return true;
        }
        if (regra.includes('*')) {
            const escapada = regra.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]+');
            if (new RegExp(`^${escapada}$`, 'i').test(origemNorm)) {
                return true;
            }
        }
    }

    return false;
}

const origensPermitidas = carregarOrigensPermitidas();

app.use(
    cors({
        origin(origin, callback) {
            if (origemEhPermitida(origin, origensPermitidas)) {
                callback(null, true);
            } else {
                console.warn(
                    `[CORS] Origem bloqueada: "${origin}" | Origens permitidas: ${origensPermitidas.join(', ')}`
                );
                callback(null, false);
            }
        },
        credentials: true,
        exposedHeaders: ['X-Total-Count']
    })
);

app.use(express.json());
app.use(cookieParser());

app.use('/uploads', express.static(UPLOADS_ROOT));

app.get('/health', (_req, res) => {
    res.status(200).json({ status: 'ok', env: process.env.NODE_ENV ?? 'development' });
});

app.get('/openapi.json', (_req, res) => {
    res.status(200).json(openApiSpec);
});
app.use('/swagger-ui', swaggerUi.serve, swaggerUi.setup(openApiSpec));

app.use('/api', router);

app.use((_req, res) => {
    res.status(404).json(criarRespostaErro(404, 'Rota não encontrada.', 'ROTA_NAO_ENCONTRADA'));
});

app.use((erro: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) {
        next(erro);
        return;
    }
    if (erro instanceof SyntaxError && 'body' in erro) {
        res.status(400).json(criarRespostaErro(400, 'Corpo JSON inválido.', 'JSON_INVALIDO'));
        return;
    }
    responderErro(res, erro, 'Erro interno do servidor.');
});

export async function startServer() {
    try {
        await inicializarBanco();
        console.log(`[CORS] Origens permitidas: ${origensPermitidas.join(', ')}`);
        return app.listen(PORT, HOST, () => {
            console.log(`Servidor rodando em http://${HOST}:${PORT}`);
        });
    } catch {
        process.exit(1);
    }
}

if (require.main === module) {
    startServer();
}

export default app;
