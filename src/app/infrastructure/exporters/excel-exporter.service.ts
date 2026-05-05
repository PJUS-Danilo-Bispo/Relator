import { Injectable } from '@angular/core';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
import { Documentacao } from '../../domain/documentacao/documentacao.entity';
import { ExcelExporter } from '../../application/ports/exporter.port';
import { ConfiguracaoRepository } from '../../domain/configuracao/configuracao.repository';
import { formatarDataOpcional, formatarDataPtBR, sanitizarNomeArquivo } from './export-utils';

@Injectable({ providedIn: 'root' })
export class ExcelExporterService extends ExcelExporter {
  constructor(private cfgRepo: ConfiguracaoRepository) {
    super();
  }

  override async export(doc: Documentacao): Promise<void> {
    const cfg = await this.cfgRepo.obter();
    const data = formatarDataPtBR();
    const conteudo = doc.detalhamentoComoTexto();

    const linhas: (string | number)[][] = [];
    let cursor = 0;
    const merges: XLSX.Range[] = [];

    if (cfg.nome) {
      linhas.push([cfg.nome]);
      merges.push({ s: { r: cursor, c: 0 }, e: { r: cursor, c: 1 } });
      cursor++;
      linhas.push([]);
      cursor++;
    }

    linhas.push(['Cabeçalho']);
    merges.push({ s: { r: cursor, c: 0 }, e: { r: cursor, c: 1 } });
    cursor++;

    linhas.push(['Data de emissão', data]);
    linhas.push(['Título', doc.titulo]);
    linhas.push(['Observação', doc.observacao]);
    if (doc.respondente) {
      linhas.push(['Respondido por', doc.respondente.nome]);
      linhas.push(['CPF', formatarCpfXls(doc.respondente.cpf)]);
      cursor += 2;
    }
    linhas.push(['Data prev. início', formatarDataOpcional(doc.dataInicio)]);
    linhas.push(['Data fim', formatarDataOpcional(doc.dataFim)]);
    linhas.push(['Previsão homologação', formatarDataOpcional(doc.previsaoHomologacao)]);
    linhas.push(['Previsão produção', formatarDataOpcional(doc.previsaoProducao)]);
    cursor += 7;

    linhas.push([]);
    cursor++;
    linhas.push(['Conteúdo (Detalhamento)']);
    merges.push({ s: { r: cursor, c: 0 }, e: { r: cursor, c: 1 } });
    cursor++;
    linhas.push([conteudo]);
    merges.push({ s: { r: cursor, c: 0 }, e: { r: cursor, c: 1 } });

    const ws = XLSX.utils.aoa_to_sheet(linhas);
    ws['!cols'] = [{ wch: 25 }, { wch: 80 }];
    ws['!merges'] = merges;

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Documentação');
    const buffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    saveAs(
      new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
      `${sanitizarNomeArquivo(doc.titulo)}.xlsx`,
    );
  }
}

function formatarCpfXls(d: string): string {
  const digits = (d ?? '').replace(/\D/g, '').slice(0, 11);
  return digits
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
}

