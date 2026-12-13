export class Carrinho {
    constructor(
        public id_item: number,
        public id_cliente: number,
        public id_produto: number,
        public quantidade: number,
        public nome?: string,
        public preco_unidade?: number,
        public preco_final_unidade?: number,
        public desconto?: number,
        public estoque?: number,
        public status_produto?: 'disponivel' | 'indisponivel',
        public subtotal?: number,
        public subtotal_bruto?: number,
        public desconto_total?: number,
        public url_img?: string | null
    ) {}
}
