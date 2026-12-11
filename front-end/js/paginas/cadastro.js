import '../componentes.js';
import { rota } from '../caminhos.js';

const form = document.querySelector('#form-cadastro');
const erro = document.querySelector('#erro');

form.addEventListener('submit', (evento) => {
    evento.preventDefault();
    const dados = Object.fromEntries(new FormData(form));
    const digitosTelefone = dados.telefone.replace(/\D/g, '');

    if (!dados.nome.trim() || !dados.email.trim() || !dados.senha || !dados.telefone.trim()) {
        erro.textContent = 'Preencha todos os campos.';
        return;
    }
    if (!form.email.checkValidity()) {
        erro.textContent = 'Email inválido.';
        return;
    }
    // RN03: telefone com 9 dígitos (aceita também com DDD na frente)
    if (digitosTelefone.length < 9 || digitosTelefone.length > 11) {
        erro.textContent = 'O telefone deve ter 9 dígitos.';
        return;
    }
    if (dados.senha.length < 6) {
        erro.textContent = 'A senha deve ter pelo menos 6 caracteres.';
        return;
    }

    // Quando a rota POST /api/usuario existir, enviar "dados" para a API aqui.
    window.location.href = rota('Pages/Cliente/login.html');
});
