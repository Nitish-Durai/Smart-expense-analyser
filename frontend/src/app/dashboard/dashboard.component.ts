import { Component, ElementRef, OnInit, ViewChild, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { ApiService, AnalyticsResult, Transaction } from '../services/api.service';
import {
  Chart,
  BarController,
  CategoryScale,
  LinearScale,
  BarElement,
  DoughnutController,
  ArcElement,
  Tooltip,
  Legend,
  Title,
} from 'chart.js';

Chart.register(
  BarController, CategoryScale, LinearScale, BarElement,
  DoughnutController, ArcElement, Tooltip, Legend, Title
);

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
})
export class DashboardComponent implements OnInit {
  @ViewChild('barCanvas') barCanvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('pieCanvas') pieCanvas!: ElementRef<HTMLCanvasElement>;

  analytics = signal<AnalyticsResult | null>(null);
  transactions = signal<Transaction[]>([]);
  loading = signal(true);
  error = signal('');

  // Pagination
  currentPage = signal(1);
  pageSize = 10;

  private barChart?: Chart;
  private pieChart?: Chart;

  readonly CATEGORY_COLORS: Record<string, string> = {
    food: '#FF6584',
    travel: '#6C63FF',
    shopping: '#43E97B',
    bills: '#F7B731',
    healthcare: '#45AAF2',
    entertainment: '#FD9644',
    education: '#A55EEA',
    others: '#778CA3',
  };

  constructor(private api: ApiService, private router: Router) {}

  ngOnInit() {
    this.loadData();
  }

  loadData() {
    this.loading.set(true);
    this.error.set('');

    this.api.getAnalytics().subscribe({
      next: (a) => {
        this.analytics.set(a);
        this.loading.set(false);
        setTimeout(() => this.renderCharts(), 0);
      },
      error: () => {
        this.error.set('Could not load analytics. Ensure the backend is running and you have uploaded a statement.');
        this.loading.set(false);
      },
    });

    this.api.getTransactions().subscribe({
      next: (txs) => this.transactions.set(txs),
      error: () => {},
    });
  }

  private renderCharts() {
    const a = this.analytics();
    if (!a) return;

    // ── Bar Chart ──────────────────────────────────────────────────
    if (this.barChart) this.barChart.destroy();
    this.barChart = new Chart(this.barCanvas.nativeElement, {
      type: 'bar',
      data: {
        labels: a.monthly.map((m) => m.month),
        datasets: [
          {
            label: 'Debit (₹)',
            data: a.monthly.map((m) => m.totalDebit),
            backgroundColor: 'rgba(255, 101, 132, 0.8)',
            borderColor: '#FF6584',
            borderWidth: 2,
            borderRadius: 6,
          },
          {
            label: 'Credit (₹)',
            data: a.monthly.map((m) => m.totalCredit),
            backgroundColor: 'rgba(67, 233, 123, 0.8)',
            borderColor: '#43E97B',
            borderWidth: 2,
            borderRadius: 6,
          },
        ],
      },
      options: {
        responsive: true,
        plugins: {
          legend: { labels: { color: '#E0E0E0' } },
          title: { display: true, text: 'Monthly Debit vs Credit', color: '#E0E0E0', font: { size: 16 } },
        },
        scales: {
          x: { ticks: { color: '#B0B0B0' }, grid: { color: 'rgba(255,255,255,0.05)' } },
          y: { ticks: { color: '#B0B0B0' }, grid: { color: 'rgba(255,255,255,0.05)' } },
        },
      },
    });

    // ── Doughnut Chart ─────────────────────────────────────────────
    if (this.pieChart) this.pieChart.destroy();
    this.pieChart = new Chart(this.pieCanvas.nativeElement, {
      type: 'doughnut',
      data: {
        labels: a.byCategory.map((c) => c.category),
        datasets: [
          {
            data: a.byCategory.map((c) => c.total),
            backgroundColor: a.byCategory.map(
              (c) => this.CATEGORY_COLORS[c.category] ?? '#778CA3'
            ),
            borderWidth: 2,
            borderColor: '#1a1a2e',
          },
        ],
      },
      options: {
        responsive: true,
        plugins: {
          legend: { position: 'right', labels: { color: '#E0E0E0', padding: 16 } },
          title: { display: true, text: 'Spending by Category', color: '#E0E0E0', font: { size: 16 } },
        },
      },
    });
  }

  get pagedTransactions(): Transaction[] {
    const page = this.currentPage();
    const start = (page - 1) * this.pageSize;
    return this.transactions().slice(start, start + this.pageSize);
  }

  get totalPages(): number {
    return Math.ceil(this.transactions().length / this.pageSize);
  }

  prevPage() {
    if (this.currentPage() > 1) this.currentPage.update((p) => p - 1);
  }

  nextPage() {
    if (this.currentPage() < this.totalPages) this.currentPage.update((p) => p + 1);
  }

  goToUpload() {
    this.router.navigate(['/upload']);
  }

  formatAmount(n: number): string {
    return `₹${n.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;
  }

  getCategoryColor(cat: string): string {
    return this.CATEGORY_COLORS[cat] ?? '#778CA3';
  }
}
