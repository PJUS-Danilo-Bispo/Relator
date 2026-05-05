import { Routes } from '@angular/router';

export const DOCUMENTACAO_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/documentacao-list.component').then(
        (m) => m.DocumentacaoListComponent,
      ),
  },
  {
    path: 'novo',
    loadComponent: () =>
      import('./pages/documentacao-form.component').then(
        (m) => m.DocumentacaoFormComponent,
      ),
  },
  {
    path: ':id/editar',
    loadComponent: () =>
      import('./pages/documentacao-form.component').then(
        (m) => m.DocumentacaoFormComponent,
      ),
  },
];

