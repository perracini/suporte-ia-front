import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { ProblemDetail } from '../models/problem.model';

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const snackBar = inject(MatSnackBar);
  const auth = inject(AuthService);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401) {
        auth.logout();
        snackBar.open('Sessao expirada. Faca login novamente.', 'OK', { duration: 4000 });
      } else if (error.status === 403) {
        snackBar.open('Acesso negado para o seu perfil.', 'OK', { duration: 4000 });
      } else if (error.status === 0) {
        snackBar.open('Backend inacessivel em ' + req.url, 'OK', { duration: 5000 });
      } else {
        const problem = error.error as ProblemDetail | null;
        const title = problem?.title ?? 'Erro';
        const detail = problem?.detail ?? error.message;
        snackBar.open(`${title}: ${detail}`, 'OK', { duration: 6000 });
      }
      return throwError(() => error);
    })
  );
};
