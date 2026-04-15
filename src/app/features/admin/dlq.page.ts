import { Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatDividerModule } from '@angular/material/divider';
import { AdminApi } from '../../core/api/admin.api';
import { DlqEntryResponse } from '../../core/models/dlq.model';

@Component({
  selector: 'app-dlq-page',
  standalone: true,
  imports: [
    DatePipe,
    RouterLink,
    MatCardModule,
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    MatProgressBarModule,
    MatExpansionModule,
    MatDividerModule
  ],
  template: `
    <div class="page">
      <div class="hdr">
        <h1><mat-icon color="warn">report_problem</mat-icon> Dead Letter Queue</h1>
        <div class="actions">
          <button mat-stroked-button (click)="refresh()" [disabled]="loading()">
            <mat-icon>refresh</mat-icon> Atualizar
          </button>
          <button mat-flat-button color="primary" (click)="replay()" [disabled]="loading() || entries().length === 0">
            <mat-icon>replay</mat-icon> Reprocessar fila ({{ entries().length }})
          </button>
        </div>
      </div>

      <mat-expansion-panel class="explainer">
        <mat-expansion-panel-header>
          <mat-panel-title>
            <mat-icon color="primary">info</mat-icon>
            Como o pipeline de triagem chega aqui?
          </mat-panel-title>
        </mat-expansion-panel-header>
        <div class="flow">
          <ol>
            <li><strong>Criacao do ticket</strong> → <code>POST /api/v1/tickets/bugs</code> persiste no Postgres e publica <code>TicketCreatedEvent</code> no topico <code>ticket.created</code>.</li>
            <li><strong>Consumer Kafka</strong> (<code>TicketTriageConsumer</code>) pega o evento e chama a IA Llama via Ollama para gerar categoria, prioridade e rascunho de resposta.</li>
            <li><strong>Retry exponencial</strong>: se a chamada falha (Ollama fora, rate limit, JSON quebrado), o <code>DefaultErrorHandler</code> re-tenta 4x com backoff 1s → 2s → 4s → 8s.</li>
            <li><strong>DLQ</strong>: esgotadas as tentativas, o evento vai pro topico <code>ticket.created.DLT</code>, onde um segundo listener (<code>TicketTriageDlqListener</code>) aplica <em>fallback polimorfico</em> (cada subtipo de Ticket define sua propria prioridade default) e enfileira em memoria aguardando replay manual.</li>
            <li><strong>Voce esta aqui</strong>: esta tela lista os eventos dessa fila in-memory enriquecidos com o titulo do ticket e permite reprocessar todos via <code>POST /api/v1/admin/dlq/replay</code>, que republica cada evento no topico principal.</li>
          </ol>
          <p class="why">
            <strong>Por que em memoria?</strong> E um portfolio, nao producao — a fila in-memory demonstra o padrao sem dependencia de storage externo. Em producao, a DLQ real do Kafka e persistida pelo proprio broker, e o replay pode ser automatizado via scheduler ou disparado por alerta (ex.: Ollama volta, cron roda replay).
          </p>
        </div>
      </mat-expansion-panel>

      <mat-card>
        @if (loading()) {
          <mat-progress-bar mode="indeterminate"></mat-progress-bar>
        }
        @if (!loading() && entries().length === 0) {
          <div class="empty">
            <mat-icon>check_circle</mat-icon>
            <p>Nenhum evento pendente na DLQ — pipeline saudavel.</p>
          </div>
        } @else {
          <table mat-table [dataSource]="entries()" class="dlq-table">
            <ng-container matColumnDef="title">
              <th mat-header-cell *matHeaderCellDef>Ticket</th>
              <td mat-cell *matCellDef="let e">
                @if (e.title) {
                  <a [routerLink]="['/tickets', e.ticketId]" class="link">{{ e.title }}</a>
                } @else {
                  <span class="muted">#{{ e.ticketId.slice(0,8) }} (titulo nao encontrado)</span>
                }
              </td>
            </ng-container>
            <ng-container matColumnDef="type">
              <th mat-header-cell *matHeaderCellDef>Tipo</th>
              <td mat-cell *matCellDef="let e"><mat-chip>{{ e.ticketType }}</mat-chip></td>
            </ng-container>
            <ng-container matColumnDef="createdBy">
              <th mat-header-cell *matHeaderCellDef>Autor</th>
              <td mat-cell *matCellDef="let e"><code>{{ e.createdBy.slice(0,8) }}</code></td>
            </ng-container>
            <ng-container matColumnDef="enqueuedAt">
              <th mat-header-cell *matHeaderCellDef>Na fila desde</th>
              <td mat-cell *matCellDef="let e">{{ e.enqueuedAt | date:'medium' }}</td>
            </ng-container>
            <tr mat-header-row *matHeaderRowDef="cols"></tr>
            <tr mat-row *matRowDef="let row; columns: cols"></tr>
          </table>
        }
      </mat-card>
    </div>
  `,
  styles: [`
    .page { display: flex; flex-direction: column; gap: 16px; max-width: 1100px; margin: 0 auto; }
    .hdr { display: flex; justify-content: space-between; align-items: center; }
    .hdr h1 { display: flex; align-items: center; gap: 12px; margin: 0; font-size: 26px; font-weight: 500; }
    .hdr h1 mat-icon { font-size: 32px; width: 32px; height: 32px; }
    .actions { display: flex; gap: 12px; }

    .explainer { background: #fffbe6; border-left: 4px solid #ffca28; }
    .explainer .flow ol { margin: 0; padding-left: 24px; line-height: 1.6; }
    .explainer .flow li { margin-bottom: 8px; }
    .explainer .flow code { background: #f5f5f5; padding: 2px 6px; border-radius: 3px; font-size: 12px; }
    .explainer .why { margin-top: 16px; padding: 12px; background: #fff; border-radius: 4px; color: rgba(0,0,0,.7); }

    .dlq-table { width: 100%; }
    .link { color: #1976d2; font-weight: 500; text-decoration: none; }
    .link:hover { text-decoration: underline; }
    .muted { color: rgba(0,0,0,.5); font-family: monospace; }

    .empty { display: flex; flex-direction: column; align-items: center; padding: 40px; color: rgba(0,0,0,.5); }
    .empty mat-icon { font-size: 56px; width: 56px; height: 56px; color: #4caf50; }
  `]
})
export class DlqPage {
  private readonly api = inject(AdminApi);
  private readonly snackBar = inject(MatSnackBar);

  readonly cols = ['title', 'type', 'createdBy', 'enqueuedAt'];
  readonly loading = signal(true);
  readonly entries = signal<DlqEntryResponse[]>([]);

  constructor() {
    this.refresh();
  }

  refresh(): void {
    this.loading.set(true);
    this.api.listDlq().subscribe({
      next: list => {
        this.entries.set(list);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  replay(): void {
    this.loading.set(true);
    this.api.replayDlq().subscribe({
      next: res => {
        this.snackBar.open(`${res.replayed} evento(s) reenviado(s) ao topico ticket.created`, 'OK', { duration: 4000 });
        this.refresh();
      },
      error: () => this.loading.set(false)
    });
  }
}
