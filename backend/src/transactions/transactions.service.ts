import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Transaction } from './transaction.entity';

@Injectable()
export class TransactionsService {
  constructor(
    @InjectRepository(Transaction)
    private readonly repo: Repository<Transaction>,
  ) {}

  async findAll(): Promise<Transaction[]> {
    return this.repo.find({ order: { date: 'DESC' } });
  }

  async bulkInsert(rows: Partial<Transaction>[]): Promise<Transaction[]> {
    const entities = this.repo.create(rows);
    return this.repo.save(entities);
  }
}
