import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService, errorText } from './auth';

@Component({
  selector: 'app-login',
  imports: [FormsModule],
  template: `
    <form class="card auth" (ngSubmit)="submit()">
      <h2>{{ isRegister() ? 'Create account' : 'Welcome back' }}</h2>
      @if (isRegister()) { <input name="fullName" [(ngModel)]="fullName" placeholder="Full name" required> }
      <input name="email" type="email" [(ngModel)]="email" placeholder="Email" required>
      <input name="password" type="password" [(ngModel)]="password" placeholder="Password" required>
      @if (error()) { <p class="error">{{ error() }}</p> }
      <button [disabled]="busy()">{{ isRegister() ? 'Register' : 'Login' }}</button>
      <button type="button" class="link" (click)="isRegister.set(!isRegister()); error.set('')">
        {{ isRegister() ? 'I already have an account' : 'New here? Register' }}
      </button>
    </form>`
})
export class Login {
  private auth = inject(AuthService);
  private router = inject(Router);
  isRegister = signal(false);
  busy = signal(false);
  error = signal('');
  fullName = '';
  email = '';
  password = '';

  submit() {
    this.busy.set(true);
    this.error.set('');
    const fail = (e: any) => { this.error.set(errorText(e)); this.busy.set(false); };
    const login = () => this.auth.login(this.email, this.password).subscribe({
      next: () => this.router.navigate(['/products']), error: fail
    });
    if (!this.isRegister()) { login(); return; }
    this.auth.register({ fullName: this.fullName, email: this.email, password: this.password })
      .subscribe({ next: login, error: fail });
  }
}
