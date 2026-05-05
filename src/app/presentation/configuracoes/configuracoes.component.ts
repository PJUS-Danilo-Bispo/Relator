import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router, RouterLink } from '@angular/router';
import {
  ObterConfiguracaoUseCase,
  SalvarConfiguracaoUseCase,
} from '../../application/configuracao/configuracao.usecases';

const TAMANHO_MAX_BYTES = 1_500_000; // ~1,5 MB

@Component({
  selector: 'app-configuracoes',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatTooltipModule,
    MatSnackBarModule,
  ],
  template: `
    <div class="page">
      <header class="page__header">
        <button mat-icon-button routerLink="/documentacoes" matTooltip="Voltar">
          <mat-icon>arrow_back</mat-icon>
        </button>
        <h1>Configurações</h1>
      </header>

      <mat-card class="card">
        <p class="hint">
          Estas informações aparecerão no <strong>cabeçalho dos documentos</strong>
          exportados (Word, Excel e PDF).
        </p>

        <mat-form-field appearance="outline" class="full">
          <mat-label>Nome / Razão social</mat-label>
          <input
            matInput
            [(ngModel)]="nome"
            maxlength="200"
            placeholder="Ex.: Tribunal de Justiça"
          />
        </mat-form-field>

        <div class="logo-section">
          <label class="logo-label">Logo / imagem do cabeçalho</label>

          <div class="logo-preview" *ngIf="logoDataUrl; else semLogo">
            <img [src]="logoDataUrl" alt="Logo" />
          </div>
          <ng-template #semLogo>
            <div class="logo-empty">
              <mat-icon>image</mat-icon>
              Nenhuma imagem selecionada
            </div>
          </ng-template>

          <div class="logo-actions">
            <button
              mat-stroked-button
              color="primary"
              type="button"
              (click)="fileInput.click()"
            >
              <mat-icon>upload</mat-icon>
              Selecionar imagem
            </button>
            <input
              #fileInput
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              hidden
              (change)="aoSelecionarArquivo(fileInput)"
            />
            <button
              *ngIf="logoDataUrl"
              mat-stroked-button
              color="warn"
              type="button"
              (click)="removerLogo()"
            >
              <mat-icon>delete</mat-icon>
              Remover
            </button>
          </div>
          <p class="hint">PNG, JPG, WEBP ou GIF — até 1,5 MB.</p>
        </div>

        <div class="actions">
          <button mat-button type="button" (click)="cancelar()">Cancelar</button>
          <button
            mat-raised-button
            color="primary"
            type="button"
            (click)="salvar()"
            [disabled]="salvando"
          >
            <mat-icon>save</mat-icon>
            Salvar
          </button>
        </div>
      </mat-card>
    </div>
  `,
  styles: [
    `
      .page {
        max-width: 700px;
        margin: 0 auto;
        padding: 24px 16px 64px;
      }
      .page__header {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-bottom: 16px;
        h1 { margin: 0; font-size: 22px; }
      }
      .card { padding: 24px; }
      .full { width: 100%; }
      .hint {
        font-size: 12px;
        color: rgba(0,0,0,0.55);
        margin: 4px 0 12px;
      }
      .logo-section { margin: 16px 0; }
      .logo-label {
        display: block;
        font-size: 13px;
        margin-bottom: 8px;
        color: rgba(0,0,0,0.7);
      }
      .logo-preview {
        border: 1px dashed #bbb;
        padding: 12px;
        border-radius: 8px;
        background: #fafafa;
        text-align: center;
        margin-bottom: 8px;
      }
      .logo-preview img {
        max-width: 100%;
        max-height: 160px;
        object-fit: contain;
      }
      .logo-empty {
        border: 1px dashed #bbb;
        padding: 24px;
        border-radius: 8px;
        background: #fafafa;
        color: rgba(0,0,0,0.5);
        text-align: center;
        margin-bottom: 8px;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;
        mat-icon { font-size: 36px; width: 36px; height: 36px; }
      }
      .logo-actions { display: flex; gap: 8px; flex-wrap: wrap; }
      .actions {
        display: flex;
        justify-content: flex-end;
        gap: 8px;
        margin-top: 16px;
      }
    `,
  ],
})
export class ConfiguracoesComponent implements OnInit {
  nome = '';
  logoDataUrl: string | null = null;
  salvando = false;

  constructor(
    private obterUC: ObterConfiguracaoUseCase,
    private salvarUC: SalvarConfiguracaoUseCase,
    private snack: MatSnackBar,
    private router: Router,
  ) {}

  async ngOnInit(): Promise<void> {
    const cfg = await this.obterUC.execute();
    this.nome = cfg.nome;
    this.logoDataUrl = cfg.logoDataUrl;
  }

  async aoSelecionarArquivo(input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;

    if (file.size > TAMANHO_MAX_BYTES) {
      this.snack.open('Imagem muito grande (máx. 1,5 MB).', 'OK', {
        duration: 3500,
      });
      return;
    }

    try {
      this.logoDataUrl = await this.lerArquivoComoDataURL(file);
    } catch (err) {
      console.error(err);
      this.snack.open('Erro ao ler a imagem.', 'OK', { duration: 3500 });
    }
  }

  removerLogo(): void {
    this.logoDataUrl = null;
  }

  async salvar(): Promise<void> {
    this.salvando = true;
    try {
      await this.salvarUC.execute({
        nome: (this.nome ?? '').trim(),
        logoDataUrl: this.logoDataUrl,
      });
      this.snack.open('Configurações salvas.', 'OK', { duration: 2500 });
      this.router.navigate(['/documentacoes']);
    } catch (err: unknown) {
      console.error(err);
      const msg = err instanceof Error ? err.message : 'Erro ao salvar.';
      this.snack.open(msg, 'OK', { duration: 3500 });
    } finally {
      this.salvando = false;
    }
  }

  cancelar(): void {
    this.router.navigate(['/documentacoes']);
  }

  private lerArquivoComoDataURL(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    });
  }
}

