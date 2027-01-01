import { HttpClient, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, tap, throwError } from 'rxjs';

export const API = 'http://localhost:5000/api'; // API gateway

export interface User { id: number; fullName: string; email: string; role: string; }

export function errorText(e: HttpErrorResponse): string {
  if (e.status === 0) return 'Cannot reach the server. Is the gateway running?';
  const b = e.error;
  if (b?.message) return b.message;
  if (Array.isArray(b)) return b.map(x => x.message).join(' ');
  if (b && typeof b === 'object') return Object.values(b.errors ?? b).flat().join(' ');
  return 'Something went wrong (' + e.status + ').';
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  user = signal<User | null>(JSON.parse(sessionStorage.getItem('user') ?? 'null'));
  get token() { return sessionStorage.getItem('token'); }

  register(body: object) { return this.http.post(`${API}/auth/register`, body); }

  login(email: string, password: string) {
    return this.http.post<{ token: string; user: User }>(`${API}/auth/login`, { email, password }).pipe(
      tap(r => {
        sessionStorage.setItem('token', r.token);
        sessionStorage.setItem('user', JSON.stringify(r.user));
        this.user.set(r.user);
      }));
  }

  logout() {
    sessionStorage.clear();
    this.user.set(null);
    this.router.navigate(['/login']);
  }
}

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const token = auth.token;
  if (token) req = req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
  return next(req).pipe(catchError((e: HttpErrorResponse) => {
    if (e.status === 401 && token) auth.logout();
    return throwError(() => e);
  }));
};

export const authGuard: CanActivateFn = () =>
  inject(AuthService).token ? true : inject(Router).createUrlTree(['/login']);
