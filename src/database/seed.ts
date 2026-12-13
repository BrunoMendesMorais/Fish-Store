import bcrypt from 'bcrypt';
import { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import banco from './mysql';

async function garantirUsuarioSeed(
    email: string,
    senhaPlana: string,
    nome: string,
    telefone: string,
    adm: boolean
): Promise<void> {
    const [existentes] = await banco.execute<RowDataPacket[]>(
        'SELECT id_cliente FROM usuario WHERE LOWER(email) = LOWER(?) LIMIT 1',
        [email]
    );
    if (existentes.length > 0) {
        return;
    }

    const senhaHash = await bcrypt.hash(senhaPlana, 12);
    await banco.execute(
        `INSERT INTO usuario (email, senha, token, nome, telefone, adm, link_imagem, ativo)
         VALUES (?, ?, NULL, ?, ?, ?, NULL, TRUE)`,
        [email.toLowerCase(), senhaHash, nome, telefone, adm]
    );
}

async function garantirCategoriasSeed(): Promise<Map<string, number>> {
    const nomes = ['vara de pesca', 'linha de pesca', 'peixe', 'Carretel'];
    const mapa = new Map<string, number>();

    for (const nome of nomes) {
        const [existentes] = await banco.execute<RowDataPacket[]>(
            'SELECT id_categoria, nome FROM categoria WHERE LOWER(nome) = LOWER(?) LIMIT 1',
            [nome]
        );
        if (existentes.length > 0) {
            mapa.set(nome.toLowerCase(), Number(existentes[0].id_categoria));
        } else {
            const [insercao] = await banco.execute<ResultSetHeader>(
                'INSERT INTO categoria (nome) VALUES (?)',
                [nome]
            );
            mapa.set(nome.toLowerCase(), insercao.insertId);
        }
    }

    return mapa;
}

async function garantirProdutosSeed(categorias: Map<string, number>): Promise<void> {
    const [contagem] = await banco.execute<RowDataPacket[]>(
        'SELECT COUNT(*) AS total FROM produto'
    );
    if (Number(contagem[0]?.total ?? 0) > 0) {
        return;
    }

    const catVara = categorias.get('vara de pesca') ?? 1;
    const catLinha = categorias.get('linha de pesca') ?? 1;
    const catPeixe = categorias.get('peixe') ?? 1;
    const catCarretel = categorias.get('carretel') ?? 1;

    const produtos = [
        {
            nome: 'Vara de pesca topzera',
            descricao: 'Vara de pesca leve e resistente para grandes capturas.',
            preco_unidade: 2199.99,
            desconto: 200.0,
            id_categoria: catVara,
            estoque: 20,
            status: 'ativo'
        },
        {
            nome: 'Vara de madeira topzera',
            descricao: 'Vara de madeira com carretilha para pesca em rios e lagos.',
            preco_unidade: 1099.99,
            desconto: 100.0,
            id_categoria: catVara,
            estoque: 8,
            status: 'ativo'
        },
        {
            nome: 'Isca maximized verde',
            descricao: 'Isca artificial de superfície na cor verde.',
            preco_unidade: 59.99,
            desconto: 10.0,
            id_categoria: catLinha,
            estoque: 35,
            status: 'ativo'
        },
        {
            nome: 'Isca maximized amarela',
            descricao: 'Isca artificial de superfície na cor amarela ideal para predadores.',
            preco_unidade: 59.99,
            desconto: 10.0,
            id_categoria: catLinha,
            estoque: 0,
            status: 'ativo'
        },
        {
            nome: 'Caranguejo aranha',
            descricao: 'Isca modelo caranguejo aranha de alta durabilidade para pesca costeira.',
            preco_unidade: 89.99,
            desconto: 0.0,
            id_categoria: catPeixe,
            estoque: 12,
            status: 'ativo'
        },
        {
            nome: 'Carretilha profissional',
            descricao: 'Carretilha com 6 rolamentos de aço inox e freio magnético preciso.',
            preco_unidade: 499.99,
            desconto: 50.0,
            id_categoria: catCarretel,
            estoque: 5,
            status: 'inativo'
        }
    ];

    for (const p of produtos) {
        const precoFinal = Number((p.preco_unidade - p.desconto).toFixed(2));
        await banco.execute(
            `INSERT INTO produto (nome, descricao, preco_unidade, preco_final_unidade, desconto, id_categoria, estoque, status)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [p.nome, p.descricao, p.preco_unidade, precoFinal, p.desconto, p.id_categoria, p.estoque, p.status]
        );
    }
}

export async function executarSeedInicial(): Promise<void> {
    await garantirUsuarioSeed('admin@fishstore.com', 'Admin@123', 'Administrador Fish Store', '551199999999', true);
    await garantirUsuarioSeed('cliente@fishstore.com', 'Cliente@123', 'Cliente Fish Store', '551188888888', false);
    const categorias = await garantirCategoriasSeed();
    await garantirProdutosSeed(categorias);
}
