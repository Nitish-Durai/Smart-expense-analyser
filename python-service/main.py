"""
main.py — FastAPI entry point for the Smart Expense Analyzer Python service.
Exposes POST /process which accepts a bank statement (PDF/CSV) and returns
a JSON array of categorized transactions.
"""
import io
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from typing import List, Dict, Any

from parser import parse_file
from cleaner import clean_transaction
from categorizer import categorize

app = FastAPI(title="Expense Processor", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/process")
async def process_file(file: UploadFile = File(...)) -> Dict[str, Any]:
    """
    Accepts a PDF or CSV bank statement, extracts, cleans, and categorizes
    transactions, and returns them as a JSON array.
    """
    allowed_exts = {"pdf", "csv", "txt"}
    ext = file.filename.rsplit(".", 1)[-1].lower() if "." in file.filename else ""
    if ext not in allowed_exts:
        raise HTTPException(status_code=400, detail="Only PDF and CSV files are supported.")

    content = await file.read()
    if len(content) > 5 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File exceeds 5 MB limit.")

    try:
        raw_rows = parse_file(content, file.filename)
    except Exception as e:
        raise HTTPException(status_code=422, detail=f"Parsing failed: {str(e)}")

    transactions: List[Dict[str, Any]] = []
    for raw in raw_rows:
        clean = clean_transaction(raw)
        if clean is None:
            continue
        clean["category"] = categorize(clean["description"])
        transactions.append(clean)

    return {"transactions": transactions, "count": len(transactions)}
