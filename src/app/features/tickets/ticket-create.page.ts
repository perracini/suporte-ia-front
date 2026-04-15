import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { TicketsApi } from '../../core/api/tickets.api';
import {
  QuestionCategory,
  Severity,
  TicketType
} from '../../core/models/ticket.model';

@Component({
  selector: 'app-ticket-create-page',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatButtonToggleModule,
    MatProgressSpinnerModule
  ],
  template: `
    <div class="page">
      <mat-card>
        <mat-card-header>
          <mat-icon class="hdr-icon" color="primary">add_circle</mat-icon>
          <mat-card-title>Abrir novo ticket</mat-card-title>
          <mat-card-subtitle>Escolha o tipo — o formulario se adapta</mat-card-subtitle>
        </mat-card-header>
        <mat-card-content>
          <mat-button-toggle-group [value]="type()" (change)="onTypeChange($event.value)">
            <mat-button-toggle value="BUG">
              <mat-icon>bug_report</mat-icon> Bug
            </mat-button-toggle>
            <mat-button-toggle value="FEATURE">
              <mat-icon>lightbulb</mat-icon> Feature
            </mat-button-toggle>
            <mat-button-toggle value="QUESTION">
              <mat-icon>help</mat-icon> Pergunta
            </mat-button-toggle>
          </mat-button-toggle-group>

          <form [formGroup]="common" class="form">
            <mat-form-field>
              <mat-label>Titulo</mat-label>
              <input matInput formControlName="title" maxlength="120" />
              @if (common.controls.title.hasError('minlength')) {
                <mat-error>Minimo 5 caracteres</mat-error>
              }
            </mat-form-field>
            <mat-form-field>
              <mat-label>Descricao</mat-label>
              <textarea matInput formControlName="description" rows="5" maxlength="2000"></textarea>
              @if (common.controls.description.hasError('minlength')) {
                <mat-error>Minimo 10 caracteres</mat-error>
              }
            </mat-form-field>
          </form>

          @switch (type()) {
            @case ('BUG') {
              <form [formGroup]="bugForm" class="form">
                <mat-form-field>
                  <mat-label>Severidade</mat-label>
                  <mat-select formControlName="severity">
                    @for (s of severities; track s) {
                      <mat-option [value]="s">{{ s }}</mat-option>
                    }
                  </mat-select>
                </mat-form-field>
                <mat-form-field>
                  <mat-label>Versao afetada</mat-label>
                  <input matInput formControlName="affectedVersion" maxlength="40" />
                </mat-form-field>
                <mat-form-field class="full">
                  <mat-label>Passos para reproduzir</mat-label>
                  <textarea matInput formControlName="stepsToReproduce" rows="3" maxlength="2000"></textarea>
                </mat-form-field>
              </form>
            }
            @case ('FEATURE') {
              <form [formGroup]="featureForm" class="form">
                <mat-form-field class="full">
                  <mat-label>Valor de negocio</mat-label>
                  <textarea matInput formControlName="businessValue" rows="3" maxlength="2000"></textarea>
                </mat-form-field>
                <mat-form-field>
                  <mat-label>Versao alvo</mat-label>
                  <input matInput formControlName="targetVersion" maxlength="40" />
                </mat-form-field>
              </form>
            }
            @case ('QUESTION') {
              <form [formGroup]="questionForm" class="form">
                <mat-form-field>
                  <mat-label>Categoria</mat-label>
                  <mat-select formControlName="category">
                    @for (c of categories; track c) {
                      <mat-option [value]="c">{{ c }}</mat-option>
                    }
                  </mat-select>
                </mat-form-field>
              </form>
            }
          }
        </mat-card-content>
        <mat-card-actions align="end">
          <button mat-flat-button color="primary" (click)="submit()" [disabled]="!isValid() || loading()">
            @if (loading()) {
              <mat-spinner diameter="20"></mat-spinner>
            } @else {
              Criar ticket
            }
          </button>
        </mat-card-actions>
      </mat-card>
    </div>
  `,
  styles: [`
    .page { max-width: 780px; margin: 0 auto; }
    .hdr-icon { font-size: 32px; width: 32px; height: 32px; margin-right: 12px; }
    mat-button-toggle-group { margin: 16px 0; }
    .form {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 16px;
      margin-top: 16px;
    }
    .form .full, .form mat-form-field:has(textarea) { grid-column: span 2; }
  `]
})
export class TicketCreatePage {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(TicketsApi);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);

  readonly severities: Severity[] = ['TRIVIAL', 'MINOR', 'MAJOR', 'BLOCKER'];
  readonly categories: QuestionCategory[] = ['BILLING', 'USAGE', 'ACCOUNT', 'OTHER'];

  readonly type = signal<TicketType>('BUG');
  readonly loading = signal(false);

  readonly common = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(120)]],
    description: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(2000)]]
  });

  readonly bugForm = this.fb.nonNullable.group({
    severity: ['MAJOR' as Severity, Validators.required],
    affectedVersion: [''],
    stepsToReproduce: ['']
  });

  readonly featureForm = this.fb.nonNullable.group({
    businessValue: [''],
    targetVersion: ['']
  });

  readonly questionForm = this.fb.nonNullable.group({
    category: ['OTHER' as QuestionCategory, Validators.required]
  });

  readonly isValid = computed(() => {
    if (this.common.invalid) return false;
    switch (this.type()) {
      case 'BUG': return this.bugForm.valid;
      case 'FEATURE': return this.featureForm.valid;
      case 'QUESTION': return this.questionForm.valid;
    }
  });

  onTypeChange(value: TicketType): void {
    this.type.set(value);
  }

  submit(): void {
    if (!this.isValid()) return;
    this.loading.set(true);
    const base = this.common.getRawValue();

    const done = (id: string) => {
      this.loading.set(false);
      this.snackBar.open('Ticket criado — triagem IA iniciada', 'OK', { duration: 3500 });
      this.router.navigate(['/tickets', id]);
    };
    const fail = () => this.loading.set(false);

    switch (this.type()) {
      case 'BUG': {
        const bug = this.bugForm.getRawValue();
        this.api.createBug({ ...base, ...bug }).subscribe({ next: t => done(t.id), error: fail });
        break;
      }
      case 'FEATURE': {
        const f = this.featureForm.getRawValue();
        this.api.createFeature({ ...base, ...f }).subscribe({ next: t => done(t.id), error: fail });
        break;
      }
      case 'QUESTION': {
        const q = this.questionForm.getRawValue();
        this.api.createQuestion({ ...base, ...q }).subscribe({ next: t => done(t.id), error: fail });
        break;
      }
    }
  }
}
