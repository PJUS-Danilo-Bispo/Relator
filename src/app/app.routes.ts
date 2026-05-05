import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'documentacoes' },
  {
    path: 'documentacoes',
    loadChildren: () =>
      import('./presentation/documentacao/documentacao.routes').then(
        (m) => m.DOCUMENTACAO_ROUTES,
      ),
  },
  {
    path: 'configuracoes',
    loadComponent: () =>
      import('./presentation/configuracoes/configuracoes.component').then(
        (m) => m.ConfiguracoesComponent,
      ),
  },
  {
    path: 'responder',
    loadComponent: () =>
      import('./presentation/responder/responder.component').then(
        (m) => m.ResponderComponent,
      ),
  },
  {
    path: 'respostas',
    loadComponent: () =>
      import('./presentation/respostas/respostas-list.component').then(
        (m) => m.RespostasListComponent,
      ),
  },
  {
    path: 'respostas/:id',
    loadComponent: () =>
      import('./presentation/respostas/resposta-view.component').then(
        (m) => m.RespostaViewComponent,
      ),
  },
  { path: '**', redirectTo: 'documentacoes' },
];
