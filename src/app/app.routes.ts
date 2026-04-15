import { Routes } from '@angular/router';
import { authGuard, roleGuard } from './core/auth/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./features/auth/login.page').then(m => m.LoginPage)
  },
  {
    path: 'register',
    loadComponent: () => import('./features/auth/register.page').then(m => m.RegisterPage)
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/shell/app-shell.component').then(m => m.AppShellComponent),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'home' },
      {
        path: 'home',
        loadComponent: () => import('./features/home/home.page').then(m => m.HomePage)
      },
      {
        path: 'tickets',
        loadComponent: () =>
          import('./features/tickets/tickets-list.page').then(m => m.TicketsListPage)
      },
      {
        path: 'tickets/novo',
        loadComponent: () =>
          import('./features/tickets/ticket-create.page').then(m => m.TicketCreatePage)
      },
      {
        path: 'tickets/:id',
        loadComponent: () =>
          import('./features/tickets/ticket-detail.page').then(m => m.TicketDetailPage)
      },
      {
        path: 'admin/dlq',
        canActivate: [roleGuard('ADMIN')],
        loadComponent: () => import('./features/admin/dlq.page').then(m => m.DlqPage)
      }
    ]
  },
  { path: '**', redirectTo: '' }
];
