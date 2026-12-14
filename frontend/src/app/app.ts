import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';

interface Citation { documentName: string; page: number; excerpt: string; }
interface Answer { answer: string; citations: Citation[]; }

@Component({
  selector: 'app-root',
  imports: [FormsModule],
  templateUrl: './app.rag.html',
  styleUrl: './app.rag.scss'
})
export class App {
  protected readonly title = signal('RAG Knowledge Assistant');
  question = '';
  answer = signal<Answer | null>(null);
  uploading = signal(false);
  asking = signal(false);
  uploadMessage = signal('');

  constructor(private http: HttpClient) {}

  upload(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    const form = new FormData();
    form.append('file', file);
    this.uploading.set(true);
    this.http.post<{name: string; chunks: number}>('http://localhost:3000/documents/upload', form).subscribe({
      next: (result) => this.uploadMessage.set(`${result.name} indexed (${result.chunks} chunks)`),
      error: (error) => this.uploadMessage.set(error.error?.message || 'Upload failed'),
      complete: () => this.uploading.set(false),
    });
  }

  ask() {
    if (!this.question.trim()) return;
    this.asking.set(true);
    this.answer.set(null);
    this.http.post<Answer>('http://localhost:3000/rag/query', { question: this.question }).subscribe({
      next: (result) => this.answer.set(result),
      error: () => this.answer.set({ answer: 'Could not reach the backend API.', citations: [] }),
      complete: () => this.asking.set(false),
    });
  }
}
