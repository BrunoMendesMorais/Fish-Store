export function paraIso8601(valor: Date | string | null | undefined): string | null {
    if (valor === null || valor === undefined || valor === '') {
        return null;
    }

    if (valor instanceof Date) {
        return Number.isNaN(valor.getTime()) ? null : valor.toISOString();
    }

    const texto = String(valor).trim();
    if (!texto) {
        return null;
    }

    // Strings retornadas pelo mysql2 com dateStrings: true ('YYYY-MM-DD HH:mm:ss')
    if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}(\.\d+)?$/.test(texto)) {
        const dt = new Date(texto.replace(' ', 'T') + 'Z');
        return Number.isNaN(dt.getTime()) ? null : dt.toISOString();
    }

    // Se já tem T mas não tem fuso, assume UTC
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?$/.test(texto)) {
        const dt = new Date(texto + 'Z');
        return Number.isNaN(dt.getTime()) ? null : dt.toISOString();
    }

    const dt = new Date(texto);
    return Number.isNaN(dt.getTime()) ? null : dt.toISOString();
}
