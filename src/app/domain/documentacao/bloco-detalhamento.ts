export type TipoAnexoChecklist = 'observacao' | 'editor';
export type TipoItemChecklist = 'checkbox' | 'radio' | 'texto' | 'editor';
export type LayoutBloco = 'lista' | 'grade';
/** Tipo da resposta condicional disparada ao marcar o item. */
export type TipoRespostaCondicional = 'texto' | 'editor';

export interface AnexoChecklistSnapshot {
  id: string;
  tipo: TipoAnexoChecklist;
  conteudo: string;
}

export interface ItemChecklistSnapshot {
  id: string;
  texto: string;
  feito: boolean;
  /** 'checkbox' (padrão) ou 'radio'. Radios do mesmo bloco são single-choice. */
  tipo?: TipoItemChecklist;
  anexos?: AnexoChecklistSnapshot[];
  /** @deprecated mantido para migrar dados antigos. */
  anexo?: { tipo: TipoAnexoChecklist; conteudo: string } | null;

  /**
   * Resposta condicional: quando o item (checkbox/radio) for marcado pelo
   * respondente, é exibido um campo adicional para resposta.
   */
  respostaHabilitada?: boolean;
  /** Tipo do campo exibido (texto curto ou editor rico). Padrão: 'texto'. */
  respostaTipo?: TipoRespostaCondicional;
  /** Label opcional do campo de resposta. */
  respostaLabel?: string;
  /** Texto sugerido / pré-preenchido para o respondente (definido no builder). */
  respostaPredefinida?: string;
  /** Conteúdo informado pelo respondente (preenchido em runtime). */
  resposta?: string;
}

export interface BlocoDetalhamentoSnapshot {
  id: string;
  conteudo: string; // HTML do CKEditor
  checklist: ItemChecklistSnapshot[];
  /** Layout dos itens internos: 'lista' (padrão) ou 'grade'. */
  layout?: LayoutBloco;
  /** Número de colunas quando layout = 'grade' (padrão 2). */
  colunas?: number;
}

export function novoIdBloco(): string {
  const c = (globalThis as any).crypto;
  if (c?.randomUUID) return c.randomUUID();
  return 'b_' + Math.random().toString(36).slice(2, 11);
}

