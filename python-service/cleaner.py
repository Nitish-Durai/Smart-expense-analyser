"""
cleaner.py — Normalizes raw parsed fields into typed transaction records.
"""
import re
from datetime import datetime
from typing import Dict, Any, Optional

# Supported input date formats
_DATE_FORMATS = [
    "%d/%m/%Y", "%d-%m-%Y", "%d.%m.%Y",
    "%m/%d/%Y", "%m-%d-%Y",
    "%Y/%m/%d", "%Y-%m-%d",
    "%d %b %Y", "%d %B %Y",
    "%d/%m/%y", "%d-%m-%y",
]


def clean_transaction(raw: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    """
    Converts a raw dict (date_raw, description, amount_raw, type_raw)
    into a clean typed record. Returns None if the record cannot be parsed.
    """
    date = _parse_date(raw.get("date_raw", ""))
    if date is None:
        return None

    amount = _parse_amount(raw.get("amount_raw", ""))
    if amount is None or amount <= 0:
        return None

    description = _clean_description(raw.get("description", ""))
    tx_type     = _parse_type(raw.get("type_raw", ""), description, amount)

    return {
        "date":        date,
        "description": description,
        "amount":      amount,
        "type":        tx_type,
    }


def _parse_date(raw: str) -> Optional[str]:
    raw = raw.strip()
    for fmt in _DATE_FORMATS:
        try:
            dt = datetime.strptime(raw, fmt)
            return dt.strftime("%Y-%m-%d")
        except ValueError:
            continue
    return None


def _parse_amount(raw: str) -> Optional[float]:
    # Remove currency symbols, commas, spaces
    cleaned = re.sub(r"[₹$€£,\s]", "", raw)
    try:
        return round(float(cleaned), 2)
    except ValueError:
        return None


def _clean_description(raw: str) -> str:
    # Mask account/card numbers (sequences of 8+ digits)
    masked = re.sub(r"\b\d{8,}\b", "****", raw)
    # Collapse whitespace
    return re.sub(r"\s+", " ", masked).strip()[:255]


def _parse_type(type_raw: str, description: str, amount: float) -> str:
    """
    Determines DEBIT or CREDIT from the type field or contextual clues.
    """
    t = type_raw.upper()
    if t.startswith("D") or "DEBIT" in t or "DR" in t or "WITHDRAWAL" in t or "WD" in t:
        return "DEBIT"
    if t.startswith("C") or "CREDIT" in t or "CR" in t or "DEPOSIT" in t:
        return "CREDIT"

    # Fallback: scan description for debit/credit keywords
    desc_up = description.upper()
    if any(k in desc_up for k in ["DEBIT", "PURCHASE", "PAYMENT", "WITHDRAWAL", "WD"]):
        return "DEBIT"
    if any(k in desc_up for k in ["CREDIT", "SALARY", "REFUND", "TRANSFER IN", "DEPOSIT"]):
        return "CREDIT"

    # Last resort: positive amounts = CREDIT, negative = DEBIT
    return "CREDIT" if amount >= 0 else "DEBIT"
