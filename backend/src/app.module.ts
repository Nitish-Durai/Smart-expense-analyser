import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerModule } from '@nestjs/throttler';
import { UploadModule } from './upload/upload.module';
import { TransactionsModule } from './transactions/transactions.module';
import { AnalyticsModule } from './analytics/analytics.module';
import { Transaction } from './transactions/transaction.entity';

@Module({
  imports: [
    // Load .env
    ConfigModule.forRoot({ isGlobal: true }),

    // Rate limiting: 60 requests per 60 seconds
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 60 }]),

    // Database
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (cfg: ConfigService) => ({
        type: 'mysql',
        host: cfg.get<string>('DB_HOST', 'localhost'),
        port: cfg.get<number>('DB_PORT', 3306),
        username: cfg.get<string>('DB_USER', 'root'),
        password: cfg.get<string>('DB_PASSWORD', 'root'),
        database: cfg.get<string>('DB_NAME', 'expense_analyzer'),
        entities: [Transaction],
        synchronize: true, // auto-creates tables in dev
        logging: false,
      }),
    }),

    UploadModule,
    TransactionsModule,
    AnalyticsModule,
  ],
})
export class AppModule {}
