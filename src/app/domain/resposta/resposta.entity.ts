import { BlocoDetalhamentoSnapshot } from '../documentacao/bloco-detalhamento';

export interface RespondenteSnapshot {
  nome: string;
  /** CPF apenas com dígitos (11). */
  cpf: string;
}

export interface RespostaSnapshot {
  id: string;
  documentacaoId: number;
  documentacaoTitulo: string;
  respondente: RespondenteSnapshot;
  preenchidoEm: string; // ISO
  detalhamento: BlocoDetalhamentoSnapshot[];
}

export class Resposta {
  private constructor(
    public readonly id: string,
    public readonly documentacaoId: number,
    public readonly documentacaoTitulo: string,
    private _respondente: RespondenteSnapshot,
    public readonly preenchidoEm: Date,
    private _detalhamento: BlocoDetalhamentoSnapshot[],
  ) {}

  static fromSnapshot(s: RespostaSnapshot): Resposta {
    return new Resposta(
      s.id,
      s.documentacaoId,
      s.documentacaoTitulo,
      { nome: s.respondente.nome, cpf: s.respondente.cpf },
      new Date(s.preenchidoEm),
      s.detalhamento ?? [],
    );
  }

  static criar(input: Omit<RespostaSnapshot, 'id' | 'preenchidoEm'> & {
    id?: string;
    preenchidoEm?: Date;
  }): Resposta {
    const id =
      input.id ||
      'r_' +
        Date.now().toString(36) +
        '_' +
        Math.random().toString(36).slice(2, 8);
    return new Resposta(
      id,
      input.documentacaoId,
      input.documentacaoTitulo,
      input.respondente,
      input.preenchidoEm ?? new Date(),
      input.detalhamento ?? [],
    );
  }

  get respondente(): RespondenteSnapshot {
    return { ...this._respondente };
  }
  get detalhamento(): BlocoDetalhamentoSnapshot[] {
    return this._detalhamento;
  }

  toSnapshot(): RespostaSnapshot {
    return {
      id: this.id,
      documentacaoId: this.documentacaoId,
      documentacaoTitulo: this.documentacaoTitulo,
      respondente: this._respondente,
      preenchidoEm: this.preenchidoEm.toISOString(),
      detalhamento: this._detalhamento,
    };
  }
}

/* ---------- Helpers de CPF ---------- */

export function somenteDigitosCpf(v: string): string {
  return (v ?? '').replace(/\D/g, '').slice(0, 11);
}

export function formatarCpf(v: string): string {
  const d = somenteDigitosCpf(v);
  return d
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
}

/** Valida CPF com dígitos verificadores. */
export function cpfValido(v: string): boolean {
  const cpf = somenteDigitosCpf(v);
  if (cpf.length !== 11) return false;
  if (/^(\d)\1+$/.test(cpf)) return false;
  let sum = 0;
  for (let i = 0; i < 9; i++) sum += parseInt(cpf[i], 10) * (10 - i);
  let d = 11 - (sum % 11);
  if (d >= 10) d = 0;
  if (d !== parseInt(cpf[9], 10)) return false;
  sum = 0;
  for (let i = 0; i < 10; i++) sum += parseInt(cpf[i], 10) * (11 - i);
  d = 11 - (sum % 11);
  if (d >= 10) d = 0;
  return d === parseInt(cpf[10], 10);
}

