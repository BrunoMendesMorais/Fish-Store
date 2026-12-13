import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { UsuarioRepository } from '../repositories/UsuarioRepository';
import { Usuario } from '../models/Usuario';
import { ErrorApp } from '../models/Error';
import { removerArquivoUploadLocal } from '../utils/uploadImagem';

export function validarTelefone12Digitos(telefone: unknown): string {
    if (typeof telefone !== 'string') {
        throw new ErrorApp(
            400,
            'Telefone é obrigatório e deve conter 12 dígitos numéricos.',
            'TELEFONE_INVALIDO',
            [{ campo: 'telefone', mensagem: 'Informe um telefone com exatamente 12 dígitos numéricos.' }]
        );
    }
    const texto = telefone.trim();
    const digitos = texto.replace(/\D/g, '');
    if (digitos.length !== 12 || texto.length > 20) {
        throw new ErrorApp(
            400,
            'Telefone deve conter exatamente 12 dígitos numéricos (ex.: 55 99 9999-9999).',
            'TELEFONE_INVALIDO',
            [{ campo: 'telefone', mensagem: 'O telefone deve ter exatamente 12 dígitos numéricos.' }]
        );
    }
    return texto;
}

export function obterExpiracaoJwtSegundos(): number {
    const raw = Number(process.env.JWT_EXPIRES);
    if (Number.isInteger(raw) && raw > 0) {
        return raw;
    }
    return 86400; // 24h padrão
}

class UsuarioService {
    private usuarioRepository = UsuarioRepository.getInstance();

    private obterJwtSecret(): string {
        const secret = process.env.JWT_SECRET;
        if (!secret) throw new ErrorApp(500, 'A variável JWT_SECRET não foi configurada.', 'ERRO_CONFIGURACAO');
        return secret;
    }

    private dadosPublicos(usuario: Usuario) {
        return {
            id_cliente: usuario.id_cliente,
            nome: usuario.nome,
            email: usuario.email,
            telefone: usuario.telefone,
            adm: usuario.adm,
            ativo: usuario.ativo,
            link_imagem: usuario.link_imagem
        };
    }

    private gerarTokenSessao(idCliente: number, tokenBanco: string) {
        const expiracaoSegundos = obterExpiracaoJwtSegundos();
        const tokenSessao = jwt.sign(
            { id: idCliente, token: tokenBanco },
            this.obterJwtSecret(),
            { expiresIn: expiracaoSegundos }
        );
        return { tokenSessao, expiracaoSegundos };
    }

    async cadastrar(nome: string, email: string, senha: string, telefone: unknown) {
        const telefoneValidado = validarTelefone12Digitos(telefone);
        const emailNormalizado = email.trim().toLowerCase();
        if (await this.usuarioRepository.existeUsuarioPorEmail(emailNormalizado)) {
            throw new ErrorApp(
                409,
                'E-mail já cadastrado.',
                'EMAIL_DUPLICADO',
                [{ campo: 'email', mensagem: 'Este e-mail já está em uso.' }]
            );
        }

        const senhaHash = await bcrypt.hash(senha, 12);
        const novoUsuario = new Usuario(
            0,
            emailNormalizado,
            senhaHash,
            null,
            nome.trim(),
            telefoneValidado,
            false,
            null,
            true
        );
        const cadastrado = await this.usuarioRepository.cadastraUsuario(novoUsuario);
        if (!cadastrado) throw new ErrorApp(500, 'Não foi possível cadastrar o usuário.');

        const tokenSalvo = await this.usuarioRepository.atualizarToken(cadastrado.id_cliente);
        if (!tokenSalvo) throw new ErrorApp(500, 'Não foi possível iniciar a sessão após o cadastro.');

        const { tokenSessao, expiracaoSegundos } = this.gerarTokenSessao(cadastrado.id_cliente, tokenSalvo);
        return { tokenSessao, expiracaoSegundos, usuario: this.dadosPublicos(cadastrado) };
    }

    async login(email: string, senha: string) {
        const usuario = await this.usuarioRepository.listaUsuarioPorEmail(email.trim().toLowerCase());
        if (!usuario?.senha || !(await bcrypt.compare(senha, usuario.senha))) {
            throw new ErrorApp(401, 'Credenciais inválidas.', 'CREDENCIAIS_INVALIDAS');
        }
        if (!usuario.ativo) {
            throw new ErrorApp(403, 'Conta inativa. Não é possível autenticar.', 'CONTA_INATIVA');
        }

        const tokenSalvo = await this.usuarioRepository.atualizarToken(usuario.id_cliente);
        if (!tokenSalvo) throw new ErrorApp(500, 'Não foi possível iniciar a sessão.');

        const { tokenSessao, expiracaoSegundos } = this.gerarTokenSessao(usuario.id_cliente, tokenSalvo);
        return { tokenSessao, expiracaoSegundos, usuario: this.dadosPublicos(usuario) };
    }

    async logout(idCliente: number): Promise<void> {
        const usuario = await this.usuarioRepository.listaUsuarioPorId(idCliente);
        if (!usuario) throw new ErrorApp(404, 'Usuário não encontrado.', 'USUARIO_NAO_ENCONTRADO');
        await this.usuarioRepository.encerrarSessao(idCliente);
    }

    async listar(): Promise<unknown[]> {
        const usuarios = await this.usuarioRepository.listaUsuarios();
        return usuarios.map((usuario) => this.dadosPublicos(usuario));
    }

    async perfil(idCliente: number) {
        const usuario = await this.usuarioRepository.listaUsuarioPorId(idCliente);
        if (!usuario) throw new ErrorApp(404, 'Usuário não encontrado.', 'USUARIO_NAO_ENCONTRADO');
        return this.dadosPublicos(usuario);
    }

    async atualizar(idCliente: number, dados: { nome?: unknown; email?: unknown; telefone?: unknown }) {
        const existente = await this.usuarioRepository.listaUsuarioPorId(idCliente);
        if (!existente) throw new ErrorApp(404, 'Usuário não encontrado.', 'USUARIO_NAO_ENCONTRADO');

        const nome = dados.nome === undefined ? existente.nome : dados.nome;
        const email = dados.email === undefined ? existente.email : dados.email;
        const telefoneValidado = dados.telefone === undefined
            ? existente.telefone
            : validarTelefone12Digitos(dados.telefone);

        if (typeof nome !== 'string' || !nome.trim() || nome.trim().length > 100) {
            throw new ErrorApp(
                400,
                'Nome inválido.',
                'NOME_INVALIDO',
                [{ campo: 'nome', mensagem: 'Informe um nome válido com até 100 caracteres.' }]
            );
        }
        if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || email.trim().length > 150) {
            throw new ErrorApp(
                400,
                'E-mail inválido.',
                'EMAIL_INVALIDO',
                [{ campo: 'email', mensagem: 'Informe um endereço de e-mail válido.' }]
            );
        }

        const emailNormalizado = email.trim().toLowerCase();
        const outroUsuario = await this.usuarioRepository.listaUsuarioPorEmail(emailNormalizado);
        if (outroUsuario && outroUsuario.id_cliente !== idCliente) {
            throw new ErrorApp(
                409,
                'E-mail já cadastrado.',
                'EMAIL_DUPLICADO',
                [{ campo: 'email', mensagem: 'Este e-mail já está em uso.' }]
            );
        }

        const atualizado = await this.usuarioRepository.atualizarUsuario(
            new Usuario(
                idCliente,
                emailNormalizado,
                '',
                null,
                nome.trim(),
                telefoneValidado,
                existente.adm,
                existente.link_imagem,
                existente.ativo
            )
        );
        if (!atualizado) throw new ErrorApp(404, 'Usuário não encontrado.', 'USUARIO_NAO_ENCONTRADO');
        return this.dadosPublicos((await this.usuarioRepository.listaUsuarioPorId(idCliente))!);
    }

    async atualizarImagemUpload(idCliente: number, urlNova: string) {
        const existente = await this.usuarioRepository.listaUsuarioPorId(idCliente);
        if (!existente) throw new ErrorApp(404, 'Usuário não encontrado.', 'USUARIO_NAO_ENCONTRADO');

        const atualizado = await this.usuarioRepository.atualizarImagemPerfil(idCliente, urlNova);
        if (!atualizado) throw new ErrorApp(404, 'Usuário não encontrado.', 'USUARIO_NAO_ENCONTRADO');

        if (existente.link_imagem && existente.link_imagem !== urlNova) {
            await removerArquivoUploadLocal(existente.link_imagem);
        }
        return { link_imagem: urlNova };
    }

    async removerImagem(idCliente: number) {
        const existente = await this.usuarioRepository.listaUsuarioPorId(idCliente);
        if (!existente) throw new ErrorApp(404, 'Usuário não encontrado.', 'USUARIO_NAO_ENCONTRADO');

        await this.usuarioRepository.atualizarImagemPerfil(idCliente, null);
        if (existente.link_imagem) {
            await removerArquivoUploadLocal(existente.link_imagem);
        }
        return { link_imagem: null };
    }

    async atualizarImagem(idCliente: number, linkImagem: unknown) {
        if (linkImagem === null) {
            return this.removerImagem(idCliente);
        }
        if (typeof linkImagem !== 'string' || !/^https?:\/\//i.test(linkImagem.trim()) || linkImagem.trim().length > 500) {
            throw new ErrorApp(
                400,
                'link_imagem deve ser uma URL HTTP/HTTPS válida ou null.',
                'IMAGEM_INVALIDA',
                [{ campo: 'link_imagem', mensagem: 'Informe uma URL HTTP/HTTPS válida ou null.' }]
            );
        }
        return this.atualizarImagemUpload(idCliente, linkImagem.trim());
    }

    async atualizarStatusAtivo(idCliente: number, ativo: unknown) {
        if (typeof ativo !== 'boolean') {
            throw new ErrorApp(
                400,
                'O campo ativo deve ser booleano.',
                'VALIDACAO_INVALIDA',
                [{ campo: 'ativo', mensagem: 'Informe true ou false.' }]
            );
        }
        const existente = await this.usuarioRepository.listaUsuarioPorId(idCliente);
        if (!existente) {
            throw new ErrorApp(404, 'Usuário não encontrado.', 'USUARIO_NAO_ENCONTRADO');
        }
        const atualizado = await this.usuarioRepository.atualizarStatusAtivo(idCliente, ativo);
        if (!atualizado) {
            throw new ErrorApp(404, 'Usuário não encontrado.', 'USUARIO_NAO_ENCONTRADO');
        }
        return this.dadosPublicos(atualizado);
    }

    async excluirOuInativarUsuario(idCliente: number) {
        const resultado = await this.usuarioRepository.excluirOuInativarUsuario(idCliente);
        if (!resultado) {
            throw new ErrorApp(404, 'Usuário não encontrado.', 'USUARIO_NAO_ENCONTRADO');
        }
        if (resultado.linkImagemRemovida) {
            await removerArquivoUploadLocal(resultado.linkImagemRemovida);
        }
        return {
            inativado: resultado.inativado,
            mensagem: resultado.inativado
                ? 'Usuário inativado com sucesso pois possui pedidos vinculados.'
                : 'Usuário excluído com sucesso.'
        };
    }
}

export default new UsuarioService();
