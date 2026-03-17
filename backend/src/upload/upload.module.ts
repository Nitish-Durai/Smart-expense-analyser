import { Module } from '@nestjs/common';
import { MulterModule } from '@nestjs/platform-express';
import { UploadController } from './upload.controller';
import { UploadService } from './upload.service';
import { TransactionsModule } from '../transactions/transactions.module';

@Module({
  imports: [MulterModule.register({}), TransactionsModule],
  controllers: [UploadController],
  providers: [UploadService],
})
export class UploadModule {}
