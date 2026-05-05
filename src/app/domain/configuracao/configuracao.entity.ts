export interface ConfiguracaoSnapshot {
  nome: string;
  /** Imagem em data URL (base64) — pronta para usar em <img src=""> e jsPDF. */
  logoDataUrl: string | null;
  atualizadoEm: string; // ISO
}

export class Configuracao {
  private constructor(
    private _nome: string,
    private _logoDataUrl: string | null,
    private _atualizadoEm: Date,
  ) {}

  static vazia(): Configuracao {
    return new Configuracao('', null, new Date());
  }

  static fromSnapshot(s: ConfiguracaoSnapshot): Configuracao {
    return new Configuracao(
      s.nome ?? '',
      s.logoDataUrl ?? null,
      s.atualizadoEm ? new Date(s.atualizadoEm) : new Date(),
    );
  }

  static criar(nome: string, logoDataUrl: string | null): Configuracao {
    if (nome && nome.length > 200) {
      throw new Error('Nome excede 200 caracteres.');
    }
    return new Configuracao(nome ?? '', logoDataUrl ?? null, new Date());
  }

  get nome(): string {
    return this._nome;
  }
  get logoDataUrl(): string | null {
    return this._logoDataUrl;
  }
  get atualizadoEm(): Date {
    return this._atualizadoEm;
  }

  toSnapshot(): ConfiguracaoSnapshot {
    return {
      nome: this._nome,
      logoDataUrl: this._logoDataUrl,
      atualizadoEm: this._atualizadoEm.toISOString(),
    };
  }
}

