export class ErrorApp extends Error {
    constructor(public status: number, message: string) {
        super(message);
        this.name = 'ErrorApp';
    }
}
