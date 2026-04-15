import { Component, DestroyRef, Input, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe, DecimalPipe, NgClass } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Subscription, interval, switchMap, takeWhile } from 'rxjs';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { TicketsApi } from '../../core/api/tickets.api';
import { CommentsApi } from '../../core/api/comments.api';
import { AuthService } from '../../core/auth/auth.service';
import { TicketResponse, TicketStatus } from '../../core/models/ticket.model';
import { CommentResponse } from '../../core/models/comment.model';

@Component({
  selector: 'app-ticket-detail-page',
  standalone: true,
  imports: [
    DatePipe,
    DecimalPipe,
    NgClass,
    ReactiveFormsModule,
    RouterLink,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    MatDividerModule,
    MatFormFieldModule,
    MatInputModule,
    MatCheckboxModule,
    MatSelectModule,
    MatProgressBarModule,
    MatProgressSpinnerModule,
    MatTooltipModule
  ],
  template: `
    <div class="page">
      <a mat-button routerLink="/tickets"><mat-icon>arrow_back</mat-icon> Voltar</a>

      @if (loading() && !ticket()) {
        <mat-progress-bar mode="indeterminate"></mat-progress-bar>
      }

      @if (ticket(); as t) {
        <mat-card class="main">
          <mat-card-header>
            <mat-card-title>
              <mat-icon class="type-icon" [class.bug]="t.type === 'BUG'" [class.feature]="t.type === 'FEATURE'" [class.question]="t.type === 'QUESTION'">
                {{ iconFor(t.type) }}
              </mat-icon>
              {{ t.title }}
            </mat-card-title>
            <mat-card-subtitle>#{{ t.id.slice(0,8) }} · criado em {{ t.createdAt | date:'medium' }}</mat-card-subtitle>
          </mat-card-header>
          <mat-card-content>
            <div class="chips">
              <mat-chip>{{ t.type }}</mat-chip>
              <mat-chip [color]="statusColor(t.status)" [highlighted]="true">{{ t.status }}</mat-chip>
              @if (t.priority) {
                <mat-chip [color]="priorityColor(t.priority)" [highlighted]="true">{{ t.priority }}</mat-chip>
              } @else {
                <mat-chip color="primary" [highlighted]="true" matTooltip="Aguardando triagem IA">
                  <mat-icon>hourglass_empty</mat-icon> Triagem...
                </mat-chip>
              }
            </div>

            <p class="description">{{ t.description }}</p>

            @if (canActAsAgent()) {
              <div class="agent-actions">
                @if (!t.assignedTo) {
                  <button mat-stroked-button color="primary" (click)="assume()">
                    <mat-icon>assignment_ind</mat-icon> Assumir ticket
                  </button>
                }
                <mat-form-field>
                  <mat-label>Atualizar status</mat-label>
                  <mat-select [value]="t.status" (selectionChange)="updateStatus($event.value)">
                    @for (s of statuses; track s) {
                      <mat-option [value]="s">{{ s }}</mat-option>
                    }
                  </mat-select>
                </mat-form-field>
              </div>
            }
          </mat-card-content>
        </mat-card>

        <mat-card class="ai-card" [ngClass]="{ 'ai-ready': !!t.aiAnalysis }">
          <mat-card-header>
            <mat-icon class="ai-icon" color="accent">smart_toy</mat-icon>
            <mat-card-title>Triagem da IA</mat-card-title>
            <mat-card-subtitle>
              @if (t.aiAnalysis) {
                {{ t.aiAnalysis.modelName }}
                @if (t.aiAnalysis.fallback) {
                  · <strong>fallback polimorfico</strong>
                }
              } @else {
                Aguardando processamento assincrono do consumidor Kafka
              }
            </mat-card-subtitle>
          </mat-card-header>
          <mat-card-content>
            @if (t.aiAnalysis; as ai) {
              <div class="ai-grid">
                <div>
                  <div class="field-label">Categoria sugerida</div>
                  <div class="field-value">{{ ai.suggestedCategory }}</div>
                </div>
                <div>
                  <div class="field-label">Prioridade sugerida</div>
                  <mat-chip [color]="priorityColor(ai.suggestedPriority)" [highlighted]="true">
                    {{ ai.suggestedPriority }}
                  </mat-chip>
                </div>
                <div>
                  <div class="field-label">Confianca</div>
                  <div class="field-value">{{ ai.confidence | number:'1.2-2' }}</div>
                </div>
                <div>
                  <div class="field-label">Gerado em</div>
                  <div class="field-value">{{ ai.createdAt | date:'medium' }}</div>
                </div>
              </div>
              <mat-divider></mat-divider>
              <div class="draft">
                <div class="field-label">Rascunho de resposta</div>
                <p>{{ ai.draftReply }}</p>
              </div>
            } @else {
              <div class="polling">
                <mat-spinner diameter="32"></mat-spinner>
                <span>Consultando a IA (polling a cada 3s)...</span>
              </div>
            }
          </mat-card-content>
        </mat-card>

        <mat-card class="comments-card">
          <mat-card-header>
            <mat-icon color="primary">forum</mat-icon>
            <mat-card-title>Comentarios</mat-card-title>
          </mat-card-header>
          <mat-card-content>
            @if (comments().length === 0) {
              <p class="muted">Nenhum comentario ainda.</p>
            }
            @for (c of comments(); track c.id) {
              <div class="comment" [class.internal]="c.internal">
                <div class="comment-header">
                  <strong>{{ c.authorUsername }}</strong>
                  @if (c.internal) {
                    <mat-chip color="warn" [highlighted]="true">interno</mat-chip>
                  }
                  <span class="comment-date">{{ c.createdAt | date:'medium' }}</span>
                </div>
                <div class="comment-body">{{ c.body }}</div>
              </div>
              <mat-divider></mat-divider>
            }
            <form [formGroup]="commentForm" class="comment-form" (ngSubmit)="addComment()">
              <mat-form-field class="full">
                <mat-label>Novo comentario</mat-label>
                <textarea matInput formControlName="body" rows="3" maxlength="2000"></textarea>
              </mat-form-field>
              @if (canActAsAgent()) {
                <mat-checkbox formControlName="internal">Comentario interno (somente AGENT/ADMIN)</mat-checkbox>
              }
              <button mat-flat-button color="primary" type="submit" [disabled]="commentForm.invalid || commentLoading()">
                Enviar
              </button>
            </form>
          </mat-card-content>
        </mat-card>
      }
    </div>
  `,
  styles: [`
    .page { display: flex; flex-direction: column; gap: 16px; max-width: 960px; margin: 0 auto; }
    .main mat-card-title { display: flex; align-items: center; gap: 12px; font-size: 22px; }
    .type-icon.bug { color: #d32f2f; }
    .type-icon.feature { color: #fbc02d; }
    .type-icon.question { color: #1976d2; }
    .chips { display: flex; gap: 8px; margin: 12px 0; flex-wrap: wrap; }
    .description { white-space: pre-wrap; margin-top: 8px; line-height: 1.5; }
    .agent-actions { display: flex; align-items: center; gap: 16px; margin-top: 16px; flex-wrap: wrap; }

    .ai-card { border-left: 4px solid #90caf9; }
    .ai-card.ai-ready { border-left-color: #4caf50; }
    .ai-icon { margin-right: 12px; }
    .ai-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 16px; margin-bottom: 16px; }
    .field-label { font-size: 12px; color: rgba(0,0,0,.6); margin-bottom: 4px; }
    .field-value { font-weight: 500; }
    .draft { margin-top: 16px; }
    .draft p { background: #f8f9fa; padding: 12px; border-radius: 4px; white-space: pre-wrap; }
    .polling { display: flex; align-items: center; gap: 16px; padding: 16px 0; color: rgba(0,0,0,.6); }

    .comment { padding: 12px 0; }
    .comment.internal { background: rgba(255, 193, 7, .05); padding: 12px; border-radius: 4px; }
    .comment-header { display: flex; align-items: center; gap: 8px; margin-bottom: 4px; }
    .comment-date { color: rgba(0,0,0,.5); font-size: 12px; margin-left: auto; }
    .comment-body { white-space: pre-wrap; }
    .comment-form { display: flex; flex-direction: column; gap: 12px; margin-top: 16px; }
    .full { width: 100%; }
    .muted { color: rgba(0,0,0,.5); }
  `]
})
export class TicketDetailPage implements OnInit, OnDestroy {
  @Input() id!: string;

  private readonly api = inject(TicketsApi);
  private readonly commentsApi = inject(CommentsApi);
  private readonly auth = inject(AuthService);
  private readonly fb = inject(FormBuilder);
  private readonly snackBar = inject(MatSnackBar);
  private readonly destroyRef = inject(DestroyRef);

  readonly statuses: TicketStatus[] = ['OPEN', 'IN_TRIAGE', 'IN_PROGRESS', 'WAITING_CUSTOMER', 'RESOLVED', 'CLOSED'];

  readonly loading = signal(true);
  readonly ticket = signal<TicketResponse | null>(null);
  readonly comments = signal<CommentResponse[]>([]);
  readonly commentLoading = signal(false);

  readonly canActAsAgent = computed(() => this.auth.hasRole('AGENT', 'ADMIN'));

  readonly commentForm = this.fb.nonNullable.group({
    body: ['', [Validators.required, Validators.minLength(1), Validators.maxLength(2000)]],
    internal: [false]
  });

  private pollSub?: Subscription;

  ngOnInit(): void {
    this.load();
  }

  ngOnDestroy(): void {
    this.pollSub?.unsubscribe();
  }

  private load(): void {
    this.api.get(this.id).subscribe({
      next: t => {
        this.ticket.set(t);
        this.loading.set(false);
        if (!t.aiAnalysis) this.startPolling();
      },
      error: () => this.loading.set(false)
    });
    this.commentsApi.list(this.id).subscribe({
      next: page => this.comments.set(page.content)
    });
  }

  private startPolling(): void {
    this.pollSub?.unsubscribe();
    this.pollSub = interval(3000).pipe(
      switchMap(() => this.api.get(this.id)),
      takeWhile(t => !t.aiAnalysis, true),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: t => this.ticket.set(t)
    });
  }

  assume(): void {
    this.api.assume(this.id).subscribe({ next: t => this.ticket.set(t) });
  }

  updateStatus(status: TicketStatus): void {
    this.api.updateStatus(this.id, { status }).subscribe({
      next: t => {
        this.ticket.set(t);
        this.snackBar.open(`Status atualizado para ${status}`, 'OK', { duration: 2500 });
      }
    });
  }

  addComment(): void {
    if (this.commentForm.invalid) return;
    this.commentLoading.set(true);
    const req = this.commentForm.getRawValue();
    this.commentsApi.create(this.id, req).subscribe({
      next: c => {
        this.comments.update(list => [...list, c]);
        this.commentForm.reset({ body: '', internal: false });
        this.commentLoading.set(false);
      },
      error: () => this.commentLoading.set(false)
    });
  }

  iconFor(type: string): string {
    switch (type) {
      case 'BUG': return 'bug_report';
      case 'FEATURE': return 'lightbulb';
      case 'QUESTION': return 'help';
      default: return 'confirmation_number';
    }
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
