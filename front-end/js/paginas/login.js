import '../componentes.js';
import { rota } from '../caminhos.js';

const form = document.querySelector('#form-login');
const erro = document.querySelector('#erro');

form.addEventListener('submit', (evento) => {
    evento.preventDefault();
    const email = form.email.value.trim();
    const senha = form.senha.value;

    if (!email || !senha) {
        erro.textContent = 'Preencha email e senha.';
        return;
    }
    if (!form.email.checkValidity()) {
        erro.textContent = 'Email inválido.';
        return;
    }

    // Enquanto não há rota de login na API (POST /api/auth/login), só segue para a home.
    // Dica para testar a área do adm: entre com um email que comece com "adm".
    const destino = email.startsWith('adm') ? 'Pages/adm/home.html' : 'index.html';
    window.location.href = rota(destino);
});
