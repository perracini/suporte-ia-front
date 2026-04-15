import { Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatTableModule } from '@angular/material/table';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { TicketsApi } from '../../core/api/tickets.api';
import {
  Priority,
  TicketFilter,
  TicketResponse,
  TicketStatus,
  TicketType
} from '../../core/models/ticket.model';

@Component({
  selector: 'app-tickets-list-page',
  standalone: true,
  imports: [
    DatePipe,
    ReactiveFormsModule,
    RouterLink,
    MatCardModule,
    MatTableModule,
    MatPaginatorModule,
    MatFormFieldModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    MatProgressBarModule,
    MatTooltipModule
  ],
  template: `
    <div class="page">
      <div class="page-header">
        <h1>Tickets</h1>
        <a mat-flat-button color="primary" routerLink="/tickets/novo">
          <mat-icon>add</mat-icon>
          Abrir ticket
        </a>
      </div>

      <mat-card class="filters-card">
        <form [formGroup]="filterForm" class="filters">
          <mat-form-field>
            <mat-label>Tipo</mat-label>
            <mat-select formControlName="type">
              <mat-option [value]="null">Todos</mat-option>
              @for (t of types; track t) {
                <mat-option [value]="t">{{ t }}</mat-option>
              }
            </mat-select>
          </mat-form-field>
          <mat-form-field>
            <mat-label>Status</mat-label>
            <mat-select formControlName="status">
              <mat-option [value]="null">Todos</mat-option>
              @for (s of statuses; track s) {
                <mat-option [value]="s">{{ s }}</mat-option>
              }
            </mat-select>
          </mat-form-field>
          <mat-form-field>
            <mat-label>Prioridade</mat-label>
            <mat-select formControlName="priority">
              <mat-option [value]="null">Todas</mat-option>
              @for (p of priorities; track p) {
                <mat-option [value]="p">{{ p }}</mat-option>
              }
            </mat-select>
          </mat-form-field>
          <button mat-stroked-button type="button" (click)="reset()">Limpar</button>
        </form>
      </mat-card>

      <mat-card>
        @if (loading()) {
          <mat-progress-bar mode="indeterminate"></mat-progress-bar>
        }
        <table mat-table [dataSource]="tickets()" class="tickets-table">
          <ng-container matColumnDef="title">
            <th mat-header-cell *matHeaderCellDef>Titulo</th>
            <td mat-cell *matCellDef="let t">
              <a [routerLink]="['/tickets', t.id]" class="title-link">{{ t.title }}</a>
            </td>
          </ng-container>
          <ng-container matColumnDef="type">
            <th mat-header-cell *matHeaderCellDef>Tipo</th>
            <td mat-cell *matCellDef="let t"><mat-chip>{{ t.type }}</mat-chip></td>
          </ng-container>
          <ng-container matColumnDef="status">
            <th mat-header-cell *matHeaderCellDef>Status</th>
            <td mat-cell *matCellDef="let t">
              <mat-chip [color]="statusColor(t.status)" [highlighted]="true">{{ t.status }}</mat-chip>
            </td>
          </ng-container>
          <ng-container matColumnDef="priority">
            <th mat-header-cell *matHeaderCellDef>Prioridade</th>
            <td mat-cell *matCellDef="let t">
              @if (t.priority) {
                <mat-chip [color]="priorityColor(t.priority)" [highlighted]="true">{{ t.priority }}</mat-chip>
              } @else {
                <span class="muted">—</span>
              }
            </td>
          </ng-container>
          <ng-container matColumnDef="ai">
            <th mat-header-cell *matHeaderCellDef>Triagem IA</th>
            <td mat-cell *matCellDef="let t">
              @if (t.aiAnalysis) {
                <mat-icon color="accent" matTooltip="Analisado pela IA">smart_toy</mat-icon>
              } @else {
                <mat-icon class="muted" matTooltip="Aguardando IA">hourglass_empty</mat-icon>
              }
            </td>
          </ng-container>
          <ng-container matColumnDef="updatedAt">
            <th mat-header-cell *matHeaderCellDef>Atualizado</th>
            <td mat-cell *matCellDef="let t">{{ t.updatedAt | date:'short' }}</td>
          </ng-container>
          <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
          <tr mat-row *matRowDef="let row; columns: displayedColumns"></tr>
        </table>

        @if (!loading() && tickets().length === 0) {
          <div class="empty">
            <mat-icon>inbox</mat-icon>
            <p>Nenhum ticket encontrado para este filtro.</p>
          </div>
        }

        <mat-paginator
          [length]="total()"
          [pageSize]="pageSize()"
          [pageIndex]="pageIndex()"
          [pageSizeOptions]="[5, 10, 20, 50]"
          (page)="onPage($event)"
        ></mat-paginator>
      </mat-card>
    </div>
  `,
  styles: [`
    .page { display: flex; flex-direction: column; gap: 16px; max-width: 1200px; margin: 0 auto; }
    .page-header { display: flex; justify-content: space-between; align-items: center; }
    .page-header h1 { margin: 0; font-size: 28px; font-weight: 500; }
    .filters-card { padding: 8px 16px; }
    .filters { display: flex; gap: 16px; flex-wrap: wrap; align-items: center; }
    .filters mat-form-field { min-width: 160px; }
    .tickets-table { width: 100%; }
    .title-link { color: #1976d2; font-weight: 500; text-decoration: none; }
    .title-link:hover { text-decoration: underline; }
    .muted { color: rgba(0,0,0,.4); }
    .empty { display: flex; flex-direction: column; align-items: center; padding: 40px; color: rgba(0,0,0,.5); }
    .empty mat-icon { font-size: 56px; width: 56px; height: 56px; }
  `]
})
export class TicketsListPage {
  private readonly api = inject(TicketsApi);
  private readonly fb = inject(FormBuilder);

  readonly types: TicketType[] = ['BUG', 'FEATURE', 'QUESTION'];
  readonly statuses: TicketStatus[] = ['OPEN', 'IN_TRIAGE', 'IN_PROGRESS', 'WAITING_CUSTOMER', 'RESOLVED', 'CLOSED'];
  readonly priorities: Priority[] = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
  readonly displayedColumns = ['title', 'type', 'status', 'priority', 'ai', 'updatedAt'];

  readonly filterForm = this.fb.nonNullable.group({
    type: [null as TicketType | null],
    status: [null as TicketStatus | null],
    priority: [null as Priority | null]
  });

  readonly loading = signal(false);
  readonly tickets = signal<TicketResponse[]>([]);
  readonly total = signal(0);
  readonly pageIndex = signal(0);
  readonly pageSize = signal(10);

  constructor() {
    this.load();
    this.filterForm.valueChanges.subscribe(() => {
      this.pageIndex.set(0);
      this.load();
    });
  }

  onPage(evt: PageEvent): void {
    this.pageIndex.set(evt.pageIndex);
    this.pageSize.set(evt.pageSize);
    this.load();
  }

  reset(): void {
    this.filterForm.reset({ type: null, status: null, priority: null });
  }

  private load(): void {
    this.loading.set(true);
    const raw = this.filterForm.getRawValue();
    const filter: TicketFilter = {
      type: raw.type ?? undefined,
      status: raw.status ?? undefined,
      priority: raw.priority ?? undefined
    };
    this.api.list(filter, this.pageIndex(), this.pageSize()).subscribe({
      next: page => {
        this.tickets.set(page.content);
        this.total.set(page.totalElements);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  statusColor(status: string): 'primary' | 'accent' | 'warn' | undefined {
    switch (status) {
      case 'OPEN':
      case 'IN_TRIAGE':
        return 'primary';
      case 'IN_PROGRESS':
      case 'WAITING_CUSTOMER':
        return 'accent';
      default:
        return undefined;
    }
  }

  priorityColor(priority: string): 'primary' | 'accent' | 'warn' | undefined {
    switch (priority) {
      case 'MEDIUM': return 'primary';
      case 'HIGH': return 'accent';
      case 'CRITICAL': return 'warn';
      default: return undefined;
    }
  }
}
