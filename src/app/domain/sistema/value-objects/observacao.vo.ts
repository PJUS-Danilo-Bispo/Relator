export class Observacao {
  private constructor(public readonly value: string) {}

  static of(input: string): Observacao {
    const v = (input ?? '').trim();
    if (v.length > 1000) {
      throw new Error('Observação não pode exceder 1000 caracteres.');
    }
    return new Observacao(v);
  }
}

