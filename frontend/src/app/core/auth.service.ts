import { Injectable, computed, signal } from '@angular/core';

const STORAGE_KEY = 'rag.accessToken';

/** Holds the demo JWT for the session; the token is dropped when the tab closes. */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly _token = signal<string | null>(sessionStorage.getItem(STORAGE_KEY));

  readonly token = this._token.asReadonly();
  readonly isAuthenticated = computed(() => this._token() !== null);

  setToken(token: string) {
    sessionStorage.setItem(STORAGE_KEY, token);
    this._token.set(token);
  }

  logout() {
    sessionStorage.removeItem(STORAGE_KEY);
    this._token.set(null);
  }
}
