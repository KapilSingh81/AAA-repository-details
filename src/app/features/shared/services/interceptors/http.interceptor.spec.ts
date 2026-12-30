import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { CookieService } from 'ngx-cookie-service';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { enviornment } from '../../../../../enviornment/enviornment';
import { AuthService } from '../auth-service/auth-service';
import { HttpInterceptorService } from './http.interceptor';

const API = enviornment.baseUrl;

describe('HttpInterceptorService', () => {
  let token: string;
  let http: HttpClient;
  let backend: HttpTestingController;
  const auth = { getFreshToken: vi.fn(), expireSession: vi.fn() };

  beforeEach(() => {
    token = 'old';
    auth.getFreshToken.mockReset().mockReturnValue(of('new'));
    auth.expireSession.mockReset();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([HttpInterceptorService])),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: auth },
        { provide: CookieService, useValue: { get: () => token } },
      ],
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  const send = (url: string) => {
    const result: { ok?: any; status?: number } = {};
    http.get(url).subscribe({ next: (v) => (result.ok = v), error: (e) => (result.status = e.status) });
    return result;
  };
  const fail = (url: string, status: number) =>
    backend.expectOne(url).flush({}, { status, statusText: 'x' });

  it('sends the token to our API only', () => {
    send(API + 'projects');
    send('https://evil.example/a.png');
    send('https://dms.aaatechnologies.co.in.evil.example/a.png');
    const header = (url: string) => backend.expectOne(url).request.headers.get('Authorization');
    expect(header(API + 'projects')).toBe('Bearer old');
    expect(header('https://evil.example/a.png')).toBeNull();
    expect(header('https://dms.aaatechnologies.co.in.evil.example/a.png')).toBeNull();
  });

  it('keeps the session on 403', () => {
    const result = send(API + 'admin/reports/status');
    fail(API + 'admin/reports/status', 403);
    expect(result.status).toBe(403);
    expect(auth.getFreshToken).not.toHaveBeenCalled();
    expect(auth.expireSession).not.toHaveBeenCalled();
  });

  it('refreshes on 403 when no token was sent', () => {
    token = '';
    send(API + 'projects');
    fail(API + 'projects', 403);
    expect(auth.getFreshToken).toHaveBeenCalledTimes(1);
    backend.expectOne(API + 'projects').flush({});
  });

  it('refreshes once and retries on 401', () => {
    const result = send(API + 'projects');
    fail(API + 'projects', 401);
    const retry = backend.expectOne(API + 'projects');
    expect(retry.request.headers.get('Authorization')).toBe('Bearer new');
    retry.flush({ code: 200 });
    expect(result.ok).toEqual({ code: 200 });
  });

  it('ends the session when the retry is also 401', () => {
    const result = send(API + 'projects');
    fail(API + 'projects', 401);
    fail(API + 'projects', 401);
    expect(auth.expireSession).toHaveBeenCalledTimes(1);
    expect(result.status).toBe(401);
  });

  it('returns the original 401 when refresh fails', () => {
    auth.getFreshToken.mockReturnValue(throwError(() => new Error('no')));
    const result = send(API + 'projects');
    fail(API + 'projects', 401);
    expect(result.status).toBe(401);
  });

  it.each(['v1/token', 'v1/token/refresh', 'v1/token/logout'])('never refreshes for %s', (path) => {
    send(API + path);
    fail(API + path, 401);
    expect(auth.getFreshToken).not.toHaveBeenCalled();
  });
});
