export class Usuario {
    constructor(
        public id_cliente: number,
        public email: string,
        public senha: string,
        public token: string | null,
        public nome: string,
        public telefone: string,
        public adm: boolean,
        public link_imagem: string | null,
        public ativo: boolean = true
    ) {}
}
