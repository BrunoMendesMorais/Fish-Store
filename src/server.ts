import { startServer } from './app';
import { fecharConexao } from './database/mysql';

let encerrando = false;

async function iniciar() {
    const server = await startServer();

    const encerrarGraciosamente = (sinal: string) => {
        if (encerrando) return;
        encerrando = true;
        console.log(`Recebido ${sinal}. Encerrando servidor HTTP e conexões com o banco...`);

        server.close(async () => {
            try {
                await fecharConexao();
            } finally {
                process.exit(0);
            }
        });

        setTimeout(() => {
            console.error('Tempo limite no encerramento gracioso. Finalizando processo.');
            process.exit(1);
        }, 10000).unref();
    };

    process.on('SIGTERM', () => encerrarGraciosamente('SIGTERM'));
    process.on('SIGINT', () => encerrarGraciosamente('SIGINT'));
}

iniciar();
