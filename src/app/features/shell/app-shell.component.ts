import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatListModule } from '@angular/material/list';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatMenuModule } from '@angular/material/menu';
import { MatDividerModule } from '@angular/material/divider';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    MatToolbarModule,
    MatSidenavModule,
    MatListModule,
    MatIconModule,
    MatButtonModule,
    MatMenuModule,
    MatDividerModule
  ],
  template: `
    <mat-sidenav-container class="shell">
      <mat-sidenav mode="side" opened class="sidenav">
        <div class="brand">
          <mat-icon color="primary">support_agent</mat-icon>
          <span>Suporte IA</span>
        </div>
        <mat-divider></mat-divider>
        <mat-nav-list>
          <a mat-list-item routerLink="/home" routerLinkActive="active">
            <mat-icon matListItemIcon>dashboard</mat-icon>
            <span matListItemTitle>Inicio</span>
          </a>
          <a mat-list-item routerLink="/tickets" routerLinkActive="active">
            <mat-icon matListItemIcon>confirmation_number</mat-icon>
            <span matListItemTitle>Tickets</span>
          </a>
          <a mat-list-item routerLink="/tickets/novo" routerLinkActive="active">
            <mat-icon matListItemIcon>add_circle</mat-icon>
            <span matListItemTitle>Abrir ticket</span>
          </a>
          @if (auth.hasRole('ADMIN')) {
            <mat-divider></mat-divider>
            <a mat-list-item routerLink="/admin/dlq" routerLinkActive="active">
              <mat-icon matListItemIcon>report_problem</mat-icon>
              <span matListItemTitle>DLQ</span>
            </a>
          }
        </mat-nav-list>
      </mat-sidenav>

      <mat-sidenav-content>
        <mat-toolbar color="primary" class="top-bar">
          <span class="page-title">Plataforma de suporte</span>
          <span class="spacer"></span>
          @if (auth.username(); as username) {
            <button mat-button [matMenuTriggerFor]="userMenu">
              <mat-icon>account_circle</mat-icon>
              {{ username }} · {{ auth.role() }}
            </button>
            <mat-menu #userMenu="matMenu">
              <button mat-menu-item (click)="auth.logout()">
                <mat-icon>logout</mat-icon>
                <span>Sair</span>
              </button>
            </mat-menu>
          }
        </mat-toolbar>
        <main class="content">
          <router-outlet></router-outlet>
        </main>
      </mat-sidenav-content>
    </mat-sidenav-container>
  `,
  styles: [`
    :host, .shell { display: block; height: 100vh; }
    .sidenav { width: 240px; border-right: 1px solid rgba(0,0,0,.08); background: #fafafa; }
    .brand {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 20px 16px;
      font-size: 18px;
      font-weight: 500;
    }
    .top-bar { position: sticky; top: 0; z-index: 2; }
    .page-title { font-weight: 500; }
    .spacer { flex: 1 1 auto; }
    .content { padding: 24px; background: #f5f7fa; min-height: calc(100vh - 64px); }
    .active { background: rgba(25, 118, 210, .08); }
  `]
})
export class AppShellComponent {
  readonly auth = inject(AuthService);
}
