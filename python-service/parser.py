"""
parser.py — Extracts raw transaction lines from CSV or PDF bank statements.
"""
import io
import csv
import re
from typing import List, Dict, Any

import pdfplumber
import pandas as pd


def parse_file(file_bytes: bytes, filename: str) -> List[Dict[str, Any]]:
    """
    Entry point: detects file type and delegates to the appropriate parser.
    Returns a list of raw dicts with keys: date_raw, description, amount_raw, type_raw.
    """
    ext = filename.lower().rsplit(".", 1)[-1]
    if ext == "pdf":
        return _parse_pdf(file_bytes)
    elif ext in ("csv", "txt"):
        return _parse_csv(file_bytes)
    else:
        raise ValueError(f"Unsupported file type: {ext}")


# ─── CSV Parser ─────────────────────────────────────────────────────────────

def _parse_csv(file_bytes: bytes) -> List[Dict[str, Any]]:
    """
    Tries to read the CSV with pandas, auto-detecting column names.
    Falls back to regex row-by-row scanning.
    """
    text = file_bytes.decode("utf-8", errors="ignore")

    # Attempt pandas
    try:
        df = pd.read_csv(io.StringIO(text), dtype=str, skip_blank_lines=True)
        df.columns = [c.strip().lower() for c in df.columns]
        rows = _extract_from_dataframe(df)
        if rows:
            return rows
    except Exception:
        pass

    # Fallback: regex scan
    return _regex_scan_lines(text.splitlines())


def _extract_from_dataframe(df: pd.DataFrame) -> List[Dict[str, Any]]:
    """Maps common bank statement column names to our schema."""
    DATE_COLS = ["date", "txn date", "transaction date", "value date"]
    DESC_COLS = ["description", "narration", "particulars", "details", "remarks"]
    AMT_COLS  = ["amount", "debit", "credit", "withdrawal", "deposit"]
    TYPE_COLS = ["type", "dr/cr", "transaction type", "txn type"]

    date_col = _find_col(df, DATE_COLS)
    desc_col = _find_col(df, DESC_COLS)
    amt_col  = _find_col(df, AMT_COLS)
    type_col = _find_col(df, TYPE_COLS)

    if not date_col or not desc_col or not amt_col:
        return []

    rows = []
    for _, row in df.iterrows():
        rows.append({
            "date_raw":    str(row[date_col]).strip(),
            "description": str(row[desc_col]).strip(),
            "amount_raw":  str(row.get(amt_col, "0")).strip(),
            "type_raw":    str(row.get(type_col, "")).strip() if type_col else "",
        })
    return rows


def _find_col(df: pd.DataFrame, candidates: List[str]):
    """Returns the first matching column name (case-insensitive)."""
    for c in candidates:
        if c in df.columns:
            return c
    return None


# ─── PDF Parser ─────────────────────────────────────────────────────────────

def _parse_pdf(file_bytes: bytes) -> List[Dict[str, Any]]:
    """Extracts text from all PDF pages and scans for transaction rows."""
    lines = []
    with pdfplumber.open(io.BytesIO(file_bytes)) as pdf:
        for page in pdf.pages:
            text = page.extract_text() or ""
            lines.extend(text.splitlines())
    return _regex_scan_lines(lines)


# ─── Shared Regex Scanner ───────────────────────────────────────────────────

# Matches lines starting with a date pattern followed by data
_DATE_RE = re.compile(
    r"""
    (?P<date>
        \d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4}   # DD/MM/YYYY or MM-DD-YYYY
        | \d{4}[\/\-\.]\d{2}[\/\-\.]\d{2}         # YYYY-MM-DD
        | \d{1,2}\s+\w{3}\s+\d{2,4}               # 12 Jan 2024
    )
    """,
    re.VERBOSE,
)

_AMOUNT_RE = re.compile(r"[\d,]+\.\d{2}")
_TYPE_RE   = re.compile(r"\b(Dr(?:ebit)?|Cr(?:edit)?|DEBIT|CREDIT|D|C)\b", re.IGNORECASE)


def _regex_scan_lines(lines: List[str]) -> List[Dict[str, Any]]:
    rows = []
    for line in lines:
        line = line.strip()
        if not line:
            continue
        date_match = _DATE_RE.search(line)
        if not date_match:
            continue
        amounts = _AMOUNT_RE.findall(line)
        if not amounts:
            continue
        type_match = _TYPE_RE.search(line)

        date_raw    = date_match.group("date").strip()
        amount_raw  = amounts[-1]          # last amount on line
        type_raw    = type_match.group(0) if type_match else ""
        # Description: text between date and first amount
        start       = date_match.end()
        first_amt   = _AMOUNT_RE.search(line, start)
        description = line[start: first_amt.start()].strip() if first_amt else line[start:].strip()
        description = re.sub(r"\s+", " ", description)

        rows.append({
            "date_raw":    date_raw,
            "description": description,
            "amount_raw":  amount_raw,
            "type_raw":    type_raw,
        })
    return rows
