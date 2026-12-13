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

const origensPermitidas = (process.env.CORS_ORIGIN ?? 'http://localhost:4200')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

app.use(
    cors({
        origin(origin, callback) {
            if (!origin || origensPermitidas.includes(origin)) {
                callback(null, true);
            } else {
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
