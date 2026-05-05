import { Titulo } from '../sistema/value-objects/titulo.vo';
import { Observacao } from '../sistema/value-objects/observacao.vo';
import {
  BlocoDetalhamentoSnapshot,
  novoIdBloco,
} from './bloco-detalhamento';

export interface DocumentacaoSnapshot {
  id: number;
  titulo: string;
  observacao: string;
  /** Lista de blocos do detalhamento (cada um com CKEditor + checklist). */
  detalhamento: BlocoDetalhamentoSnapshot[] | string; // string = formato legado
  dataInicio: string | null;
  dataFim: string | null;
  previsaoHomologacao: string | null;
  previsaoProducao: string | null;
  criadoEm: string;
  atualizadoEm: string;
}

export interface CriarDocumentacaoInput {
  id: number;
  titulo: string;
  observacao: string;
  detalhamento: BlocoDetalhamentoSnapshot[];
  dataInicio?: Date | null;
  dataFim?: Date | null;
  previsaoHomologacao?: Date | null;
  previsaoProducao?: Date | null;
}

export interface AtualizarDocumentacaoInput {
  titulo?: string;
  observacao?: string;
  detalhamento?: BlocoDetalhamentoSnapshot[];
  dataInicio?: Date | null;
  dataFim?: Date | null;
  previsaoHomologacao?: Date | null;
  previsaoProducao?: Date | null;
}

export class Documentacao {
  private constructor(
    public readonly id: number,
    private _titulo: Titulo,
    private _observacao: Observacao,
    private _detalhamento: BlocoDetalhamentoSnapshot[],
    private _dataInicio: Date | null,
    private _dataFim: Date | null,
    private _previsaoHomologacao: Date | null,
    private _previsaoProducao: Date | null,
    public readonly criadoEm: Date,
    private _atualizadoEm: Date,
  ) {}

  static create(input: CriarDocumentacaoInput): Documentacao {
    const now = new Date();
    Documentacao.validarRegrasDeData(
      input.dataInicio ?? null,
      input.dataFim ?? null,
      input.previsaoHomologacao ?? null,
      input.previsaoProducao ?? null,
    );
    return new Documentacao(
      input.id,
      Titulo.of(input.titulo),
      Observacao.of(input.observacao),
      Documentacao.normalizarBlocos(input.detalhamento),
      input.dataInicio ?? null,
      input.dataFim ?? null,
      input.previsaoHomologacao ?? null,
      input.previsaoProducao ?? null,
      now,
      now,
    );
  }

  static fromSnapshot(s: DocumentacaoSnapshot): Documentacao {
    const parse = (v: string | null | undefined): Date | null =>
      v ? new Date(v) : null;
    return new Documentacao(
      s.id,
      Titulo.of(s.titulo),
      Observacao.of(s.observacao),
      Documentacao.migrarDetalhamento(s.detalhamento),
      parse(s.dataInicio),
      parse(s.dataFim),
      parse(s.previsaoHomologacao),
      parse(s.previsaoProducao),
      new Date(s.criadoEm),
      new Date(s.atualizadoEm),
    );
  }

  /** Migra detalhamento legado (string HTML) para o novo formato (lista de blocos). */
  private static migrarDetalhamento(
    valor: BlocoDetalhamentoSnapshot[] | string | null | undefined,
  ): BlocoDetalhamentoSnapshot[] {
    if (Array.isArray(valor)) return Documentacao.normalizarBlocos(valor);
    if (typeof valor === 'string' && valor.trim().length > 0) {
      return [
        {
          id: novoIdBloco(),
          conteudo: valor,
          checklist: [],
        },
      ];
    }
    return [];
  }

  private static normalizarBlocos(
    blocos: BlocoDetalhamentoSnapshot[],
  ): BlocoDetalhamentoSnapshot[] {
    return (blocos ?? []).map((b) => ({
      id: b.id || novoIdBloco(),
      conteudo: b.conteudo ?? '',
      layout: b.layout === 'grade' ? 'grade' : 'lista',
      colunas: typeof b.colunas === 'number' && b.colunas > 0 ? Math.min(12, b.colunas) : 2,
      checklist: (b.checklist ?? []).map((c) => {
        // migra formato antigo (anexo único) para anexos[]
        let anexos = (c.anexos ?? []).map((a) => ({
          id: a.id || novoIdBloco(),
          tipo: a.tipo,
          conteudo: a.conteudo ?? '',
        }));
        if ((!anexos || anexos.length === 0) && c.anexo) {
          anexos = [
            {
              id: novoIdBloco(),
              tipo: c.anexo.tipo,
              conteudo: c.anexo.conteudo ?? '',
            },
          ];
        }
        const tiposValidos = ['checkbox', 'radio', 'texto', 'editor'] as const;
        const tipo = (tiposValidos as readonly string[]).includes(c.tipo as string)
          ? (c.tipo as (typeof tiposValidos)[number])
          : 'checkbox';
        const respostaTipo: 'texto' | 'editor' =
          c.respostaTipo === 'editor' ? 'editor' : 'texto';
        return {
          id: c.id || novoIdBloco(),
          texto: c.texto ?? '',
          feito: !!c.feito,
          tipo,
          anexos,
          respostaHabilitada: !!c.respostaHabilitada,
          respostaTipo,
          respostaLabel: c.respostaLabel ?? '',
          respostaPredefinida: c.respostaPredefinida ?? '',
          resposta: c.resposta ?? '',
        };
      }),
    }));
  }

  update(patch: AtualizarDocumentacaoInput): void {
    if (patch.titulo !== undefined) this._titulo = Titulo.of(patch.titulo);
    if (patch.observacao !== undefined) this._observacao = Observacao.of(patch.observacao);
    if (patch.detalhamento !== undefined)
      this._detalhamento = Documentacao.normalizarBlocos(patch.detalhamento);
    if (patch.dataInicio !== undefined) this._dataInicio = patch.dataInicio;
    if (patch.dataFim !== undefined) this._dataFim = patch.dataFim;
    if (patch.previsaoHomologacao !== undefined)
      this._previsaoHomologacao = patch.previsaoHomologacao;
    if (patch.previsaoProducao !== undefined)
      this._previsaoProducao = patch.previsaoProducao;

    Documentacao.validarRegrasDeData(
      this._dataInicio,
      this._dataFim,
      this._previsaoHomologacao,
      this._previsaoProducao,
    );
    this._atualizadoEm = new Date();
  }

  private static validarRegrasDeData(
    inicio: Date | null,
    fim: Date | null,
    homolog: Date | null,
    producao: Date | null,
  ): void {
    if (inicio && fim && fim.getTime() < inicio.getTime()) {
      throw new Error('Data fim não pode ser anterior à Data prev. início.');
    }
    if (homolog && inicio && fim) {
      const t = homolog.getTime();
      if (t >= inicio.getTime() && t <= fim.getTime()) {
        throw new Error(
          'Previsão de homologação não pode estar dentro do período de prev. início e fim.',
        );
      }
    }
    if (producao && homolog && producao.getTime() < homolog.getTime()) {
      throw new Error(
        'Previsão de produção não pode ser anterior à previsão de homologação.',
      );
    }
  }

  get titulo(): string {
    return this._titulo.value;
  }
  get observacao(): string {
    return this._observacao.value;
  }
  /** Lista de blocos (clones para imutabilidade externa). */
  get detalhamento(): BlocoDetalhamentoSnapshot[] {
    return this._detalhamento.map((b) => ({
      ...b,
      checklist: b.checklist.map((c) => ({ ...c })),
    }));
  }
  get dataInicio(): Date | null {
    return this._dataInicio;
  }
  get dataFim(): Date | null {
    return this._dataFim;
  }
  get previsaoHomologacao(): Date | null {
    return this._previsaoHomologacao;
  }
  get previsaoProducao(): Date | null {
    return this._previsaoProducao;
  }
  get atualizadoEm(): Date {
    return this._atualizadoEm;
  }

  /**
   * Identificação do respondente (usado pelos exporters quando o documento
   * é exportado a partir da resposta de um usuário). Transitório — não persiste.
   */
  private _respondente: { nome: string; cpf: string } | null = null;

  setRespondente(r: { nome: string; cpf: string } | null): void {
    this._respondente = r ? { nome: r.nome, cpf: r.cpf } : null;
  }

  get respondente(): { nome: string; cpf: string } | null {
    return this._respondente ? { ...this._respondente } : null;
  }

  /**
   * Renderiza todos os blocos como HTML único (para Word/PDF).
   * Cada bloco aparece com seu conteúdo CKEditor e, se houver,
   * a checklist abaixo.
   */
  detalhamentoComoHtml(): string {
    if (this._detalhamento.length === 0) return '';
    return this._detalhamento
      .map((b) => {
        const itensHtmlArr = b.checklist.map((c) => {
          const anexos = c.anexos ?? [];
          const anexosHtml = anexos
            .map((a) =>
              a.tipo === 'editor'
                ? `<div style="margin:4px 0 8px 24px; padding:6px 10px; border-left:3px solid #ccc; background:#fafafa;">${
                    a.conteudo || ''
                  }</div>`
                : `<div style="margin:4px 0 8px 24px; padding:6px 10px; border-left:3px solid #ccc; background:#fafafa; color:#444; white-space:pre-wrap;">${escapeHtml(
                    a.conteudo || '',
                  )}</div>`,
            )
            .join('');

          if (c.tipo === 'texto') {
            return `<div style="margin:6px 0;"><div style="white-space:pre-wrap;">${escapeHtml(c.texto)}</div>${anexosHtml}</div>`;
          }
          if (c.tipo === 'editor') {
            return `<div style="margin:6px 0;"><div>${c.texto || ''}</div>${anexosHtml}</div>`;
          }

          const marcador =
            c.tipo === 'radio'
              ? c.feito
                ? '◉'
                : '○'
              : c.feito
                ? '☑'
                : '☐';
          const respostaHtml = renderRespostaCondicional(c);
          return `<div style="margin:4px 0;"><span style="font-family:monospace;">${marcador}</span> ${escapeHtml(c.texto)}${respostaHtml}${anexosHtml}</div>`;
        });

        const checklistHtml =
          b.checklist.length === 0
            ? ''
            : b.layout === 'grade'
              ? renderGradeComoTabela(itensHtmlArr, b.colunas || 2)
              : `<div style="margin:8px 0;">${itensHtmlArr.join('')}</div>`;
        return `
          <section style="margin: 12px 0 18px 0;">
            <div>${b.conteudo || ''}</div>
            ${checklistHtml}
          </section>`;
      })
      .join('<hr style="border:0; border-top:1px dashed #ccc; margin:12px 0;" />');
  }

  /** Renderiza os blocos como texto simples (para Excel). */
  detalhamentoComoTexto(): string {
    return this._detalhamento
      .map((b) => {
        const tmp = document.createElement('div');
        tmp.innerHTML = b.conteudo ?? '';
        const txt = (tmp.textContent || '').trim();
        const checklist = b.checklist
          .map((c) => {
            let linha: string;
            if (c.tipo === 'texto') {
              linha = c.texto;
            } else if (c.tipo === 'editor') {
              const tmp = document.createElement('div');
              tmp.innerHTML = c.texto ?? '';
              linha = (tmp.textContent || '').trim();
            } else {
              const marcador =
                c.tipo === 'radio'
                  ? c.feito
                    ? '(o)'
                    : '( )'
                  : c.feito
                    ? '[x]'
                    : '[ ]';
              linha = `${marcador} ${c.texto}`;
            }
            // Resposta condicional
            if (c.respostaHabilitada && c.feito) {
              const conteudoBruto =
                (c.resposta && c.resposta.trim().length
                  ? c.resposta
                  : c.respostaPredefinida) || '';
              if (conteudoBruto) {
                let txtResp = conteudoBruto;
                if (c.respostaTipo === 'editor') {
                  const tmpR = document.createElement('div');
                  tmpR.innerHTML = conteudoBruto;
                  txtResp = (tmpR.textContent || '').trim();
                }
                const indent = txtResp
                  .split('\n')
                  .map((l) => '    ↳ ' + l)
                  .join('\n');
                linha = `${linha}\n${indent}`;
              }
            }
            const anexos = c.anexos ?? [];
            if (anexos.length === 0) return linha;
            const anexosTxt = anexos
              .map((a) => {
                let txt = a.conteudo ?? '';
                if (a.tipo === 'editor') {
                  const tmpA = document.createElement('div');
                  tmpA.innerHTML = txt;
                  txt = (tmpA.textContent || '').trim();
                }
                return txt
                  .split('\n')
                  .map((l) => '    ' + l)
                  .join('\n');
              })
              .join('\n');
            return `${linha}\n${anexosTxt}`;
          })
          .join('\n');
        return `${txt}${checklist ? '\n' + checklist : ''}`;
      })
      .join('\n\n---\n\n');
  }

  toSnapshot(): DocumentacaoSnapshot {
    const iso = (d: Date | null): string | null => (d ? d.toISOString() : null);
    return {
      id: this.id,
      titulo: this.titulo,
      observacao: this.observacao,
      detalhamento: this.detalhamento,
      dataInicio: iso(this._dataInicio),
      dataFim: iso(this._dataFim),
      previsaoHomologacao: iso(this._previsaoHomologacao),
      previsaoProducao: iso(this._previsaoProducao),
      criadoEm: this.criadoEm.toISOString(),
      atualizadoEm: this._atualizadoEm.toISOString(),
    };
  }
}

function escapeHtml(s: string): string {
  return (s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * Renderiza a resposta condicional de um item de checklist como HTML
 * (somente quando habilitada e o item estiver marcado).
 */
function renderRespostaCondicional(c: {
  feito: boolean;
  respostaHabilitada?: boolean;
  respostaTipo?: 'texto' | 'editor';
  respostaLabel?: string;
  respostaPredefinida?: string;
  resposta?: string;
}): string {
  if (!c.respostaHabilitada || !c.feito) return '';
  const conteudo =
    (c.resposta && c.resposta.trim().length ? c.resposta : c.respostaPredefinida) || '';
  if (!conteudo) return '';
  const label = c.respostaLabel?.trim()
    ? `<div style="font-size:11px; color:#666; margin-bottom:2px;">${escapeHtml(c.respostaLabel)}</div>`
    : '';
  const corpo =
    c.respostaTipo === 'editor'
      ? `<div>${conteudo}</div>`
      : `<div style="white-space:pre-wrap;">${escapeHtml(conteudo)}</div>`;
  return `<div style="margin:4px 0 6px 24px; padding:6px 10px; border-left:3px solid #1a73e8; background:#f5faff;">${label}${corpo}</div>`;
}

/** Renderiza itens em uma tabela HTML com N colunas — funciona em Word + PDF. */
function renderGradeComoTabela(itens: string[], colunas: number): string {
  const cols = Math.max(1, Math.min(12, colunas));
  const colWidth = (100 / cols).toFixed(2) + '%';

  const linhas: string[] = [];
  for (let i = 0; i < itens.length; i += cols) {
    const cels = itens.slice(i, i + cols);
    while (cels.length < cols) cels.push('');
    linhas.push(
      `<tr>${cels
        .map(
          (c) =>
            `<td style="vertical-align:top; padding:6px; width:${colWidth}; border:1px solid #eee;">${c}</td>`,
        )
        .join('')}</tr>`,
    );
  }
  return `<table style="width:100%; border-collapse:collapse; margin:8px 0; table-layout:fixed;"><tbody>${linhas.join(
    '',
  )}</tbody></table>`;
}

