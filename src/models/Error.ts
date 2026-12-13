export interface ErroCampo {
    campo: string;
    mensagem: string;
}

export class ErrorApp extends Error {
    constructor(
        public status: number,
        message: string,
        public codigo?: string,
        public erros: ErroCampo[] = []
    ) {
        super(message);
        this.name = 'ErrorApp';
    }
}
