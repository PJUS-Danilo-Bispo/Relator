import { CommonModule } from '@angular/common';
import { Component, OnInit, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import {
  Resposta,
  formatarCpf,
} from '../../domain/resposta/resposta.entity';
import { Documentacao } from '../../domain/documentacao/documentacao.entity';
import {
  DeletarRespostaUseCase,
  ListarRespostasUseCase,
} from '../../application/resposta/resposta.usecases';
import {
  EmailExporter,
  ExcelExporter,
  PdfExporter,
  WordExporter,
} from '../../application/ports/exporter.port';
import { ConfirmDialogComponent } from '../shared/confirm-dialog/confirm-dialog.component';

@Component({
  selector: 'app-respostas-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    MatTableModule,
    MatPaginatorModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    MatTooltipModule,
    MatDialogModule,
    MatSnackBarModule,
  ],
  template: `
    <div class="page">
      <header class="page__header">
        <button mat-icon-button routerLink="/documentacoes" matTooltip="Voltar">
          <mat-icon>arrow_back</mat-icon>
        </button>
        <h1>Respostas recebidas</h1>
      </header>

      <mat-form-field appearance="outline" class="filter">
        <mat-label>Pesquisar (nome, CPF ou título)</mat-label>
        <input
          matInput
          [ngModel]="filtro"
          (ngModelChange)="aplicarFiltro($event)"
          placeholder="Digite para filtrar..."
        />
        <mat-icon matSuffix>search</mat-icon>
      </mat-form-field>

      <div class="table-wrapper mat-elevation-z2">
        <table mat-table [dataSource]="dataSource">
          <ng-container matColumnDef="documentacao">
            <th mat-header-cell *matHeaderCellDef>Documentação</th>
            <td mat-cell *matCellDef="let r">
              #{{ r.documentacaoId }} — {{ r.documentacaoTitulo }}
            </td>
          </ng-container>

          <ng-container matColumnDef="respondente">
            <th mat-header-cell *matHeaderCellDef>Respondente</th>
            <td mat-cell *matCellDef="let r">{{ r.respondente.nome }}</td>
          </ng-container>

          <ng-container matColumnDef="cpf">
            <th mat-header-cell *matHeaderCellDef>CPF</th>
            <td mat-cell *matCellDef="let r">
              {{ formatarCpfDisplay(r.respondente.cpf) }}
            </td>
          </ng-container>

          <ng-container matColumnDef="preenchidoEm">
            <th mat-header-cell *matHeaderCellDef>Preenchido em</th>
            <td mat-cell *matCellDef="let r">
              {{ r.preenchidoEm | date: 'dd/MM/yyyy HH:mm' }}
            </td>
          </ng-container>

          <ng-container matColumnDef="acoes">
            <th mat-header-cell *matHeaderCellDef class="acoes-col">Ações</th>
            <td mat-cell *matCellDef="let r" class="acoes-col">
              <button
                mat-icon-button
                color="primary"
                matTooltip="Ver resposta"
                (click)="visualizar(r)"
              >
                <mat-icon>visibility</mat-icon>
              </button>

              <button
                mat-icon-button
                matTooltip="Exportar"
                [matMenuTriggerFor]="menuExp"
              >
                <mat-icon>download</mat-icon>
              </button>
              <mat-menu #menuExp="matMenu">
                <button mat-menu-item (click)="exportar(r, 'word')">
                  <mat-icon>description</mat-icon>
                  <span>Word (.doc)</span>
                </button>
                <button mat-menu-item (click)="exportar(r, 'excel')">
                  <mat-icon>grid_on</mat-icon>
                  <span>Excel (.xlsx)</span>
                </button>
                <button mat-menu-item (click)="exportar(r, 'pdf')">
                  <mat-icon>picture_as_pdf</mat-icon>
                  <span>PDF (.pdf)</span>
                </button>
                <button mat-menu-item (click)="exportar(r, 'email')">
                  <mat-icon>email</mat-icon>
                  <span>Enviar por e-mail</span>
                </button>
              </mat-menu>

              <button
                mat-icon-button
                color="warn"
                matTooltip="Excluir resposta"
                (click)="deletar(r)"
              >
                <mat-icon>delete</mat-icon>
              </button>
            </td>
          </ng-container>

          <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
          <tr mat-row *matRowDef="let row; columns: displayedColumns"></tr>

          <tr class="mat-row" *matNoDataRow>
            <td class="mat-cell empty" [attr.colspan]="displayedColumns.length">
              Nenhuma resposta registrada ainda.
            </td>
          </tr>
        </table>
        <mat-paginator [pageSizeOptions]="[5, 10, 25]" [pageSize]="10" showFirstLastButtons></mat-paginator>
      </div>
    </div>
  `,
  styles: [
    `
      .page { width: 70%; max-width: none; margin: 0 auto; padding: 24px 16px 64px; }
      @media (max-width: 900px) { .page { width: 100%; } }
      .page__header { display: flex; align-items: center; gap: 8px; margin-bottom: 16px; h1 { margin: 0; font-size: 22px; } }
      .filter { width: 100%; max-width: 460px; margin-bottom: 12px; }
      .table-wrapper { overflow: auto; background: #fff; }
      table { width: 100%; }
      .acoes-col { width: 200px; min-width: 200px; text-align: right; white-space: nowrap; }
      .empty { padding: 24px; text-align: center; color: rgba(0,0,0,0.5); }
    `,
  ],
})
export class RespostasListComponent implements OnInit {
  displayedColumns = ['documentacao', 'respondente', 'cpf', 'preenchidoEm', 'acoes'];
  dataSource = new MatTableDataSource<Resposta>([]);
  filtro = '';

  @ViewChild(MatPaginator) paginator!: MatPaginator;

  formatarCpfDisplay = (v: string): string => formatarCpf(v);

  constructor(
    private listarUC: ListarRespostasUseCase,
    private deletarUC: DeletarRespostaUseCase,
    private wordExp: WordExporter,
    private excelExp: ExcelExporter,
    private pdfExp: PdfExporter,
    private emailExp: EmailExporter,
    private dialog: MatDialog,
    private snack: MatSnackBar,
    private router: Router,
    private route: ActivatedRoute,
  ) {
    this.dataSource.filterPredicate = (data, filter) => {
      const q = (filter ?? '').trim().toLowerCase();
      if (!q) return true;
      return (
        String(data.documentacaoId).includes(q) ||
        data.documentacaoTitulo.toLowerCase().includes(q) ||
        data.respondente.nome.toLowerCase().includes(q) ||
        data.respondente.cpf.includes(q.replace(/\D/g, ''))
      );
    };
  }

  async ngOnInit(): Promise<void> {
    await this.recarregar();

    // Aplica filtro reativo ao queryParam ?documentacaoId=N
    this.route.queryParamMap.subscribe((q) => {
      const docId = q.get('documentacaoId');
      this.filtro = docId ?? '';
      this.dataSource.filter = this.filtro;
    });
  }

  ngAfterViewInit(): void {
    this.dataSource.paginator = this.paginator;
  }

  private async recarregar(): Promise<void> {
    const todas = await this.listarUC.execute();
    this.dataSource.data = todas.sort(
      (a, b) => b.preenchidoEm.getTime() - a.preenchidoEm.getTime(),
    );
  }

  aplicarFiltro(v: string): void {
    this.filtro = v;
    this.dataSource.filter = v;
  }

  private toDocComRespostas(r: Resposta): Documentacao {
    const d = Documentacao.fromSnapshot({
      id: r.documentacaoId,
      titulo: r.documentacaoTitulo,
      observacao: '',
      detalhamento: r.detalhamento,
      dataInicio: null,
      dataFim: null,
      previsaoHomologacao: null,
      previsaoProducao: null,
      criadoEm: r.preenchidoEm.toISOString(),
      atualizadoEm: r.preenchidoEm.toISOString(),
    });
    d.setRespondente(r.respondente);
    return d;
  }

  visualizar(r: Resposta): void {
    this.router.navigate(['/respostas', r.id]);
  }

  async exportar(r: Resposta, formato: 'word' | 'pdf' | 'excel' | 'email'): Promise<void> {
    try {
      const d = this.toDocComRespostas(r);
      switch (formato) {
        case 'word':  await this.wordExp.export(d); break;
        case 'pdf':   await this.pdfExp.export(d); break;
        case 'excel': await this.excelExp.export(d); break;
        case 'email': await this.emailExp.export(d); break;
      }
      this.snack.open(`Exportado para ${formato.toUpperCase()}.`, 'OK', { duration: 2500 });
    } catch (e) {
      console.error(e);
      this.snack.open('Erro ao exportar.', 'OK', { duration: 3500 });
    }
  }

  async deletar(r: Resposta): Promise<void> {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: {
        titulo: 'Excluir resposta',
        mensagem: `Excluir a resposta de "${r.respondente.nome}"?`,
        confirmar: 'Excluir',
      },
    });
    const ok = await firstValueFrom(ref.afterClosed());
    if (!ok) return;
    await this.deletarUC.execute(r.id);
    this.snack.open('Resposta excluída.', 'OK', { duration: 2000 });
    await this.recarregar();
  }
}


