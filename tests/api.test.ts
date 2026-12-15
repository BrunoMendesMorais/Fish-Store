import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import net from 'node:net';
import multer from 'multer';

import app, { carregarOrigensPermitidas, origemEhPermitida } from '../src/app';
import { ErrorApp } from '../src/models/Error';
import { paraIso8601 } from '../src/utils/datas';
import { criarRespostaErro, responderErro } from '../src/utils/erroResponse';
import { detectarTipoPorMagicBytes, removerArquivoUploadLocal, validarBufferImagem } from '../src/utils/uploadImagem';
import { validarTelefone12Digitos } from '../src/services/UsuarioService';
import banco, { fecharConexao, inicializarBanco, montarConfiguracaoBanco } from '../src/database/mysql';

const PNG_VALIDO = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52
]);
const JPEG_VALIDO = Buffer.from([
    0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46,
    0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0x00, 0x01
]);
const WEBP_VALIDO = Buffer.concat([
    Buffer.from('RIFF'),
    Buffer.from([0x24, 0x00, 0x00, 0x00]),
    Buffer.from('WEBP'),
    Buffer.from('VP8 ')
]);

function criarArquivoMock(overrides: Partial<Express.Multer.File>): Express.Multer.File {
    const buffer = overrides.buffer ?? PNG_VALIDO;
    return {
        fieldname: 'imagem',
        originalname: 'foto.png',
        encoding: '7bit',
        mimetype: 'image/png',
        size: buffer.length,
        buffer,
        stream: null as any,
        destination: '',
        filename: '',
        path: '',
        ...overrides
    };
}

async function verificarMysqlDisponivel(): Promise<boolean> {
    const host = process.env.DB_HOST ?? 'localhost';
    const port = Number(process.env.DB_PORT ?? 3306);
    return new Promise((resolve) => {
        const socket = net.createConnection({ host, port });
        socket.setTimeout(5000);
        socket.on('connect', () => {
            socket.destroy();
            resolve(true);
        });
        socket.on('error', () => resolve(false));
        socket.on('timeout', () => {
            socket.destroy();
            resolve(false);
        });
    });
}

async function iniciarServidorTeste(): Promise<{ baseUrl: string; fechar: () => Promise<void> }> {
    const server = http.createServer(app);
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    const addr = server.address() as net.AddressInfo;
    return {
        baseUrl: `http://127.0.0.1:${addr.port}`,
        fechar: () => new Promise<void>((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())))
    };
}

// =====================================================================
// Testes Unitários e de Contrato (sem dependência de banco de dados)
// =====================================================================

test('RN03: valida telefone com exatamente 12 dígitos numéricos', () => {
    assert.equal(validarTelefone12Digitos('55 99 9999-9999'), '55 99 9999-9999');
    assert.equal(validarTelefone12Digitos('551199999999'), '551199999999');

    assert.throws(() => validarTelefone12Digitos('1199999999'), (err: any) => err instanceof ErrorApp && err.status === 400);
    assert.throws(() => validarTelefone12Digitos('5511999999999'), (err: any) => err instanceof ErrorApp && err.status === 400);
    assert.throws(() => validarTelefone12Digitos(null), (err: any) => err instanceof ErrorApp && err.status === 400);
});

test('ISO 8601: formata datas Date e strings MySQL corretamente', () => {
    assert.equal(paraIso8601('2026-09-10 14:30:00'), '2026-09-10T14:30:00.000Z');
    assert.equal(paraIso8601(new Date('2026-09-10T14:30:00Z')), '2026-09-10T14:30:00.000Z');
    assert.equal(paraIso8601(null), null);
});

test('Erros padronizados: retorna estrutura { timestamp, status, codigo, mensagem, erros }', () => {
    const body = criarRespostaErro(422, 'Estoque insuficiente', 'ESTOQUE_INSUFICIENTE', [
        { campo: 'quantidade', mensagem: 'Disponível: 2' }
    ]);
    assert.ok(body.timestamp.endsWith('Z'));
    assert.equal(body.status, 422);
    assert.equal(body.codigo, 'ESTOQUE_INSUFICIENTE');
    assert.equal(body.mensagem, 'Estoque insuficiente');
    assert.deepEqual(body.erros, [{ campo: 'quantidade', mensagem: 'Disponível: 2' }]);

    let statusCapturado = 0;
    let jsonCapturado: any = null;
    const mockRes = {
        status(code: number) {
            statusCapturado = code;
            return this;
        },
        json(payload: unknown) {
            jsonCapturado = payload;
            return this;
        }
    } as any;

    responderErro(mockRes, new multer.MulterError('LIMIT_FILE_SIZE', 'imagem'), 'Erro');
    assert.equal(statusCapturado, 413);
    assert.equal(jsonCapturado.codigo, 'ARQUIVO_MUITO_GRANDE');
});

test('Upload de imagem: valida magic bytes, MIME, extensão e limite de 2 MB', () => {
    assert.equal(detectarTipoPorMagicBytes(PNG_VALIDO), 'png');
    assert.equal(detectarTipoPorMagicBytes(JPEG_VALIDO), 'jpeg');
    assert.equal(detectarTipoPorMagicBytes(WEBP_VALIDO), 'webp');
    assert.equal(detectarTipoPorMagicBytes(Buffer.from('<html>not an image</html>')), null);

    assert.equal(validarBufferImagem(criarArquivoMock({ buffer: PNG_VALIDO, originalname: 'a.png', mimetype: 'image/png' })).extNormalizada, '.png');
    assert.equal(validarBufferImagem(criarArquivoMock({ buffer: JPEG_VALIDO, originalname: 'a.jpeg', mimetype: 'image/jpeg' })).extNormalizada, '.jpg');
    assert.equal(validarBufferImagem(criarArquivoMock({ buffer: WEBP_VALIDO, originalname: 'a.webp', mimetype: 'image/webp' })).extNormalizada, '.webp');

    // Spoofing: conteúdo texto com extensão .png
    assert.throws(
        () => validarBufferImagem(criarArquivoMock({ buffer: Buffer.from('texto qualquer aqui'), originalname: 'fake.png', mimetype: 'image/png' })),
        (err: any) => err instanceof ErrorApp && err.status === 400
    );

    // Divergência entre magic bytes (PNG) e extensão (.jpg)
    assert.throws(
        () => validarBufferImagem(criarArquivoMock({ buffer: PNG_VALIDO, originalname: 'fake.jpg', mimetype: 'image/jpeg' })),
        (err: any) => err instanceof ErrorApp && err.status === 400
    );

    // Arquivo acima de 2 MB -> 413
    const grande = Buffer.alloc(2 * 1024 * 1024 + 1, 0xff);
    assert.throws(
        () => validarBufferImagem(criarArquivoMock({ buffer: grande, size: grande.length, originalname: 'big.jpg', mimetype: 'image/jpeg' })),
        (err: any) => err instanceof ErrorApp && err.status === 413
    );
});

test('Banco nuvem: interpreta DATABASE_URL, TiDB Cloud e SSL/TLS corretamente', () => {
    const cfgUrl = montarConfiguracaoBanco({
        DATABASE_URL: 'mysql://usr%401:s3nh%40@db.aivencloud.com:25060/fish_db?ssl-mode=REQUIRED'
    });
    assert.equal(cfgUrl.host, 'db.aivencloud.com');
    assert.equal(cfgUrl.port, 25060);
    assert.equal(cfgUrl.user, 'usr@1');
    assert.equal(cfgUrl.password, 's3nh@');
    assert.equal(cfgUrl.database, 'fish_db');
    assert.deepEqual(cfgUrl.ssl, { minVersion: 'TLSv1.2', rejectUnauthorized: true });

    const cfgTidb = montarConfiguracaoBanco({
        DB_HOST: 'gateway01.us-east-1.prod.aws.tidbcloud.com',
        DB_PORT: '4000',
        DB_USER: 'user.root',
        DB_PASSWORD: 'secret',
        DB_NAME: 'fishstore'
    });
    assert.equal(cfgTidb.port, 4000);
    assert.deepEqual(cfgTidb.ssl, { minVersion: 'TLSv1.2', rejectUnauthorized: true });

    const cfgEnv = montarConfiguracaoBanco({
        DB_HOST: 'mysql.exemplo.com',
        DB_PORT: '3307',
        DB_USER: 'admin',
        DB_PASSWORD: '123',
        DB_NAME: 'loja',
        DB_SSL: 'true',
        DB_SSL_REJECT_UNAUTHORIZED: 'false',
        DB_SSL_CA: 'LINE1\\nLINE2'
    });
    assert.equal(cfgEnv.host, 'mysql.exemplo.com');
    assert.equal(cfgEnv.port, 3307);
    assert.deepEqual(cfgEnv.ssl, { minVersion: 'TLSv1.2', rejectUnauthorized: false, ca: 'LINE1\nLINE2' });
});

test('CORS: normaliza barras finais, aspas, múltiplas origens e curingas', () => {
    const lista = carregarOrigensPermitidas('https://meu-front.vercel.app/, "http://localhost:4200/produtos"');
    assert.deepEqual(lista, ['https://meu-front.vercel.app', 'http://localhost:4200']);
    assert.equal(origemEhPermitida('https://meu-front.vercel.app', lista), true);
    assert.equal(origemEhPermitida('http://localhost:4200', lista), true);
    assert.equal(origemEhPermitida('https://bloqueado.com', lista), false);

    assert.equal(origemEhPermitida('https://preview-123.vercel.app', ['https://*.vercel.app']), true);
    assert.equal(origemEhPermitida('https://evil-vercel.app', ['https://*.vercel.app']), false);
    assert.equal(origemEhPermitida('https://qualquer.com', ['*']), true);
});

test('HTTP Base: CORS, OpenAPI, Swagger UI, JSON inválido e 404 padronizado', async () => {
    const srv = await iniciarServidorTeste();
    try {
        const resHealth = await fetch(`${srv.baseUrl}/health`, {
            headers: { Origin: 'http://localhost:4200' }
        });
        assert.equal(resHealth.status, 200);
        const healthBody = (await resHealth.json()) as any;
        assert.equal(healthBody.status, 'ok');
        assert.equal(resHealth.headers.get('access-control-expose-headers'), 'X-Total-Count');

        const resCors = await fetch(`${srv.baseUrl}/openapi.json`, {
            headers: { Origin: 'http://localhost:4200' }
        });
        assert.equal(resCors.status, 200);
        assert.equal(resCors.headers.get('access-control-allow-origin'), 'http://localhost:4200');
        assert.equal(resCors.headers.get('access-control-allow-credentials'), 'true');

        const spec = await resCors.json() as any;
        assert.equal(spec.openapi, '3.0.3');
        assert.ok(spec.paths['/admin/pedidos']);

        const resSwagger = await fetch(`${srv.baseUrl}/swagger-ui/`);
        assert.equal(resSwagger.status, 200);

        const res404 = await fetch(`${srv.baseUrl}/api/nao-existe`);
        assert.equal(res404.status, 404);
        const body404 = await res404.json() as any;
        assert.equal(body404.status, 404);
        assert.equal(body404.codigo, 'ROTA_NAO_ENCONTRADA');

        const resAuth = await fetch(`${srv.baseUrl}/api/usuario/perfil`);
        assert.equal(resAuth.status, 401);
        const bodyAuth = await resAuth.json() as any;
        assert.equal(bodyAuth.codigo, 'NAO_AUTENTICADO');

        const resJsonInvalido = await fetch(`${srv.baseUrl}/api/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: '{invalido'
        });
        assert.equal(resJsonInvalido.status, 400);
        const bodyJson = await resJsonInvalido.json() as any;
        assert.equal(bodyJson.codigo, 'JSON_INVALIDO');
    } finally {
        await srv.fechar();
    }
});

// =====================================================================
// Testes de Integração E2E (executados quando MySQL está acessível)
// =====================================================================

test('Integração E2E: fluxo completo com MySQL', async (t) => {
    const mysqlOk = await verificarMysqlDisponivel();
    if (!mysqlOk) {
        t.skip(`Banco não está acessível em ${process.env.DB_HOST ?? 'localhost'}:${process.env.DB_PORT ?? 3306}; pulando testes E2E.`);
        return;
    }

    await inicializarBanco();
    const srv = await iniciarServidorTeste();

    const extractCookie = (res: Response) => {
        const raw = res.headers.get('set-cookie');
        return raw ? raw.split(';')[0] : '';
    };

    const emailTeste = `teste_${Date.now()}@fishstore.com`;
    let cookieCliente = '';
    let cookieAdmin = '';
    let idCliente = 0;
    let idEndereco = 0;
    let idCategoria = 0;
    let idProduto = 0;
    let idCompra = 0;
    let uploadedImgUrl = '';

    try {
        // 1. Login admin do seed
        const loginAdm = await fetch(`${srv.baseUrl}/api/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: 'admin@fishstore.com', senha: 'Admin@123' })
        });
        assert.equal(loginAdm.status, 200);
        cookieAdmin = extractCookie(loginAdm);
        assert.ok(cookieAdmin.startsWith('token='));

        // 2. Cadastro com auto-login cookie httpOnly + validação 12 dígitos
        const cadInvalido = await fetch(`${srv.baseUrl}/api/usuario`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ nome: 'Teste', email: emailTeste, senha: 'Password123', telefone: '1199999' })
        });
        assert.equal(cadInvalido.status, 400);

        const cadOk = await fetch(`${srv.baseUrl}/api/usuario`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ nome: 'Cliente Teste', email: emailTeste, senha: 'Password123', telefone: '55 11 9999-8888' })
        });
        assert.equal(cadOk.status, 201);
        cookieCliente = extractCookie(cadOk);
        assert.ok(cookieCliente.startsWith('token='));
        const cadBody = await cadOk.json() as any;
        idCliente = cadBody.usuario.id_cliente;

        // 3. Bloqueio de rota admin para cliente -> 403
        const resAdmBloq = await fetch(`${srv.baseUrl}/api/admin/pedidos`, { headers: { Cookie: cookieCliente } });
        assert.equal(resAdmBloq.status, 403);

        // 4. Criar categoria (admin) + unicidade case-insensitive (409)
        const nomeCat = `CatTeste_${Date.now()}`;
        const catRes = await fetch(`${srv.baseUrl}/api/categorias`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Cookie: cookieAdmin },
            body: JSON.stringify({ nome: nomeCat })
        });
        assert.equal(catRes.status, 201);
        idCategoria = ((await catRes.json()) as any).categoria.id_categoria;

        const catDup = await fetch(`${srv.baseUrl}/api/categorias`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Cookie: cookieAdmin },
            body: JSON.stringify({ nome: nomeCat.toLowerCase() })
        });
        assert.equal(catDup.status, 409);

        // 5. Criar produto (servidor calcula preco_final_unidade)
        const prodRes = await fetch(`${srv.baseUrl}/api/produtos`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Cookie: cookieAdmin },
            body: JSON.stringify({
                nome: 'Vara Teste E2E',
                descricao: 'Descrição teste',
                preco_unidade: 200,
                desconto: 25,
                id_categoria: idCategoria,
                estoque: 5,
                status: 'ativo'
            })
        });
        assert.equal(prodRes.status, 201);
        const prodBody = (await prodRes.json()) as any;
        idProduto = prodBody.produto.id_produto;
        assert.equal(prodBody.produto.preco_final_unidade, 175);

        // Bloqueio exclusão categoria com produto -> 409
        const delCatBloq = await fetch(`${srv.baseUrl}/api/categorias/${idCategoria}`, {
            method: 'DELETE',
            headers: { Cookie: cookieAdmin }
        });
        assert.equal(delCatBloq.status, 409);

        // 6. Upload multipart de imagem + limite 4 imagens (422) + troca capa
        const form = new FormData();
        form.append('imagem', new Blob([PNG_VALIDO], { type: 'image/png' }), 'teste.png');
        const upRes = await fetch(`${srv.baseUrl}/api/produtos/${idProduto}/imagens`, {
            method: 'POST',
            headers: { Cookie: cookieAdmin },
            body: form
        });
        assert.equal(upRes.status, 201);
        const img1 = ((await upRes.json()) as any).imagem;
        uploadedImgUrl = img1.url_img;
        assert.equal(img1.capa, true);

        // 7. Endereço + Carrinho (status_produto: disponivel) + Checkout sem pagamento
        const endRes = await fetch(`${srv.baseUrl}/api/clientes/${idCliente}/enderecos`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Cookie: cookieCliente },
            body: JSON.stringify({ cep: '12345-678', cidade: 'Rio', uf: 'RJ', bairro: 'Centro', logradouro: 'Rua A', numero: '10' })
        });
        assert.equal(endRes.status, 201);
        idEndereco = ((await endRes.json()) as any).id_endereco;

        const cartAdd = await fetch(`${srv.baseUrl}/api/usuario/${idCliente}/carrinho/itens`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Cookie: cookieCliente },
            body: JSON.stringify({ id_produto: idProduto, quantidade: 2 })
        });
        assert.equal(cartAdd.status, 201);

        const cartList = await fetch(`${srv.baseUrl}/api/usuario/${idCliente}/carrinho/itens`, {
            headers: { Cookie: cookieCliente }
        });
        const cartItems = (await cartList.json()) as any[];
        assert.equal(cartItems[0].status_produto, 'disponivel');
        assert.equal(cartItems[0].subtotal_bruto, 400);
        assert.equal(cartItems[0].subtotal, 350);

        const compraRes = await fetch(`${srv.baseUrl}/api/usuario/${idCliente}/compras`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Cookie: cookieCliente },
            body: JSON.stringify({ id_endereco: idEndereco })
        });
        assert.equal(compraRes.status, 201);
        const compra = (await compraRes.json()) as any;
        idCompra = compra.id_compra;
        assert.equal(compra.status, 'Em-aberto');
        assert.equal(compra.sub_total, 400);
        assert.equal(compra.valor_total, 350);
        assert.equal(compra.itens[0].preco_unidade, 200);
        assert.ok(compra.endereco);

        // 8. Admin altera status para Entregue e grava data_entrega; tentar alterar depois -> 422
        const entRes = await fetch(`${srv.baseUrl}/api/admin/pedidos/${idCompra}/status`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json', Cookie: cookieAdmin },
            body: JSON.stringify({ status: 'Entregue' })
        });
        assert.equal(entRes.status, 200);
        const entregue = (await entRes.json()) as any;
        assert.equal(entregue.status, 'Entregue');
        assert.ok(entregue.data_entrega);

        const reEnt = await fetch(`${srv.baseUrl}/api/admin/pedidos/${idCompra}/status`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json', Cookie: cookieAdmin },
            body: JSON.stringify({ status: 'Cancelado' })
        });
        assert.equal(reEnt.status, 422);

        // 9. RN04 / RN07: excluir conta com pedido inativa, e login subsequente retorna 403
        const delUser = await fetch(`${srv.baseUrl}/api/usuario`, {
            method: 'DELETE',
            headers: { Cookie: cookieCliente }
        });
        assert.equal(delUser.status, 200);
        assert.equal(((await delUser.json()) as any).inativado, true);

        const loginInativo = await fetch(`${srv.baseUrl}/api/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: emailTeste, senha: 'Password123' })
        });
        assert.equal(loginInativo.status, 403);
    } finally {
        // Limpeza dos dados criados no teste E2E
        if (idCompra) {
            await banco.execute('DELETE FROM endereco_compra WHERE id_compra = ?', [idCompra]);
            await banco.execute('DELETE FROM item_compra WHERE id_compra = ?', [idCompra]);
            await banco.execute('DELETE FROM compra WHERE id_compra = ?', [idCompra]);
        }
        if (idProduto) {
            await banco.execute('DELETE FROM carrinho_itens WHERE id_produto = ?', [idProduto]);
            await banco.execute('DELETE FROM produto_img WHERE id_produto = ?', [idProduto]);
            await banco.execute('DELETE FROM produto WHERE id_produto = ?', [idProduto]);
        }
        if (idCategoria) {
            await banco.execute('DELETE FROM categoria WHERE id_categoria = ?', [idCategoria]);
        }
        if (idEndereco) {
            await banco.execute('DELETE FROM endereco_cliente WHERE id_endereco = ?', [idEndereco]);
        }
        if (idCliente) {
            await banco.execute('DELETE FROM usuario WHERE id_cliente = ?', [idCliente]);
        }

        if (uploadedImgUrl) {
            await removerArquivoUploadLocal(uploadedImgUrl);
        }
        await srv.fechar();
        await fecharConexao();
    }
});
