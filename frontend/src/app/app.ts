import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { Answer, ApiService, DocumentSummary, errorMessage } from './core/api.service';
import { AuthService } from './core/auth.service';

@Component({
  selector: 'app-root',
  imports: [FormsModule],
  templateUrl: './app.rag.html',
  styleUrl: './app.rag.scss'
})
export class App implements OnInit {
  private readonly api = inject(ApiService);
  protected readonly auth = inject(AuthService);

  email = '';
  password = '';
  question = '';
  answer = signal<Answer | null>(null);
  documents = signal<DocumentSummary[]>([]);
  apiOnline = signal(false);
  loggingIn = signal(false);
  uploading = signal(false);
  asking = signal(false);
  loginError = signal('');
  uploadMessage = signal('');

  ngOnInit() {
    this.api.health().subscribe({
      next: () => this.apiOnline.set(true),
      error: () => this.apiOnline.set(false),
    });
    if (this.auth.isAuthenticated()) this.loadDocuments();
  }

  login() {
    if (!this.email || !this.password) return;
    this.loggingIn.set(true);
    this.loginError.set('');
    this.api.login(this.email, this.password).pipe(finalize(() => this.loggingIn.set(false))).subscribe({
      next: (result) => {
        this.password = '';
        this.auth.setToken(result.accessToken);
        this.loadDocuments();
      },
      error: (error) => this.loginError.set(error.status === 401 ? 'Invalid email or password' : errorMessage(error, 'Sign-in failed')),
    });
  }

  logout() {
    this.auth.logout();
    this.answer.set(null);
    this.documents.set([]);
    this.uploadMessage.set('');
  }

  upload(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.uploading.set(true);
    this.api.upload(file).pipe(finalize(() => {
      this.uploading.set(false);
      input.value = '';
    })).subscribe({
      next: (result) => {
        this.uploadMessage.set(`${result.name} indexed (${result.chunks} chunks)`);
        this.loadDocuments();
      },
      error: (error) => this.uploadMessage.set(errorMessage(error, 'Upload failed')),
    });
  }

  ask() {
    const question = this.question.trim();
    if (!question || this.asking()) return;
    this.asking.set(true);
    this.answer.set(null);
    this.api.query(question).pipe(finalize(() => this.asking.set(false))).subscribe({
      next: (result) => this.answer.set(result),
      error: (error) => this.answer.set({
        answer: error.status === 0 ? 'Could not reach the backend API.' : errorMessage(error, 'The question could not be answered.'),
        citations: [],
      }),
    });
  }

  private loadDocuments() {
    this.api.documents().subscribe({ next: (documents) => this.documents.set(documents), error: () => undefined });
  }
}
