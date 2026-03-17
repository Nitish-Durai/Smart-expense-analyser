import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
} from 'typeorm';

export type TransactionType = 'DEBIT' | 'CREDIT';

@Entity('transactions')
export class Transaction {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'date' })
  date: string;

  @Column({ type: 'varchar', length: 255 })
  description: string;

  @Column({ type: 'float' })
  amount: number;

  @Column({ type: 'enum', enum: ['DEBIT', 'CREDIT'] })
  type: TransactionType;

  @Column({ type: 'varchar', length: 100, default: 'others' })
  category: string;

  @CreateDateColumn()
  created_at: Date;
}
