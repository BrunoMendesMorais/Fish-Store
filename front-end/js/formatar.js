// Formata número no padrão das telas: 1999.99 -> "1.999,99"
export function formatarPreco(valor) {
    return Number(valor).toLocaleString('pt-BR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

// "2026-09-10" -> "10-09-2026"
export function formatarData(dataIso) {
    const [ano, mes, dia] = dataIso.split('-');
    return `${dia}-${mes}-${ano}`;
}

// "2026-09-12" -> "12/09/2026"
export function formatarDataBarra(dataIso) {
    const [ano, mes, dia] = dataIso.split('-');
    return `${dia}/${mes}/${ano}`;
}

// Evita que textos vindos de dados virem HTML (segurança contra XSS)
export function escaparHtml(texto) {
    return String(texto ?? '')
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#39;');
}
