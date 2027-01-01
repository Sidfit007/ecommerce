import { CurrencyPipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { API, AuthService, errorText } from './auth';

interface Product { id: number; name: string; description: string; category: string; price: number; stock: number; }
const empty = (): Product => ({ id: 0, name: '', description: '', category: '', price: 0, stock: 0 });

@Component({
  selector: 'app-products',
  imports: [FormsModule, CurrencyPipe],
  template: `
    <input class="search" [ngModel]="term()" (ngModelChange)="term.set($event)" placeholder="Search name or category">
    @if (error()) { <p class="error">{{ error() }}</p> }

    @if (isAdmin()) {
      <form class="card editor" (ngSubmit)="save()">
        <input name="name" [(ngModel)]="form.name" placeholder="Name" required>
        <input name="category" [(ngModel)]="form.category" placeholder="Category" required>
        <input name="description" [(ngModel)]="form.description" placeholder="Description">
        <label>Price <input name="price" type="number" [(ngModel)]="form.price"></label>
        <label>Stock <input name="stock" type="number" [(ngModel)]="form.stock"></label>
        <button>{{ form.id ? 'Update' : 'Add product' }}</button>
        @if (form.id) { <button type="button" class="link" (click)="reset()">Cancel</button> }
      </form>
    }

    <div class="grid">
      @for (p of filtered(); track p.id) {
        <article class="card">
          <small>{{ p.category }}</small>
          <h3>{{ p.name }}</h3>
          <p>{{ p.description }}</p>
          <strong>{{ p.price | currency:'INR' }}</strong>
          <span>{{ p.stock ? p.stock + ' in stock' : 'Out of stock' }}</span>
          @if (isAdmin()) {
            <div><button (click)="edit(p)">Edit</button> <button class="link" (click)="remove(p)">Delete</button></div>
          }
        </article>
      } @empty { <p>No products found.</p> }
    </div>`
})
export class Products {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  items = signal<Product[]>([]);
  term = signal('');
  error = signal('');
  isAdmin = computed(() => this.auth.user()?.role === 'Admin');
  filtered = computed(() => {
    const t = this.term().toLowerCase();
    return this.items().filter(p => (p.name + ' ' + p.category).toLowerCase().includes(t));
  });
  form = empty();

  constructor() { this.load(); }

  private fail = (e: any) => this.error.set(errorText(e));

  load() {
    this.http.get<Product[]>(`${API}/products`).subscribe({ next: r => this.items.set(r), error: this.fail });
  }

  edit(p: Product) { this.form = { ...p }; window.scrollTo(0, 0); }
  reset() { this.form = empty(); this.error.set(''); }

  save() {
    const { id, ...body } = this.form;
    const call = id ? this.http.put(`${API}/products/${id}`, body) : this.http.post(`${API}/products`, body);
    call.subscribe({ next: () => { this.reset(); this.load(); }, error: this.fail });
  }

  remove(p: Product) {
    if (!confirm(`Delete ${p.name}?`)) return;
    this.http.delete(`${API}/products/${p.id}`).subscribe({ next: () => this.load(), error: this.fail });
  }
}
