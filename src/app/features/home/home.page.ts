import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatDividerModule } from '@angular/material/divider';
import { AuthService } from '../../core/auth/auth.service';
import { TicketsApi } from '../../core/api/tickets.api';
import { TicketResponse } from '../../core/models/ticket.model';

@Component({
  selector: 'app-home-page',
  standalone: true,
  imports: [
    RouterLink,
    DatePipe,
    MatCardModule,
    MatIconModule,
    MatButtonModule,
    MatChipsModule,
    MatDividerModule
  ],
  template: `
    <div class="home">
      <section class="hero">
        <h1>Bem-vindo, {{ auth.username() }}</h1>
        <p class="role-hint">
          Perfil:
          <mat-chip-set>
            <mat-chip [highlighted]="true" [color]="roleColor()">{{ auth.role() }}</mat-chip>
          </mat-chip-set>
        </p>
      </section>

      <section class="metrics">
        <mat-card class="metric">
          <mat-card-content>
            <div class="metric-icon"><mat-icon color="primary">pending_actions</mat-icon></div>
            <div>
              <div class="metric-value">{{ openCount() }}</div>
              <div class="metric-label">Tickets abertos</div>
            </div>
          </mat-card-content>
        </mat-card>
        <mat-card class="metric">
          <mat-card-content>
            <div class="metric-icon"><mat-icon color="warn">priority_high</mat-icon></div>
            <div>
              <div class="metric-value">{{ highCount() }}</div>
              <div class="metric-label">Prioridade HIGH/CRITICAL</div>
            </div>
          </mat-card-content>
        </mat-card>
        <mat-card class="metric">
          <mat-card-content>
            <div class="metric-icon"><mat-icon>psychology</mat-icon></div>
            <div>
              <div class="metric-value">{{ triagedCount() }}</div>
              <div class="metric-label">Com triagem IA</div>
            </div>
          </mat-card-content>
        </mat-card>
      </section>

      <section class="recent">
        <div class="recent-header">
          <h2>Tickets recentes</h2>
          <a mat-button color="primary" routerLink="/tickets">Ver todos</a>
        </div>
        <mat-card>
          @if (loading()) {
            <mat-card-content><p>Carregando...</p></mat-card-content>
          } @else if (recent().length === 0) {
            <mat-card-content><p>Nenhum ticket ainda. <a routerLink="/tickets/novo">Crie o primeiro</a>.</p></mat-card-content>
          } @else {
            @for (t of recent(); track t.id) {
              <div class="recent-row">
                <div class="row-main">
                  <a [routerLink]="['/tickets', t.id]" class="row-title">{{ t.title }}</a>
                  <div class="row-meta">
                    <mat-chip>{{ t.type }}</mat-chip>
                    <mat-chip [color]="statusColor(t.status)" [highlighted]="true">{{ t.status }}</mat-chip>
                    @if (t.priority) {
                      <mat-chip [color]="priorityColor(t.priority)" [highlighted]="true">{{ t.priority }}</mat-chip>
                    }
                    @if (t.aiAnalysis) {
                      <mat-chip color="accent" [highlighted]="true">IA</mat-chip>
                    }
                  </div>
                </div>
                <div class="row-date">{{ t.updatedAt | date:'short' }}</div>
              </div>
              <mat-divider></mat-divider>
            }
          }
        </mat-card>
      </section>
    </div>
  `,
  styles: [`
    .home { display: flex; flex-direction: column; gap: 24px; max-width: 1100px; margin: 0 auto; }
    h1 { margin: 0 0 8px; font-size: 28px; font-weight: 500; }
    .role-hint { color: rgba(0,0,0,.6); display: flex; align-items: center; gap: 8px; margin: 0; }
    .metrics { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 16px; }
    .metric mat-card-content { display: flex; gap: 16px; align-items: center; padding: 8px 0; }
    .metric-icon mat-icon { font-size: 40px; width: 40px; height: 40px; }
    .metric-value { font-size: 28px; font-weight: 500; }
    .metric-label { color: rgba(0,0,0,.6); font-size: 13px; }
    .recent-header { display: flex; justify-content: space-between; align-items: center; }
    .recent-header h2 { margin: 0; font-size: 20px; font-weight: 500; }
    .recent-row { display: flex; justify-content: space-between; align-items: center; padding: 12px 16px; gap: 16px; }
    .row-main { display: flex; flex-direction: column; gap: 6px; flex: 1; }
    .row-title { font-weight: 500; color: #1976d2; text-decoration: none; }
    .row-title:hover { text-decoration: underline; }
    .row-meta { display: flex; gap: 6px; flex-wrap: wrap; }
    .row-date { color: rgba(0,0,0,.6); font-size: 12px; white-space: nowrap; }
  `]
})
export class HomePage {
  readonly auth = inject(AuthService);
  private readonly api = inject(TicketsApi);

  readonly loading = signal(true);
  readonly recent = signal<TicketResponse[]>([]);
  readonly openCount = signal(0);
  readonly highCount = signal(0);
  readonly triagedCount = signal(0);

  constructor() {
    this.api.list({}, 0, 10).subscribe({
      next: page => {
        this.recent.set(page.content);
        this.openCount.set(
          page.content.filter(t => t.status === 'OPEN' || t.status === 'IN_TRIAGE' || t.status === 'IN_PROGRESS').length
        );
        this.highCount.set(
          page.content.filter(t => t.priority === 'HIGH' || t.priority === 'CRITICAL').length
        );
        this.triagedCount.set(page.content.filter(t => t.aiAnalysis !== null).length);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  roleColor(): 'primary' | 'accent' | 'warn' {
    const r = this.auth.role();
    if (r === 'ADMIN') return 'warn';
    if (r === 'AGENT') return 'accent';
    return 'primary';
  }

  statusColor(status: string): 'primary' | 'accent' | 'warn' | undefined {
    switch (status) {
      case 'OPEN':
      case 'IN_TRIAGE':
        return 'primary';
      case 'IN_PROGRESS':
      case 'WAITING_CUSTOMER':
        return 'accent';
      case 'RESOLVED':
      case 'CLOSED':
        return undefined;
      default:
        return undefined;
    }
  }

  priorityColor(priority: string): 'primary' | 'accent' | 'warn' | undefined {
    switch (priority) {
      case 'LOW':
        return undefined;
      case 'MEDIUM':
        return 'primary';
      case 'HIGH':
        return 'accent';
      case 'CRITICAL':
        return 'warn';
      default:
        return undefined;
    }
  }
}
