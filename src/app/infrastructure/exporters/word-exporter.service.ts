import { Injectable } from '@angular/core';
import { saveAs } from 'file-saver';
import { Documentacao } from '../../domain/documentacao/documentacao.entity';
import { WordExporter } from '../../application/ports/exporter.port';
import { ConfiguracaoRepository } from '../../domain/configuracao/configuracao.repository';
import { formatarDataOpcional, formatarDataPtBR, sanitizarNomeArquivo } from './export-utils';

/**
 * Gera um arquivo .doc compatível com MS Word usando uma página HTML
 * encapsulada com cabeçalhos do Word. Funciona 100% no navegador,
 * sem dependências Node-only.
 */
@Injectable({ providedIn: 'root' })
export class WordExporterService extends WordExporter {
  constructor(private cfgRepo: ConfiguracaoRepository) {
    super();
  }

  override async export(doc: Documentacao): Promise<void> {
    const cfg = await this.cfgRepo.obter();
    const data = formatarDataPtBR();

    const cabecalhoOrg =
      cfg.logoDataUrl || cfg.nome
        ? `<div style="display:flex; align-items:center; gap:12px; margin-bottom:8px;">
            ${cfg.logoDataUrl ? `<img src="${cfg.logoDataUrl}" style="max-height:60px;" />` : ''}
            ${cfg.nome ? `<div style="font-size:16px; font-weight:bold;">${escapeHtml(cfg.nome)}</div>` : ''}
          </div>`
        : '';

    const respondenteHtml = doc.respondente
      ? `<div style="background:#f0f4ff; border:1px solid #c7d3ee; padding:6px 10px; border-radius:4px; margin:6px 0; font-size:13px;">
          <strong>Respondido por:</strong> ${escapeHtml(doc.respondente.nome)}
          &nbsp;—&nbsp;<strong>CPF:</strong> ${formatarCpfHtml(doc.respondente.cpf)}
        </div>`
      : '';

    const cabecalho = `
      ${cabecalhoOrg}
      <div style="font-family: Arial, sans-serif; border-bottom: 2px solid #333; margin-bottom: 16px; padding-bottom: 8px;">
        <p style="margin:0; font-size:12px; color:#555;"><strong>Data de emissão:</strong> ${data}</p>
        <h1 style="margin:8px 0 4px 0; font-size:20px;">${escapeHtml(doc.titulo)}</h1>
        <p style="margin:0; font-size:13px;"><strong>Observação:</strong> ${escapeHtml(doc.observacao)}</p>
        <table style="margin-top:8px; font-size:12px; border-collapse: collapse;">
          <tr>
            <td style="padding:2px 12px 2px 0;"><strong>Data prev. início:</strong></td>
            <td style="padding:2px 24px 2px 0;">${formatarDataOpcional(doc.dataInicio)}</td>
            <td style="padding:2px 12px 2px 0;"><strong>Data fim:</strong></td>
            <td style="padding:2px 0;">${formatarDataOpcional(doc.dataFim)}</td>
          </tr>
          <tr>
            <td style="padding:2px 12px 2px 0;"><strong>Previsão homologação:</strong></td>
            <td style="padding:2px 24px 2px 0;">${formatarDataOpcional(doc.previsaoHomologacao)}</td>
            <td style="padding:2px 12px 2px 0;"><strong>Previsão produção:</strong></td>
            <td style="padding:2px 0;">${formatarDataOpcional(doc.previsaoProducao)}</td>
          </tr>
        </table>
      </div>
    `;

    const html = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office"
            xmlns:w="urn:schemas-microsoft-com:office:word"
            xmlns="http://www.w3.org/TR/REC-html40">
        <head>
          <meta charset="utf-8" />
          <title>${escapeHtml(doc.titulo)}</title>
          <!--[if gte mso 9]>
          <xml>
            <w:WordDocument>
              <w:View>Print</w:View>
              <w:Zoom>100</w:Zoom>
              <w:DoNotOptimizeForBrowser/>
            </w:WordDocument>
          </xml>
          <![endif]-->
          <style>
            body { font-family: Calibri, Arial, sans-serif; font-size: 12pt; }
            h1, h2, h3 { color: #1a1a1a; }
            table { border-collapse: collapse; }
            td, th { border: 1px solid #999; padding: 4px 8px; }
          </style>
        </head>
        <body>
          ${cabecalho}
          ${respondenteHtml}
          <div>${doc.detalhamentoComoHtml()}</div>
        </body>
      </html>
    `;

    const blob = new Blob(['\ufeff', html], {
      type: 'application/msword;charset=utf-8',
    });
    saveAs(blob, `${sanitizarNomeArquivo(doc.titulo)}.doc`);
  }
}

function escapeHtml(s: string): string {
  return (s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function formatarCpfHtml(d: string): string {
  const digits = (d ?? '').replace(/\D/g, '').slice(0, 11);
  return digits
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
}



