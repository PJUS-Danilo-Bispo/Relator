import { Injectable } from '@angular/core';
import { DocumentacaoRepository } from '../../domain/documentacao/documentacao.repository';
import {
  EmailExporter,
  ExcelExporter,
  PdfExporter,
  WordExporter,
} from '../ports/exporter.port';
import { FormatoExportacao } from '../ports/formato-exportacao';

@Injectable({ providedIn: 'root' })
export class ExportarDocumentacaoUseCase {
  constructor(
    private repo: DocumentacaoRepository,
    private wordExporter: WordExporter,
    private excelExporter: ExcelExporter,
    private pdfExporter: PdfExporter,
    private emailExporter: EmailExporter,
  ) {}

  async execute(id: number, formato: FormatoExportacao): Promise<void> {
    const doc = await this.repo.findById(id);
    if (!doc) throw new Error(`Documentação ${id} não encontrada.`);

    switch (formato) {
      case 'word':
        await this.wordExporter.export(doc);
        return;
      case 'excel':
        await this.excelExporter.export(doc);
        return;
      case 'pdf':
        await this.pdfExporter.export(doc);
        return;
      case 'email':
        await this.emailExporter.export(doc);
        return;
      default:
        throw new Error(`Formato desconhecido: ${formato}`);
    }
  }
}

