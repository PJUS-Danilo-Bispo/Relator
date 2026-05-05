import { CommonModule } from '@angular/common';
import { Component, Inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef,
} from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';

export interface ShareLinkDialogData {
  url: string;
  titulo: string;
}

@Component({
  selector: 'app-share-link-dialog',
  standalone: true,
  imports: [
    CommonModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatSnackBarModule,
    MatTooltipModule,
  ],
  template: `
    <h2 mat-dialog-title>Compartilhar formulário</h2>
    <mat-dialog-content>
      <p>
        Envie este link para que outra pessoa
        <strong>preencha o formulário "{{ data.titulo }}"</strong>
        e exporte a resposta (Word, PDF ou e-mail).
      </p>

      <div class="link-box">
        <code>{{ data.url }}</code>
      </div>

      <p class="aviso" *ngIf="data.url.length > 6000">
        ⚠ O link ficou bem longo ({{ data.url.length }} caracteres). Em alguns
        clientes de e-mail/whatsapp pode ser truncado — prefira anexar como texto.
      </p>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button (click)="ref.close()">Fechar</button>
      <a mat-stroked-button [href]="data.url" target="_blank" rel="noopener">
        <mat-icon>open_in_new</mat-icon>
        Abrir
      </a>
      <button mat-raised-button color="primary" (click)="copiar()">
        <mat-icon>content_copy</mat-icon>
        Copiar link
      </button>
    </mat-dialog-actions>
  `,
  styles: [
    `
      .link-box {
        background: #f5f5f7;
        border: 1px solid #ddd;
        border-radius: 6px;
        padding: 8px 10px;
        max-height: 160px;
        overflow: auto;
        word-break: break-all;
        font-size: 12px;
        margin: 8px 0;
      }
      .aviso {
        color: #b86b00;
        font-size: 12px;
      }
    `,
  ],
})
export class ShareLinkDialogComponent {
  constructor(
    public ref: MatDialogRef<ShareLinkDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: ShareLinkDialogData,
    private snack: MatSnackBar,
  ) {}

  async copiar(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.data.url);
      this.snack.open('Link copiado.', 'OK', { duration: 2000 });
    } catch {
      // fallback antigo
      const ta = document.createElement('textarea');
      ta.value = this.data.url;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      this.snack.open('Link copiado.', 'OK', { duration: 2000 });
    }
  }
}

