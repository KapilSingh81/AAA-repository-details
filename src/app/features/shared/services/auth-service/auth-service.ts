import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { HttpService } from '../http.services.ts/http.services';
import {
  catchError,
  finalize,
  from,
  map,
  Observable,
  of,
  shareReplay,
  switchMap,
  throwError,
} from 'rxjs';
import { API_CONSTANT } from '../../CONSTANT/API_CONSTANT';
import { HttpErrorResponse } from '@angular/common/http';
import { StorageService } from '../storage-service/storage.service';
import { CookieService } from 'ngx-cookie-service';
import { BsModalService } from 'ngx-bootstrap/modal';
import { IdleTimeoutService } from '../idle-timeout/idle-timeout.service';
import { NotificationService } from '../notification-service/notificaiton';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private apiService = inject(HttpService);
  private storage = inject(StorageService);
  private router = inject(Router);
  private cookieService = inject(CookieService);
  private notificationService = inject(NotificationService);
  private modalService = inject(BsModalService);
  private idleTimeout = inject(IdleTimeoutService);

  readonly currentUser = this.storage.getItemSignal<any>('aaa-user');
  /** Sirf UI ke liye. Asli permission check API par hota hai. */
  readonly isAdmin = computed(() => this.currentUser()?.role?.toLowerCase() === 'admin');

  private authRefreshTimeout: any;
  isRefreshing = signal(false);

  private isLoggingOut = false;
  private redirectingToLogin = false;

  /** single-flight refresh ke liye */
  private refresh$: Observable<string> | null = null;
  /** logout par badalta hai, taaki beech mein chal raha refresh session wapas na bana de */
  private sessionId = 0;

  // ---------------------------------------------------------------- API calls

  login(payload: any): Observable<any> {
    return this.apiService
      .post(API_CONSTANT.login, payload)
      .pipe(catchError((error: HttpErrorResponse) => of(error)));
  }

  logout(payload: any): Observable<any> {
    return this.apiService
      .post(API_CONSTANT.logout, payload)
      .pipe(catchError((error: HttpErrorResponse) => of(error)));
  }

  resetPwd(payload: any): Observable<any> {
    return this.apiService
      .post(API_CONSTANT.resetPwd, payload)
      .pipe(catchError((error: HttpErrorResponse) => of(error)));
  }

  // ------------------------------------------------------------ session setup


  setSession(body: any): void {
    const cookieExpiry = new Date(body?.tokenExpiredOn);

    this.cookieService.set('aaa-token', body.access_token, {
      path: '/',
      secure: true,
      sameSite: 'Lax',
      expires: cookieExpiry,
    });

    this.storage.setItem('aaa-user', body);
    this.startTimer(body.expires_in);
    this.idleTimeout.start(() => this.onIdleTimeout());
  }

  private onIdleTimeout(): void {
    this.logoutUser('You were logged out because of inactivity. Please login again.');
  }

  private deleteTokenCookie(): void {
    this.cookieService.delete('aaa-token', '/', undefined, true, 'Lax');
  }

  startTimer(expiresIn: number): void {
    clearTimeout(this.authRefreshTimeout);
    const timeout = Math.max((expiresIn - 60) * 1000, 0);
    this.authRefreshTimeout = setTimeout(() => {
      this.getFreshToken().subscribe({ error: () => {} });
    }, timeout);
  }

  async restoreSession(): Promise<void> {
    const user: any = await this.storage.getItem('aaa-user');
    if (!user?.refresh_token) return;

    if (this.idleTimeout.isExpired()) {
      this.logout({ refresh_token: user.refresh_token }).subscribe();
      this.clearSessionSilently();
      return;
    }
    this.idleTimeout.start(() => this.onIdleTimeout());

    const secondsLeft = this.getSecondsLeft();

    if (secondsLeft > 60) {
      this.startTimer(secondsLeft);
    } else {
      await new Promise<void>((resolve) => {
        this.getFreshToken().subscribe({
          next: () => resolve(),
          error: () => resolve(),
        });
      });
    }
  }

  // ------------------------------------------------------------------ refresh

  private refreshAccessToken(): Observable<string> {
    const sessionId = this.sessionId;
    return from(this.storage.getItem('aaa-user')).pipe(
      switchMap((user: any) => {
        if (!user?.refresh_token) {
          return throwError(() => new Error('No refresh token'));
        }
        return this.apiService.post(API_CONSTANT.refreshToken, {
          refresh_token: user.refresh_token,
        });
      }),
      map((res: any) => {
        const body = res?.body;
        if (body?.code !== 200 || !body?.access_token) {
          throw new Error(body?.message || 'Refresh failed');
        }
        if (sessionId !== this.sessionId) {
          throw new Error('Session ended during refresh');
        }
        this.setSession(body);
        return body.access_token as string;
      }),
    );
  }

  getFreshToken(): Observable<string> {
    if (this.refresh$) return this.refresh$;

    const sessionId = this.sessionId;
    this.isRefreshing.set(true);

    const refresh$ = this.refreshAccessToken().pipe(
      catchError((err) => {
        // Session pehle hi khatam ho chuka ho to naye login ko mat chhedo
        if (sessionId === this.sessionId) this.expireSession();
        return throwError(() => err);
      }),
      finalize(() => {
        if (this.refresh$ !== refresh$) return;
        this.refresh$ = null;
        this.isRefreshing.set(false);
      }),
      // fail hone par bhi saari waiting requests ko error mile, koi atke nahi
      shareReplay(1),
    );
    this.refresh$ = refresh$;
    return refresh$;
  }

  refreshToken(): void {
    this.getFreshToken().subscribe({ error: () => {} });
  }

  // ------------------------------------------------------------ token helpers

  private getSecondsLeft(): number {
    const token = this.cookieService.get('aaa-token');
    if (!token) return 0;
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return payload.exp - Math.floor(Date.now() / 1000);
    } catch {
      return 0;
    }
  }

  isTokenValid(): boolean {
    return this.getSecondsLeft() > 0;
  }

  async hasSession(): Promise<boolean> {
    const user: any = await this.storage.getItem('aaa-user');
    // cookie ke bina guard wapas login par bhejta hai, isliye dono chahiye
    return !!user?.refresh_token && !!this.cookieService.get('aaa-token');
  }

  clearInvalidToken(): void {
    this.deleteTokenCookie();
    this.storage.removeItem('aaa-user');
  }

  // ------------------------------------------------------------------- logout

  /** `reason` ho to API ke message ki jagah wahi dikhta hai */
  async logoutUser(reason?: string): Promise<void> {
    if (this.isLoggingOut) return;
    this.isLoggingOut = true;

    const user: any = await this.storage.getItem('aaa-user');
    if (!user?.refresh_token) {
      this.expireSession();
      return;
    }

    this.logout({ refresh_token: user.refresh_token }).subscribe({
      next: (res: any) => {
        if (reason) {
          this.notificationService.info(reason);
        } else if (res?.body?.code === 200) {
          this.notificationService.success(res?.body?.message);
        } else {
          this.notificationService.error(res?.body?.message || 'Logout failed');
        }
        this.expireSession();
      },
      error: (err) => {
        console.error('Logout error:', err);
        this.expireSession();
      },
    });
  }

  clearSessionSilently(): void {
    this.sessionId++;
    clearTimeout(this.authRefreshTimeout);
    this.idleTimeout.stop();
    this.storage.clear();
    this.deleteTokenCookie();
    this.isLoggingOut = false;
    this.refresh$ = null;
    this.isRefreshing.set(false);
  }

  /** Local session hata kar login page par bhejta hai */
  expireSession(): void {
    if (this.redirectingToLogin) return;
    this.redirectingToLogin = true;

    this.clearSessionSilently();
    if (this.modalService.getModalsCount() > 0) this.modalService.hide();

    this.router.navigate(['/login']).then(() => {
      this.redirectingToLogin = false;
    });
  }

  canMakeApiCalls(): boolean {
    if (this.refresh$) return false;
    if (this.isLoggingOut) return false;
    if (this.redirectingToLogin) return false;
    return true;
  }
}