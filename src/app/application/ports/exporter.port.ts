import { Documentacao } from '../../domain/documentacao/documentacao.entity';

export abstract class DocumentExporter {
  abstract export(doc: Documentacao): Promise<void> | void;
}

export abstract class WordExporter extends DocumentExporter {}
export abstract class ExcelExporter extends DocumentExporter {}
export abstract class PdfExporter extends DocumentExporter {}
export abstract class EmailExporter extends DocumentExporter {}

