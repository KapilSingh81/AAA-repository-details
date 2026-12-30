import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { CookieService } from 'ngx-cookie-service';
import { catchError, switchMap, throwError } from 'rxjs';
import { enviornment } from '../../../../../enviornment/enviornment';
import { API_CONSTANT } from '../../CONSTANT/API_CONSTANT';
import { AuthService } from '../auth-service/auth-service';

const AUTH_ENDPOINTS = [API_CONSTANT.login, API_CONSTANT.refreshToken, API_CONSTANT.logout];

const toUrl = (url: string) => new URL(url, window.location.origin);

const withToken = (req: HttpRequest<unknown>, token: string) =>
  req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });

export const HttpInterceptorService: HttpInterceptorFn = (req, next) => {
  const url = toUrl(req.url);

  // Token sirf hamari API ko jaye, kisi bahar ke URL ko nahi
  if (url.origin !== toUrl(enviornment.baseUrl).origin) {
    return next(req);
  }

  const authService = inject(AuthService);
  const token = inject(CookieService).get('aaa-token');
  const isAuthEndpoint = AUTH_ENDPOINTS.some((path) => url.pathname.endsWith(`/${path}`));

  return next(token ? withToken(req, token) : req).pipe(
    catchError((error: HttpErrorResponse) => {
      const isInvalidToken = error.error?.errors?.some?.((e: any) =>
        ['InvalidTokenError', 'UnauthorizedError', 'TokenExpiredError'].includes(e.type),
      );
      // 403 = "permission nahi hai", session theek hai. Sirf bina token wali 403 login ka issue hai.
      const needsLogin =
        error.status === 401 || (error.status === 403 && !token) || isInvalidToken;

      if (!needsLogin || isAuthEndpoint) {
        return throwError(() => error);
      }

      // Ek baar token refresh karke wahi request dobara. Refresh fail ho to AuthService logout karta hai.
      return authService.getFreshToken().pipe(
        catchError(() => throwError(() => error)),
        switchMap((freshToken) =>
          next(withToken(req, freshToken)).pipe(
            catchError((retryError: HttpErrorResponse) => {
              if (retryError.status === 401) authService.expireSession();
              return throwError(() => retryError);
            }),
          ),
        ),
      );
    }),
  );
};
