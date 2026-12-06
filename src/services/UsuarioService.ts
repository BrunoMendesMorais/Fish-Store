import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { UsuarioRepository } from '../repositories/UsuarioRepository';
import { Usuario } from '../models/Usuario';
import { ErrorApp } from '../models/Error';

class UsuarioService {
    private usuarioRepository = UsuarioRepository.getInstance();

    private obterJwtSecret(): string {
        const secret = process.env.JWT_SECRET;
        if (!secret) throw new ErrorApp(500, 'A variável JWT_SECRET não foi configurada.');
        return secret;
    }

    private dadosPublicos(usuario: Usuario) {
        return {
            id_cliente: usuario.id_cliente,
            nome: usuario.nome,
            email: usuario.email,
            telefone: usuario.telefone,
            adm: usuario.adm,
            link_imagem: usuario.link_imagem
        };
    }

    async cadastrar(nome: string, email: string, senha: string, telefone?: string) {
        const emailNormalizado = email.trim().toLowerCase();
        if (await this.usuarioRepository.existeUsuarioPorEmail(emailNormalizado)) {
            throw new ErrorApp(409, 'E-mail já cadastrado.');
        }

        const senhaHash = await bcrypt.hash(senha, 12);
        const novoUsuario = new Usuario(0, emailNormalizado, senhaHash, '', nome.trim(), telefone?.trim() || null, false, null);
        const cadastrado = await this.usuarioRepository.cadastraUsuario(novoUsuario);
        if (!cadastrado) throw new ErrorApp(500, 'Não foi possível cadastrar o usuário.');
        return this.dadosPublicos(cadastrado);
    }

    async login(email: string, senha: string) {
        const usuario = await this.usuarioRepository.listaUsuarioPorEmail(email.trim().toLowerCase());
        if (!usuario?.senha || !(await bcrypt.compare(senha, usuario.senha))) {
            throw new ErrorApp(401, 'Credenciais inválidas.');
        }

        const tokenSalvo = await this.usuarioRepository.atualizarToken(usuario.id_cliente);
        if (!tokenSalvo) throw new ErrorApp(500, 'Não foi possível iniciar a sessão.');

        const tokenSessao = jwt.sign(
            { id: usuario.id_cliente, token: tokenSalvo },
            this.obterJwtSecret(),
            { expiresIn: '15m' }
        );

        return { tokenSessao, usuario: this.dadosPublicos(usuario) };
    }

    async logout(idCliente: number): Promise<void> {
        const usuario = await this.usuarioRepository.listaUsuarioPorId(idCliente);
        if (!usuario) throw new ErrorApp(404, 'Usuário não encontrado.');
        await this.usuarioRepository.encerrarSessao(idCliente);
    }

    async listar(): Promise<unknown[]> {
        const usuarios = await this.usuarioRepository.listaUsuarios();
        return usuarios.map((usuario) => this.dadosPublicos(usuario));
    }

    async perfil(idCliente: number) {
        const usuario = await this.usuarioRepository.listaUsuarioPorId(idCliente);
        if (!usuario) throw new ErrorApp(404, 'Usuário não encontrado.');
        return this.dadosPublicos(usuario);
    }

    async atualizar(idCliente: number, dados: { nome?: unknown; email?: unknown; telefone?: unknown }) {
        const existente = await this.usuarioRepository.listaUsuarioPorId(idCliente);
        if (!existente) throw new ErrorApp(404, 'Usuário não encontrado.');

        const nome = dados.nome === undefined ? existente.nome : dados.nome;
        const email = dados.email === undefined ? existente.email : dados.email;
        const telefone = dados.telefone === undefined ? existente.telefone : dados.telefone;
        if (typeof nome !== 'string' || !nome.trim() || nome.trim().length > 100) {
            throw new ErrorApp(400, 'Nome inválido.');
        }
        if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || email.trim().length > 150) {
            throw new ErrorApp(400, 'E-mail inválido.');
        }
        if (telefone !== null && telefone !== undefined && (typeof telefone !== 'string' || telefone.trim().length > 20)) {
            throw new ErrorApp(400, 'Telefone inválido.');
        }

        const emailNormalizado = email.trim().toLowerCase();
        const outroUsuario = await this.usuarioRepository.listaUsuarioPorEmail(emailNormalizado);
        if (outroUsuario && outroUsuario.id_cliente !== idCliente) throw new ErrorApp(409, 'E-mail já cadastrado.');

        const atualizado = await this.usuarioRepository.atualizarUsuario(new Usuario(
            idCliente, emailNormalizado, '', '', nome.trim(), typeof telefone === 'string' ? telefone.trim() || null : null,
            existente.adm, existente.link_imagem
        ));
        if (!atualizado) throw new ErrorApp(404, 'Usuário não encontrado.');
        return this.dadosPublicos((await this.usuarioRepository.listaUsuarioPorId(idCliente))!);
    }

    async atualizarImagem(idCliente: number, linkImagem: unknown) {
        if (linkImagem !== null && (typeof linkImagem !== 'string' || !/^https?:\/\//i.test(linkImagem.trim()) || linkImagem.trim().length > 500)) {
            throw new ErrorApp(400, 'link_imagem deve ser uma URL HTTP/HTTPS ou null.');
        }
        const atualizado = await this.usuarioRepository.atualizarImagemPerfil(idCliente, typeof linkImagem === 'string' ? linkImagem.trim() : null);
        if (!atualizado) throw new ErrorApp(404, 'Usuário não encontrado.');
        return { link_imagem: typeof linkImagem === 'string' ? linkImagem.trim() : null };
    }
}

export default new UsuarioService();
