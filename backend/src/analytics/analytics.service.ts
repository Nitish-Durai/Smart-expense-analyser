import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Transaction } from '../transactions/transaction.entity';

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

@Injectable()
export class AnalyticsService {
  constructor(
    @InjectRepository(Transaction)
    private readonly repo: Repository<Transaction>,
  ) {}

  async getAnalytics(): Promise<AnalyticsResult> {
    const all = await this.repo.find({ order: { date: 'ASC' } });

    // Monthly aggregation
    const monthlyMap = new Map<string, { debit: number; credit: number }>();
    let totalDebit = 0;
    let totalCredit = 0;

    for (const tx of all) {
      const month = tx.date.substring(0, 7); // YYYY-MM
      if (!monthlyMap.has(month)) {
        monthlyMap.set(month, { debit: 0, credit: 0 });
      }
      const entry = monthlyMap.get(month)!;
      if (tx.type === 'DEBIT') {
        entry.debit += tx.amount;
        totalDebit += tx.amount;
      } else {
        entry.credit += tx.amount;
        totalCredit += tx.amount;
      }
    }

    const monthly: MonthlyStats[] = Array.from(monthlyMap.entries()).map(
      ([month, v]) => ({
        month,
        totalDebit: parseFloat(v.debit.toFixed(2)),
        totalCredit: parseFloat(v.credit.toFixed(2)),
      }),
    );

    // Category aggregation (debits only for spending breakdown)
    const catMap = new Map<string, number>();
    for (const tx of all.filter((t) => t.type === 'DEBIT')) {
      catMap.set(tx.category, (catMap.get(tx.category) ?? 0) + tx.amount);
    }

    const byCategory: CategoryStats[] = Array.from(catMap.entries()).map(
      ([category, total]) => ({
        category,
        total: parseFloat(total.toFixed(2)),
      }),
    );

    return {
      monthly,
      byCategory,
      totalTransactions: all.length,
      totalDebit: parseFloat(totalDebit.toFixed(2)),
      totalCredit: parseFloat(totalCredit.toFixed(2)),
    };
  }
}
