import { Injectable } from '@angular/core';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { Documentacao } from '../../domain/documentacao/documentacao.entity';
import { PdfExporter } from '../../application/ports/exporter.port';
import { ConfiguracaoRepository } from '../../domain/configuracao/configuracao.repository';
import { formatarDataOpcional, formatarDataPtBR, sanitizarNomeArquivo } from './export-utils';

@Injectable({ providedIn: 'root' })
export class PdfExporterService extends PdfExporter {
  constructor(private cfgRepo: ConfiguracaoRepository) {
    super();
  }

  override async export(doc: Documentacao): Promise<void> {
    const cfg = await this.cfgRepo.obter();
    const pdf = new jsPDF({ unit: 'pt', format: 'a4' });
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 40;
    const contentWidth = pageWidth - margin * 2;

    let y = margin + 10;

    // ---------- Cabeçalho da organização ----------
    if (cfg.logoDataUrl) {
      try {
        const meta = await this.medirImagem(cfg.logoDataUrl);
        const maxH = 50;
        const ratio = Math.min(maxH / meta.h, contentWidth / meta.w);
        const w = meta.w * ratio;
        const h = meta.h * ratio;
        pdf.addImage(cfg.logoDataUrl, 'PNG', margin, y, w, h);
        if (cfg.nome) {
          pdf
            .setFont('helvetica', 'bold')
            .setFontSize(13)
            .text(cfg.nome, margin + w + 12, y + h / 2 + 4);
        }
        y += h + 12;
      } catch (e) {
        console.warn('Falha ao adicionar logo no PDF:', e);
      }
    } else if (cfg.nome) {
      pdf.setFont('helvetica', 'bold').setFontSize(13).text(cfg.nome, margin, y);
      y += 18;
    }

    // ---------- Título do documento ----------
    const data = formatarDataPtBR();
    pdf.setFont('helvetica', 'bold').setFontSize(14);
    const tituloLinhas = pdf.splitTextToSize(doc.titulo, contentWidth);
    pdf.text(tituloLinhas, margin, y);
    y += tituloLinhas.length * 16;

    pdf.setFont('helvetica', 'normal').setFontSize(10);
    pdf.text(`Data de emissão: ${data}`, margin, y);
    y += 14;

    if (doc.respondente) {
      const cpfFmt = formatarCpfTexto(doc.respondente.cpf);
      pdf.setFont('helvetica', 'bold').text('Respondido por:', margin, y);
      pdf
        .setFont('helvetica', 'normal')
        .text(`${doc.respondente.nome} — CPF: ${cpfFmt}`, margin + 95, y);
      y += 14;
    }

    const obsLinhas = pdf.splitTextToSize(
      `Observação: ${doc.observacao || '-'}`,
      contentWidth,
    );
    pdf.text(obsLinhas, margin, y);
    y += obsLinhas.length * 12 + 6;

    // Datas em duas colunas
    const colX1 = margin;
    const colX2 = margin + contentWidth / 2;
    pdf.setFont('helvetica', 'bold').text('Data prev. início:', colX1, y);
    pdf.setFont('helvetica', 'normal').text(formatarDataOpcional(doc.dataInicio), colX1 + 95, y);
    pdf.setFont('helvetica', 'bold').text('Data fim:', colX2, y);
    pdf.setFont('helvetica', 'normal').text(formatarDataOpcional(doc.dataFim), colX2 + 60, y);
    y += 14;

    pdf.setFont('helvetica', 'bold').text('Prev. homologação:', colX1, y);
    pdf.setFont('helvetica', 'normal').text(formatarDataOpcional(doc.previsaoHomologacao), colX1 + 110, y);
    pdf.setFont('helvetica', 'bold').text('Prev. produção:', colX2, y);
    pdf.setFont('helvetica', 'normal').text(formatarDataOpcional(doc.previsaoProducao), colX2 + 90, y);
    y += 10;

    pdf.setLineWidth(0.5).line(margin, y, pageWidth - margin, y);
    y += 12;

    // ---------- Conteúdo (HTML do CKEditor) ----------
    const html = (doc.detalhamentoComoHtml() || '').trim() || '<p><em>Sem conteúdo.</em></p>';

    // Container visível (off-screen) para que html2canvas faça o snapshot.
    const container = document.createElement('div');
    container.style.position = 'absolute';
    container.style.left = '-99999px';
    container.style.top = '0';
    container.style.width = `${contentWidth}px`;
    container.style.padding = '0';
    container.style.margin = '0';
    container.style.background = '#ffffff';
    container.style.color = '#000000';
    container.style.fontFamily = 'Helvetica, Arial, sans-serif';
    container.style.fontSize = '12px';
    container.style.lineHeight = '1.4';
    container.innerHTML = `<div class="ck-content">${html}</div>`;
    document.body.appendChild(container);

    try {
      // Aguarda layout/fontes
      await new Promise((r) => requestAnimationFrame(() => r(null)));

      const canvas = await html2canvas(container, {
        backgroundColor: '#ffffff',
        scale: 2,
        useCORS: true,
        logging: false,
        windowWidth: contentWidth,
      });

      const imgWidth = contentWidth;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      // Espaço útil restante na primeira página
      let remaining = pageHeight - margin - y;
      let renderedHeight = 0;

      // Recorte página a página
      const pxPerPt = canvas.width / imgWidth;
      const pageHeightPx = remaining * pxPerPt;
      const fullPageHeightPx = (pageHeight - margin * 2) * pxPerPt;

      // Desenha primeira fatia
      const slice1 = document.createElement('canvas');
      slice1.width = canvas.width;
      slice1.height = Math.min(pageHeightPx, canvas.height);
      const ctx1 = slice1.getContext('2d')!;
      ctx1.fillStyle = '#ffffff';
      ctx1.fillRect(0, 0, slice1.width, slice1.height);
      ctx1.drawImage(canvas, 0, 0, canvas.width, slice1.height, 0, 0, canvas.width, slice1.height);
      pdf.addImage(
        slice1.toDataURL('image/png'),
        'PNG',
        margin,
        y,
        imgWidth,
        slice1.height / pxPerPt,
      );
      renderedHeight += slice1.height;

      // Demais páginas
      while (renderedHeight < canvas.height) {
        pdf.addPage();
        const slice = document.createElement('canvas');
        slice.width = canvas.width;
        slice.height = Math.min(fullPageHeightPx, canvas.height - renderedHeight);
        const ctx = slice.getContext('2d')!;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, slice.width, slice.height);
        ctx.drawImage(
          canvas,
          0,
          renderedHeight,
          canvas.width,
          slice.height,
          0,
          0,
          canvas.width,
          slice.height,
        );
        pdf.addImage(
          slice.toDataURL('image/png'),
          'PNG',
          margin,
          margin,
          imgWidth,
          slice.height / pxPerPt,
        );
        renderedHeight += slice.height;
      }

      // Marcador para evitar warning de variáveis não usadas
      void imgHeight;
    } finally {
      document.body.removeChild(container);
    }

    pdf.save(`${sanitizarNomeArquivo(doc.titulo)}.pdf`);
  }

  private medirImagem(dataUrl: string): Promise<{ w: number; h: number }> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight });
      img.onerror = (e) => reject(e);
      img.src = dataUrl;
    });
  }
}

function formatarCpfTexto(d: string): string {
  const digits = (d ?? '').replace(/\D/g, '').slice(0, 11);
  return digits
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
}

