import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Transaction {
  id: number;
  date: string;
  description: string;
  amount: number;
  type: 'DEBIT' | 'CREDIT';
  category: string;
}

export interface MonthlyStats {
  month: string;
  totalDebit: number;
  totalCredit: number;
}

export interface CategoryStats {
  category: string;
  total: number;
}

export interface AnalyticsResult {
  monthly: MonthlyStats[];
  byCategory: CategoryStats[];
  totalTransactions: number;
  totalDebit: number;
  totalCredit: number;
}

export interface UploadResult {
  message: string;
  inserted: number;
  transactions: Transaction[];
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly base = 'http://localhost:3000';

  constructor(private http: HttpClient) {}

  uploadFile(file: File): Observable<UploadResult> {
    const form = new FormData();
    form.append('file', file, file.name);
    return this.http.post<UploadResult>(`${this.base}/upload`, form);
  }

  getTransactions(): Observable<Transaction[]> {
    return this.http.get<Transaction[]>(`${this.base}/transactions`);
  }

  getAnalytics(): Observable<AnalyticsResult> {
    return this.http.get<AnalyticsResult>(`${this.base}/analytics`);
  }
}
