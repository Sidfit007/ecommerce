import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AuthService } from './auth';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  template: `
    <header>
      <b>ShopEase</b>
      @if (auth.user(); as u) {
        <span>{{ u.fullName }} ({{ u.role }}) <button (click)="auth.logout()">Logout</button></span>
      }
    </header>
    <main><router-outlet /></main>`
})
export class App {
  auth = inject(AuthService);
}
