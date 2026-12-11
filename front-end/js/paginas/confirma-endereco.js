import '../componentes.js';
import { enderecos } from '../dados-mock.js';
import { escaparHtml } from '../formatar.js';
import { rota } from '../caminhos.js';
import { estado } from '../estado.js';

const lista = document.querySelector('#lista-enderecos');
let selecionado = estado.lerEnderecoEntrega(enderecos[0]?.id_endereco);
let proximoId = Math.max(0, ...enderecos.map((end) => end.id_endereco)) + 1;

function desenhar() {
    lista.innerHTML = enderecos.map((end) => `
        <fs-endereco-form selecionavel data-id="${end.id_endereco}"
            cep="${escaparHtml(end.cep)}" cidade="${escaparHtml(end.cidade)}" uf="${escaparHtml(end.uf)}"
            bairro="${escaparHtml(end.bairro)}" logradouro="${escaparHtml(end.logradouro)}" numero="${escaparHtml(end.numero)}"
            ${end.id_endereco === selecionado ? 'selecionado' : ''}>
        </fs-endereco-form>`).join('');
}

lista.addEventListener('fs-selecionar', (evento) => {
    selecionado = Number(evento.target.dataset.id);
    lista.querySelectorAll('fs-endereco-form').forEach((form) => {
        form.toggleAttribute('selecionado', Number(form.dataset.id) === selecionado);
    });
});

// "Novo Endereço": abre um formulário vazio para digitar
document.querySelector('#novo').addEventListener('click', () => {
    if (lista.querySelector('[data-novo]')) return;
    const novo = document.createElement('fs-endereco-form');
    novo.setAttribute('data-novo', '');
    novo.setAttribute('acoes', '');
    novo.setAttribute('editando', '');
    lista.appendChild(novo);
    novo.querySelector('input')?.focus();
});

lista.addEventListener('fs-salvar', (evento) => {
    const dados = evento.detail.endereco;
    if (Object.values(dados).some((valor) => !valor)) {
        alert('Preencha todos os campos do endereço.');
        return;
    }
    // Quando a API estiver pronta: POST /api/clientes/:id/enderecos
    enderecos.push({ id_endereco: proximoId, id_cliente: 1, ...dados, uf: dados.uf.toUpperCase() });
    selecionado = proximoId++;
    desenhar();
});

lista.addEventListener('fs-excluir', (evento) => {
    evento.target.remove();
});

document.querySelector('#confirmar').addEventListener('click', () => {
    estado.salvarEnderecoEntrega(selecionado);
    window.location.href = rota('Pages/Cliente/pedido-compra.html');
});

desenhar();
