// Monta caminhos a partir da raiz do projeto, para funcionar em qualquer profundidade de pasta
// (index.html na raiz ou Pages/Cliente/*.html).
const RAIZ = new URL('../', import.meta.url);

export function rota(caminho) {
    return new URL(caminho, RAIZ).href;
}

export function icone(nome) {
    return rota(`assets/icons/${nome}`);
}

export function imagem(nome) {
    return rota(`assets/img/${nome}`);
}

// Lê um parâmetro da URL. Ex: produto.html?id=3 -> parametro('id') = '3'
export function parametro(nome) {
    return new URLSearchParams(window.location.search).get(nome);
}
