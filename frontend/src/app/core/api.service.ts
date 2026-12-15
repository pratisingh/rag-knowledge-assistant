import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';

export const API_BASE = '/api';

export interface Citation { documentName: string; page: number; excerpt: string; }
export interface Answer { answer: string; citations: Citation[]; }
export interface DocumentSummary { id: string; name: string; pages: number; chunks: number; uploadedAt: string; }
export interface LoginResponse { accessToken: string; user: { email: string }; }

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);

  health() {
    return this.http.get<{ status: string }>(`${API_BASE}/health`);
  }

  login(email: string, password: string) {
    return this.http.post<LoginResponse>(`${API_BASE}/auth/login`, { email, password });
  }

  documents() {
    return this.http.get<DocumentSummary[]>(`${API_BASE}/documents`);
  }

  upload(file: File) {
    const form = new FormData();
    form.append('file', file);
    return this.http.post<DocumentSummary>(`${API_BASE}/documents/upload`, form);
  }

  query(question: string) {
    return this.http.post<Answer>(`${API_BASE}/rag/query`, { question });
  }
}

/** Extracts a readable message from a Nest error body (string or validation array). */
export function errorMessage(error: { error?: { message?: string | string[] } }, fallback: string): string {
  const message = error.error?.message;
  return (Array.isArray(message) ? message.join(', ') : message) || fallback;
}
