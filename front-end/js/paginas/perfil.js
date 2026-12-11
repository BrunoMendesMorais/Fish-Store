import '../componentes.js';
import { usuario, enderecos } from '../dados-mock.js';
import { icone } from '../caminhos.js';
import { escaparHtml } from '../formatar.js';

const dados = document.querySelector('#dados');
const lista = document.querySelector('#lista-enderecos');
let proximoId = Math.max(0, ...enderecos.map((end) => end.id_endereco)) + 1;

// ---------- Dados do usuário (nome, email, telefone) ----------
function mostrarDados(editando = false) {
    if (editando) {
        dados.innerHTML = `
            <form id="form-dados">
                <label class="somente-leitor" for="nome">Nome</label>
                <input id="nome" name="nome" value="${escaparHtml(usuario.nome)}" maxlength="100" required>
                <label class="somente-leitor" for="email">Email</label>
                <input id="email" name="email" type="email" value="${escaparHtml(usuario.email)}" maxlength="150" required>
                <label class="somente-leitor" for="telefone">Telefone</label>
                <input id="telefone" name="telefone" type="tel" value="${escaparHtml(usuario.telefone)}" required>
                <button class="botao-icone" type="submit" aria-label="Salvar dados">✔</button>
            </form>`;
        dados.querySelector('form').addEventListener('submit', (evento) => {
            evento.preventDefault();
            const form = evento.target;
            if (!form.checkValidity()) {
                form.reportValidity();
                return;
            }
            // Quando a API estiver pronta: PUT /api/usuario
            Object.assign(usuario, Object.fromEntries(new FormData(form)));
            mostrarDados();
        });
        dados.querySelector('input').focus();
        return;
    }

    dados.innerHTML = `
        <h2 class="perfil__nome">${escaparHtml(usuario.nome)}</h2>
        <p class="perfil__email">${escaparHtml(usuario.email)}</p>
        <p class="texto-suave">${escaparHtml(usuario.telefone)}</p>
        <button class="botao-icone" id="editar-dados" type="button" aria-label="Editar dados">
            <img src="${icone('editar.png')}" alt="">
        </button>`;
    dados.querySelector('#editar-dados').addEventListener('click', () => mostrarDados(true));
}

// ---------- Endereços (RN06: só os do usuário logado) ----------
function desenharEnderecos() {
    lista.innerHTML = enderecos.map((end) => `
        <fs-endereco-form acoes data-id="${end.id_endereco}"
            cep="${escaparHtml(end.cep)}" cidade="${escaparHtml(end.cidade)}" uf="${escaparHtml(end.uf)}"
            bairro="${escaparHtml(end.bairro)}" logradouro="${escaparHtml(end.logradouro)}" numero="${escaparHtml(end.numero)}">
        </fs-endereco-form>`).join('') || '<p class="lista-vazia">Nenhum endereço cadastrado.</p>';
}

lista.addEventListener('fs-salvar', (evento) => {
    const novosDados = evento.detail.endereco;
    if (Object.values(novosDados).some((valor) => !valor)) {
        alert('Preencha todos os campos do endereço.');
        return;
    }
    novosDados.uf = novosDados.uf.toUpperCase();
    const id = Number(evento.target.dataset.id);
    const existente = enderecos.find((end) => end.id_endereco === id);

    if (existente) {
        Object.assign(existente, novosDados);          // PUT /api/clientes/:id/enderecos/:id_endereco
    } else {
        enderecos.push({ id_endereco: proximoId++, id_cliente: usuario.id_cliente, ...novosDados }); // POST
    }
    desenharEnderecos();
});

lista.addEventListener('fs-excluir', (evento) => {
    const id = Number(evento.target.dataset.id);
    const indice = enderecos.findIndex((end) => end.id_endereco === id);
    if (indice >= 0) {
        if (!confirm('Excluir este endereço?')) return;
        enderecos.splice(indice, 1);                   // DELETE /api/clientes/:id/enderecos/:id_endereco
    }
    desenharEnderecos();
});

document.querySelector('#adicionar').addEventListener('click', () => {
    if (lista.querySelector('[data-novo]')) return;
    lista.querySelector('.lista-vazia')?.remove();
    const novo = document.createElement('fs-endereco-form');
    novo.setAttribute('data-novo', '');
    novo.setAttribute('acoes', '');
    novo.setAttribute('editando', '');
    lista.appendChild(novo);
    novo.querySelector('input')?.focus();
});

mostrarDados();
desenharEnderecos();
