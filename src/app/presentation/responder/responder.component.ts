import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatRadioModule } from '@angular/material/radio';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { CKEditorModule } from '@ckeditor/ckeditor5-angular';
import ClassicEditor from '@ckeditor/ckeditor5-build-classic';
import { editorConfigCompacto } from '../../shared/ckeditor-config';
import { firstValueFrom } from 'rxjs';

import {
  Documentacao,
  DocumentacaoSnapshot,
} from '../../domain/documentacao/documentacao.entity';
import { ItemChecklistSnapshot } from '../../domain/documentacao/bloco-detalhamento';
import { DocumentacaoRepository } from '../../domain/documentacao/documentacao.repository';
import {
  formatarCpf,
  RespondenteSnapshot,
} from '../../domain/resposta/resposta.entity';
import { SalvarRespostaUseCase } from '../../application/resposta/resposta.usecases';
import {
  EmailExporter,
  ExcelExporter,
  PdfExporter,
  WordExporter,
} from '../../application/ports/exporter.port';
import { decodeBase64Url } from '../../shared/base64-url';
import { ActivatedRoute } from '@angular/router';
import { IdentificacaoDialogComponent } from '../shared/identificacao-dialog/identificacao-dialog.component';

@Component({
  selector: 'app-responder',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    CKEditorModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatCheckboxModule,
    MatRadioModule,
    MatMenuModule,
    MatDividerModule,
    MatTooltipModule,
    MatDialogModule,
    MatSnackBarModule,
  ],
  templateUrl: './responder.component.html',
  styleUrls: ['./responder.component.scss'],
})
export class ResponderComponent implements OnInit {
  Editor: any = ClassicEditor;
  editorConfig = editorConfigCompacto;

  doc: Documentacao | null = null;
  /** Snapshot mutável das respostas do usuário. */
  snapshot: DocumentacaoSnapshot | null = null;
  erro = '';
  respondente: RespondenteSnapshot | null = null;

  formatarCpfDisplay(cpf: string): string {
    return formatarCpf(cpf);
  }

  constructor(
    private snack: MatSnackBar,
    private route: ActivatedRoute,
    private dialog: MatDialog,
    private repo: DocumentacaoRepository,
    private salvarRespostaUC: SalvarRespostaUseCase,
    private wordExporter: WordExporter,
    private excelExporter: ExcelExporter,
    private pdfExporter: PdfExporter,
    private emailExporter: EmailExporter,
  ) {}

  async ngOnInit(): Promise<void> {
    try {
      // 1) Forma curta: ?id=N (carrega do localStorage local)
      const idParam = this.route.snapshot.queryParamMap.get('id');
      if (idParam) {
        const id = Number(idParam);
        const doc = await this.repo.findById(id);
        if (!doc) {
          this.erro =
            `Documentação #${id} não encontrada neste navegador. ` +
            `O autor do link e quem responde precisam estar no mesmo dispositivo, ` +
            `ou use o link no formato portátil (#).`;
          return;
        }
        this.doc = doc;
        this.snapshot = doc.toSnapshot();
      } else {
        // 2) Forma portátil: #base64
        const hash = window.location.hash.replace(/^#/, '');
        if (!hash) {
          this.erro = 'Link inválido — sem dados.';
          return;
        }
        const json = decodeBase64Url(hash);
        const snap = JSON.parse(json) as DocumentacaoSnapshot;
        const doc = Documentacao.fromSnapshot(snap);
        this.doc = doc;
        this.snapshot = doc.toSnapshot();
      }

      // Pede identificação antes de exibir o formulário
      await this.solicitarIdentificacao();
    } catch (e) {
      console.error(e);
      this.erro = 'Não foi possível carregar o formulário deste link.';
    }
  }

  private async solicitarIdentificacao(): Promise<void> {
    const ref = this.dialog.open(IdentificacaoDialogComponent, {
      width: '480px',
      disableClose: true,
    });
    const r = await firstValueFrom(ref.afterClosed());
    if (!r) {
      this.erro =
        'É necessário se identificar para preencher este formulário.';
      this.snapshot = null;
      return;
    }
    this.respondente = r;
  }

  /** Marca apenas um radio dentro do mesmo bloco (single-choice). */
  selecionarRadio(blocoIdx: number, itemIdx: number): void {
    if (!this.snapshot) return;
    const bloco = this.snapshot.detalhamento as any[];
    const items = bloco[blocoIdx].checklist as ItemChecklistSnapshot[];
    items.forEach((it, i) => {
      if (it.tipo === 'radio') {
        it.feito = i === itemIdx;
        if (it.feito) this.aplicarRespostaPredefinida(it);
      }
    });
  }

  /** Quando um checkbox/radio é marcado, copia a resposta pré-definida (se ainda vazia). */
  aplicarRespostaPredefinida(item: ItemChecklistSnapshot): void {
    if (!item.respostaHabilitada) return;
    if (!item.resposta || item.resposta.trim().length === 0) {
      item.resposta = item.respostaPredefinida ?? '';
    }
  }

  onCheckboxChange(item: ItemChecklistSnapshot, marcado: boolean): void {
    item.feito = marcado;
    if (marcado) this.aplicarRespostaPredefinida(item);
  }

  itensDoBloco(blocoIdx: number): ItemChecklistSnapshot[] {
    if (!this.snapshot) return [];
    const blocos = this.snapshot.detalhamento as any[];
    return blocos[blocoIdx]?.checklist ?? [];
  }

  blocos(): any[] {
    if (!this.snapshot) return [];
    return Array.isArray(this.snapshot.detalhamento)
      ? (this.snapshot.detalhamento as any[])
      : [];
  }

  /** Constrói nova entidade a partir do snapshot atual (com respostas). */
  private docComRespostas(): Documentacao {
    const d = Documentacao.fromSnapshot(this.snapshot!);
    if (this.respondente) d.setRespondente(this.respondente);
    return d;
  }

  async exportar(formato: 'word' | 'pdf' | 'excel' | 'email'): Promise<void> {
    if (!this.snapshot || !this.respondente) return;
    try {
      const d = this.docComRespostas();

      // Salva a resposta no localStorage do dispositivo (somente no modo ?id=N,
      // pois lá temos um documentacaoId numérico real).
      const idParam = this.route.snapshot.queryParamMap.get('id');
      if (idParam) {
        await this.salvarRespostaUC.execute({
          documentacaoId: Number(idParam),
          documentacaoTitulo: d.titulo,
          respondente: this.respondente,
          detalhamento: d.detalhamento,
        });
      }

      switch (formato) {
        case 'word':
          await this.wordExporter.export(d);
          break;
        case 'pdf':
          await this.pdfExporter.export(d);
          break;
        case 'excel':
          await this.excelExporter.export(d);
          break;
        case 'email':
          await this.emailExporter.export(d);
          break;
      }
      this.snack.open('Resposta registrada e exportada.', 'OK', {
        duration: 2500,
      });
    } catch (e: unknown) {
      console.error(e);
      const msg = e instanceof Error ? e.message : 'Erro ao exportar.';
      this.snack.open(msg, 'OK', { duration: 3500 });
    }
  }

  trackBloco = (_: number, b: any): string => b?.id ?? '';
  trackItem = (_: number, i: ItemChecklistSnapshot): string => i.id;
}



