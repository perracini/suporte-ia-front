import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../auth/auth.service';

export const jwtInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const token = auth.token();
  if (!token) {
    return next(req);
  }
  const authorized = req.clone({
    setHeaders: { Authorization: `Bearer ${token}` }
  });
  return next(authorized);
};
