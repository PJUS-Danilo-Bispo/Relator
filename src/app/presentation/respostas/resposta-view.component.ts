import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';
import { MatRadioModule } from '@angular/material/radio';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { ItemChecklistSnapshot } from '../../domain/documentacao/bloco-detalhamento';
import {
  Resposta,
  formatarCpf,
} from '../../domain/resposta/resposta.entity';
import { ObterRespostaUseCase } from '../../application/resposta/resposta.usecases';

@Component({
  selector: 'app-resposta-view',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatCheckboxModule,
    MatRadioModule,
    MatDividerModule,
    MatTooltipModule,
  ],
  template: `
    <div class="page" *ngIf="resposta as r; else carregando">
      <header class="page__header">
        <button
          mat-icon-button
          [routerLink]="['/respostas']"
          [queryParams]="{}"
          matTooltip="Voltar para a lista"
        >
          <mat-icon>arrow_back</mat-icon>
        </button>
        <h1>{{ r.documentacaoTitulo }}</h1>
      </header>

      <mat-card class="card">
        <div class="meta">
          <div class="chip">
            <mat-icon>person</mat-icon>
            <strong>{{ r.respondente.nome }}</strong>
            &nbsp;—&nbsp; CPF {{ formatarCpfDisplay(r.respondente.cpf) }}
          </div>
          <div class="chip chip--muted">
            <mat-icon>schedule</mat-icon>
            Preenchido em
            {{ r.preenchidoEm | date: 'dd/MM/yyyy HH:mm' }}
          </div>
          <div class="chip chip--muted">
            <mat-icon>article</mat-icon>
            Documentação #{{ r.documentacaoId }}
          </div>
        </div>

        <mat-divider></mat-divider>

        <div class="blocos">
          <div *ngFor="let b of r.detalhamento" class="bloco">
            <div
              *ngIf="b.conteudo"
              class="bloco__conteudo ck-content"
              [innerHTML]="b.conteudo"
            ></div>

            <div
              class="itens"
              [class.itens--grade]="b.layout === 'grade'"
              [style.grid-template-columns]="
                b.layout === 'grade'
                  ? 'repeat(' + (b.colunas || 2) + ', minmax(0, 1fr))'
                  : null
              "
            >
              <div
                *ngFor="let item of b.checklist"
                class="item"
                [ngSwitch]="item.tipo"
              >
                <ng-container *ngSwitchCase="'radio'">
                  <mat-radio-button
                    [checked]="item.feito"
                    color="primary"
                    disabled
                  >
                    {{ item.texto }}
                  </mat-radio-button>
                </ng-container>

                <ng-container *ngSwitchCase="'texto'">
                  <div class="ro-texto">{{ item.texto || '—' }}</div>
                </ng-container>

                <ng-container *ngSwitchCase="'editor'">
                  <div
                    class="ro-html ck-content"
                    [innerHTML]="item.texto"
                  ></div>
                </ng-container>

                <ng-container *ngSwitchDefault>
                  <mat-checkbox [checked]="item.feito" color="primary" disabled>
                    {{ item.texto }}
                  </mat-checkbox>
                </ng-container>

                <!-- Resposta condicional preenchida pelo respondente -->
                <div
                  class="resposta-cond"
                  *ngIf="
                    item.respostaHabilitada &&
                    (item.tipo === 'radio' || !item.tipo || item.tipo === 'checkbox') &&
                    item.feito
                  "
                >
                  <div class="resposta-cond__label" *ngIf="item.respostaLabel">
                    {{ item.respostaLabel }}
                  </div>
                  <ng-container
                    *ngIf="item.respostaTipo === 'editor'; else textoResp"
                  >
                    <div
                      class="ck-content"
                      [innerHTML]="item.resposta || item.respostaPredefinida || '—'"
                    ></div>
                  </ng-container>
                  <ng-template #textoResp>
                    <div class="resposta-cond__valor">
                      {{ item.resposta || item.respostaPredefinida || '—' }}
                    </div>
                  </ng-template>
                </div>

                <div class="anexos" *ngIf="item.anexos?.length">
                  <div *ngFor="let a of item.anexos" class="anexo">
                    <ng-container *ngIf="a.tipo === 'editor'; else obs">
                      <div class="ck-content" [innerHTML]="a.conteudo"></div>
                    </ng-container>
                    <ng-template #obs>
                      <pre class="anexo-obs">{{ a.conteudo }}</pre>
                    </ng-template>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </mat-card>
    </div>

    <ng-template #carregando>
      <div class="page" style="text-align:center; padding-top:80px;">
        <mat-icon>hourglass_top</mat-icon>
        <p *ngIf="erro">{{ erro }}</p>
      </div>
    </ng-template>
  `,
  styles: [
    `
      .page {
        width: 70%;
        max-width: none;
        margin: 0 auto;
        padding: 24px 16px 64px;
      }
      @media (max-width: 900px) { .page { width: 100%; } }
      .page__header {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-bottom: 16px;
        h1 { margin: 0; font-size: 22px; }
      }
      .card { padding: 24px; }
      .meta {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
        margin-bottom: 12px;
      }
      .chip {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        background: #e8f0fe;
        color: #1a3d8f;
        border-radius: 16px;
        padding: 4px 12px;
        font-size: 13px;
        mat-icon { font-size: 18px; width: 18px; height: 18px; }
        &--muted {
          background: #f0f0f0;
          color: rgba(0, 0, 0, 0.6);
        }
      }
      .blocos { margin-top: 12px; }
      .bloco { margin-bottom: 24px; }
      .bloco__conteudo { margin-bottom: 12px; }
      .itens {
        display: flex;
        flex-direction: column;
        gap: 8px;
        &--grade {
          display: grid;
          gap: 12px;
          align-items: start;
        }
      }
      .item {
        padding: 6px 8px;
        border-radius: 6px;
        background: #fafafa;
      }
      .ro-texto {
        padding: 6px 10px;
        background: #fff;
        border: 1px solid #e0e0e0;
        border-radius: 4px;
      }
      .ro-html {
        padding: 6px 10px;
        background: #fff;
        border: 1px solid #e0e0e0;
        border-radius: 4px;
      }
      .anexos {
        margin-top: 8px;
        padding-left: 12px;
        border-left: 3px solid #ddd;
      }
      .anexo-obs {
        white-space: pre-wrap;
        margin: 0;
        font-family: inherit;
      }
      .resposta-cond {
        margin-top: 6px;
        margin-left: 28px;
        padding: 8px 12px;
        background: #f5faff;
        border-left: 3px solid #1a73e8;
        border-radius: 0 6px 6px 0;
      }
      .resposta-cond__label {
        font-size: 12px;
        color: #1a3d8f;
        font-weight: 500;
        margin-bottom: 4px;
      }
      .resposta-cond__valor {
        white-space: pre-wrap;
      }
    `,
  ],
})
export class RespostaViewComponent implements OnInit {
  resposta: Resposta | null = null;
  erro = '';

  formatarCpfDisplay = (v: string): string => formatarCpf(v);

  constructor(
    private route: ActivatedRoute,
    private obterUC: ObterRespostaUseCase,
  ) {}

  async ngOnInit(): Promise<void> {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.erro = 'ID da resposta inválido.';
      return;
    }
    const r = await this.obterUC.execute(id);
    if (!r) {
      this.erro = 'Resposta não encontrada.';
      return;
    }
    this.resposta = r;
  }

  trackItem(_: number, i: ItemChecklistSnapshot): string {
    return i.id;
  }
}

