# Smart Expense Analyzer

A full-stack application that processes bank statements (PDF/CSV), extracts and categorizes transactions, and displays interactive insights dashboards.

## Architecture

```
frontend/      → Angular 19 (standalone) + Chart.js  → http://localhost:4200
backend/       → NestJS REST API                      → http://localhost:3000
python-service/→ FastAPI data processing              → http://localhost:8000
MySQL          →                                      → localhost:3306
```

## Quick Start

### 1. MySQL Database
```bash
mysql -u root -p < backend/src/database/schema.sql
```
Or let TypeORM auto-create tables (default: `synchronize: true`).

### 2. Python Service
```bash
cd python-service
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

### 3. Backend (NestJS)
```bash
cd backend
cp .env.example .env   # edit credentials if needed
npm install
npm run start:dev
```

### 4. Frontend (Angular)
```bash
cd frontend
npm install
ng serve
```

Open **http://localhost:4200**

## Environment Variables (`backend/.env`)

| Variable | Default | Description |
|----------|---------|-------------|
| `DB_HOST` | localhost | MySQL host |
| `DB_PORT` | 3306 | MySQL port |
| `DB_USER` | root | MySQL user |
| `DB_PASSWORD` | root | MySQL password |
| `DB_NAME` | expense_analyzer | Database name |
| `PYTHON_SERVICE_URL` | http://localhost:8000 | Python service URL |
| `PORT` | 3000 | Backend port |

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/upload` | Upload PDF/CSV bank statement (multipart) |
| GET | `/transactions` | Fetch all transactions |
| GET | `/analytics` | Fetch monthly + category aggregations |

## Sample Data
A sample CSV is at `python-service/sample_transactions.csv` for quick testing.

## Optional: Docker Compose
```bash
docker-compose up --build
```
Starts MySQL, Python service, and backend together.

## Security
- Files limited to PDF/CSV, max 5 MB
- Temp files deleted after processing
- Account numbers masked (8+ digit sequences)
- TypeORM parameterized queries (no SQL injection)
- Rate limiting: 60 req/min
- CORS restricted to `http://localhost:4200`
