import { Injectable } from '@angular/core';
import { saveAs } from 'file-saver';
import {
  Documentacao,
  DocumentacaoSnapshot,
} from '../../domain/documentacao/documentacao.entity';
import { DocumentacaoRepository } from '../../domain/documentacao/documentacao.repository';
import { sanitizarNomeArquivo } from '../../infrastructure/exporters/export-utils';

export interface BackupArquivo {
  schema: 'relator-backup';
  versao: 1;
  exportadoEm: string; // ISO
  documentacoes: DocumentacaoSnapshot[];
}

export type EstrategiaImportacao = 'substituir' | 'mesclar';

export interface ResultadoImportacao {
  importadas: number;
  ignoradas: number;
  total: number;
}

@Injectable({ providedIn: 'root' })
export class ExportarBackupUseCase {
  constructor(private repo: DocumentacaoRepository) {}

  async execute(): Promise<void> {
    const docs = await this.repo.list();
    const payload: BackupArquivo = {
      schema: 'relator-backup',
      versao: 1,
      exportadoEm: new Date().toISOString(),
      documentacoes: docs.map((d) => d.toSnapshot()),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const stamp = new Date()
      .toISOString()
      .replace(/[-:T.Z]/g, '')
      .slice(0, 14);
    saveAs(blob, `${sanitizarNomeArquivo('relator_backup_' + stamp)}.json`);
  }
}

@Injectable({ providedIn: 'root' })
export class ImportarBackupUseCase {
  constructor(private repo: DocumentacaoRepository) {}

  async execute(
    arquivoJson: string,
    estrategia: EstrategiaImportacao = 'mesclar',
  ): Promise<ResultadoImportacao> {
    let parsed: unknown;
    try {
      parsed = JSON.parse(arquivoJson);
    } catch {
      throw new Error('Arquivo de backup inválido (JSON malformado).');
    }

    const snaps = this.extrairSnapshots(parsed);
    if (estrategia === 'substituir') {
      // limpa tudo
      const atuais = await this.repo.list();
      for (const d of atuais) {
        await this.repo.delete(d.id);
      }
    }

    const existentes = new Set((await this.repo.list()).map((d) => d.id));
    let importadas = 0;
    let ignoradas = 0;
    let proximoId = (await this.repo.nextId()) - 1; // último usado

    for (const s of snaps) {
      try {
        let snapshot = s;
        if (existentes.has(s.id)) {
          if (estrategia === 'mesclar') {
            // gera novo id para evitar conflito
            proximoId += 1;
            snapshot = { ...s, id: proximoId };
          } else {
            // substituir: já limpamos tudo, então não deveria conflitar
          }
        }
        const doc = Documentacao.fromSnapshot(snapshot);
        await this.repo.save(doc);
        existentes.add(doc.id);
        importadas += 1;
      } catch (err) {
        console.warn('Documentação ignorada:', err);
        ignoradas += 1;
      }
    }

    return { importadas, ignoradas, total: snaps.length };
  }

  private extrairSnapshots(parsed: unknown): DocumentacaoSnapshot[] {
    if (Array.isArray(parsed)) {
      // backup antigo / array puro
      return parsed as DocumentacaoSnapshot[];
    }
    if (
      parsed &&
      typeof parsed === 'object' &&
      Array.isArray((parsed as BackupArquivo).documentacoes)
    ) {
      return (parsed as BackupArquivo).documentacoes;
    }
    throw new Error(
      'Arquivo não reconhecido. Esperado um backup do Relator.',
    );
  }
}

