// Carrega o CSS de um componente uma única vez na página.
export function carregarEstilo(url) {
    const href = url.toString();
    if (document.querySelector(`link[href="${href}"]`)) {
        return;
    }
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    document.head.appendChild(link);
}
