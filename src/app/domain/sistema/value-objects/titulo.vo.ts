export class Titulo {
  private constructor(public readonly value: string) {}

  static of(input: string): Titulo {
    const v = (input ?? '').trim();
    if (!v) {
      throw new Error('Título é obrigatório.');
    }
    if (v.length > 200) {
      throw new Error('Título não pode exceder 200 caracteres.');
    }
    return new Titulo(v);
  }
}

