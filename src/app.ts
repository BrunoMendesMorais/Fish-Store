import express, { NextFunction, Request, Response } from "express"
import router from "./routes/router"
import cookieparse from 'cookie-parser';
import { inicializarBanco } from "./database/mysql"

import 'dotenv/config'

const app = express()

const PORT = process.env.PORT || 3000

app.use(express.json())
app.use(cookieparse());
app.use("/api", router)
app.use((_req, res) => {
    res.status(404).json({ mensagem: 'Rota não encontrada.' });
});
app.use((erro: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) {
        next(erro);
        return;
    }
    if (erro instanceof SyntaxError && 'body' in erro) {
        res.status(400).json({ mensagem: 'Corpo JSON inválido.' });
        return;
    }
    console.error(erro);
    res.status(500).json({ mensagem: 'Erro interno do servidor.' });
});


async function startServer() {
    await inicializarBanco();

    app.listen(PORT, () => {
        console.log(`Servidor rodando em http://localhost:${PORT}`);
    });
}

startServer();
