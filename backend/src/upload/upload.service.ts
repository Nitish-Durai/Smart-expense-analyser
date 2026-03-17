import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TransactionsService } from '../transactions/transactions.service';
import FormData from 'form-data';
import { createReadStream, unlinkSync, existsSync } from 'fs';
import axios from 'axios';

export interface ParsedTransaction {
  date: string;
  description: string;
  amount: number;
  type: 'DEBIT' | 'CREDIT';
  category: string;
}

@Injectable()
export class UploadService {
  private readonly logger = new Logger(UploadService.name);

  constructor(
    private readonly cfg: ConfigService,
    private readonly txService: TransactionsService,
  ) {}

  async processFile(file: Express.Multer.File): Promise<{
    message: string;
    inserted: number;
    transactions: ParsedTransaction[];
  }> {
    const pythonUrl = this.cfg.get<string>(
      'PYTHON_SERVICE_URL',
      'http://localhost:8000',
    );

    try {
      // Build multipart form to send file to Python service
      const form = new FormData();
      form.append('file', createReadStream(file.path), {
        filename: file.originalname,
        contentType: file.mimetype,
      });

      const response = await axios.post<{ transactions: ParsedTransaction[] }>(
        `${pythonUrl}/process`,
        form,
        { headers: form.getHeaders(), timeout: 60_000 },
      );

      const transactions: ParsedTransaction[] = response.data.transactions;

      if (!transactions || transactions.length === 0) {
        return { message: 'No transactions found in file', inserted: 0, transactions: [] };
      }

      // Bulk insert into MySQL
      await this.txService.bulkInsert(transactions);

      return {
        message: `Successfully processed ${transactions.length} transactions`,
        inserted: transactions.length,
        transactions,
      };
    } catch (err) {
      this.logger.error('Failed to process uploaded file', err);
      throw new InternalServerErrorException(
        'Could not process the uploaded file. Ensure the Python service is running.',
      );
    } finally {
      // Clean up temp file regardless of success/failure
      if (existsSync(file.path)) {
        unlinkSync(file.path);
      }
    }
  }
}
