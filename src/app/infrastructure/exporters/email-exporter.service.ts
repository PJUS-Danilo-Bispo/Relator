import { Injectable } from '@angular/core';
import { saveAs } from 'file-saver';
import { Documentacao } from '../../domain/documentacao/documentacao.entity';
import { EmailExporter } from '../../application/ports/exporter.port';
import { ConfiguracaoRepository } from '../../domain/configuracao/configuracao.repository';
import {
  formatarDataOpcional,
  formatarDataPtBR,
  sanitizarNomeArquivo,
} from './export-utils';

const MAX_BODY_MAILTO = 1800; // limite seguro de URL para mailto

@Injectable({ providedIn: 'root' })
export class EmailExporterService extends EmailExporter {
  constructor(private cfgRepo: ConfiguracaoRepository) {
    super();
  }

  override async export(doc: Documentacao): Promise<void> {
    const cfg = await this.cfgRepo.obter();
    const data = formatarDataPtBR();

    const subject = `${cfg.nome ? `[${cfg.nome}] ` : ''}${doc.titulo}`;
    const corpoTextoCompleto = this.montarCorpoTexto(doc, data, cfg.nome);

    if (corpoTextoCompleto.length <= MAX_BODY_MAILTO) {
      // Curto o suficiente para abrir direto no cliente de e-mail
      this.abrirMailto(subject, corpoTextoCompleto);
      return;
    }

    // Conteúdo grande → gerar arquivo .eml em HTML para o usuário abrir/anexar
    const htmlBody = this.montarCorpoHtml(doc, data, cfg.nome, cfg.logoDataUrl);
    const eml = this.montarEml(subject, htmlBody);
    const blob = new Blob([eml], { type: 'message/rfc822;charset=utf-8' });
    saveAs(blob, `${sanitizarNomeArquivo(doc.titulo)}.eml`);

    // Tenta abrir o cliente de e-mail com um corpo curto orientando o usuário
    const corpoCurto =
      `Conteúdo grande — abra o arquivo "${sanitizarNomeArquivo(doc.titulo)}.eml" baixado.\n\n` +
      `Resumo:\nTítulo: ${doc.titulo}\nData de emissão: ${data}`;
    this.abrirMailto(subject, corpoCurto);
  }

  private abrirMailto(subject: string, body: string): void {
    const url =
      'mailto:?subject=' +
      encodeURIComponent(subject) +
      '&body=' +
      encodeURIComponent(body);
    window.location.href = url;
  }

  private montarCorpoTexto(doc: Documentacao, data: string, org: string): string {
    const linhas: string[] = [];
    if (org) linhas.push(org, '');
    linhas.push(`Título: ${doc.titulo}`);
    linhas.push(`Data de emissão: ${data}`);
    if (doc.respondente) {
      linhas.push(
        `Respondido por: ${doc.respondente.nome} — CPF: ${formatarCpfEmail(doc.respondente.cpf)}`,
      );
    }
    if (doc.observacao) linhas.push(`Observação: ${doc.observacao}`);
    linhas.push('');
    linhas.push(`Data prev. início: ${formatarDataOpcional(doc.dataInicio)}`);
    linhas.push(`Data fim: ${formatarDataOpcional(doc.dataFim)}`);
    linhas.push(
      `Previsão homologação: ${formatarDataOpcional(doc.previsaoHomologacao)}`,
    );
    linhas.push(
      `Previsão produção: ${formatarDataOpcional(doc.previsaoProducao)}`,
    );
    linhas.push('');
    linhas.push('--- Detalhamento ---');
    linhas.push(doc.detalhamentoComoTexto());
    return linhas.join('\n');
  }

  private montarCorpoHtml(
    doc: Documentacao,
    data: string,
    org: string,
    logoDataUrl: string | null,
  ): string {
    const cabecalhoOrg =
      logoDataUrl || org
        ? `<div style="display:flex; align-items:center; gap:12px; margin-bottom:8px;">
            ${logoDataUrl ? `<img src="${logoDataUrl}" style="max-height:60px;" />` : ''}
            ${org ? `<div style="font-size:16px; font-weight:bold;">${escapeHtml(org)}</div>` : ''}
          </div>`
        : '';

    return `<!doctype html>
<html><head><meta charset="utf-8"></head>
<body style="font-family: Arial, sans-serif; color:#222;">
  ${cabecalhoOrg}
  <div style="border-bottom:2px solid #333; margin-bottom:12px; padding-bottom:6px;">
    <p style="margin:0; font-size:12px; color:#555;">
      <strong>Data de emissão:</strong> ${data}
    </p>
    <h1 style="margin:6px 0; font-size:18px;">${escapeHtml(doc.titulo)}</h1>
    ${
      doc.respondente
        ? `<p style="margin:0; font-size:13px; background:#f0f4ff; padding:4px 8px; border-radius:4px;">
            <strong>Respondido por:</strong> ${escapeHtml(doc.respondente.nome)}
            &nbsp;—&nbsp;<strong>CPF:</strong> ${formatarCpfEmail(doc.respondente.cpf)}
          </p>`
        : ''
    }
    <p style="margin:6px 0 0; font-size:13px;"><strong>Observação:</strong> ${escapeHtml(doc.observacao || '-')}</p>
    <table style="margin-top:6px; font-size:12px; border-collapse:collapse;">
      <tr>
        <td style="padding:2px 12px 2px 0;"><strong>Data prev. início:</strong></td>
        <td style="padding:2px 24px 2px 0;">${formatarDataOpcional(doc.dataInicio)}</td>
        <td style="padding:2px 12px 2px 0;"><strong>Data fim:</strong></td>
        <td style="padding:2px 0;">${formatarDataOpcional(doc.dataFim)}</td>
      </tr>
      <tr>
        <td style="padding:2px 12px 2px 0;"><strong>Prev. homologação:</strong></td>
        <td style="padding:2px 24px 2px 0;">${formatarDataOpcional(doc.previsaoHomologacao)}</td>
        <td style="padding:2px 12px 2px 0;"><strong>Prev. produção:</strong></td>
        <td style="padding:2px 0;">${formatarDataOpcional(doc.previsaoProducao)}</td>
      </tr>
    </table>
  </div>
  <div>${doc.detalhamentoComoHtml()}</div>
</body></html>`;
  }

  private montarEml(subject: string, htmlBody: string): string {
    const headers = [
      'MIME-Version: 1.0',
      `Subject: ${this.encodeHeader(subject)}`,
      'Content-Type: text/html; charset=UTF-8',
      'Content-Transfer-Encoding: 8bit',
      '',
    ];
    return headers.join('\r\n') + '\r\n' + htmlBody;
  }

  private encodeHeader(value: string): string {
    // Encode headers não-ASCII conforme RFC 2047
    if (/^[\x20-\x7E]*$/.test(value)) return value;
    const b64 = btoa(unescape(encodeURIComponent(value)));
    return `=?UTF-8?B?${b64}?=`;
  }
}

function escapeHtml(s: string): string {
  return (s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function formatarCpfEmail(d: string): string {
  const digits = (d ?? '').replace(/\D/g, '').slice(0, 11);
  return digits
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
}

