"""
categorizer.py — Classifies transactions into expense categories
using keyword matching on the description field.
"""
from typing import Dict, List

# Category → list of lowercase keywords
CATEGORY_RULES: Dict[str, List[str]] = {
    "food": [
        "zomato", "swiggy", "restaurant", "cafe", "bakery", "food",
        "burger", "pizza", "kfc", "mcdonald", "dominos", "biryani",
        "dhaba", "canteen", "mess", "barbeque", "starbucks",
    ],
    "travel": [
        "uber", "ola", "rapido", "metro", "irctc", "railway", "flight",
        "airport", "bus", "indigo", "airindia", "spicejet", "goibibo",
        "makemytrip", "redbus", "yatra", "toll", "petrol", "fuel",
    ],
    "shopping": [
        "amazon", "flipkart", "myntra", "nykaa", "meesho", "ajio",
        "snapdeal", "jabong", "shopsy", "retail", "store", "mart",
        "supermarket", "grofer", "blinkit", "zepto",
    ],
    "bills": [
        "electricity", "recharge", "broadband", "dth", "water", "gas",
        "maintenance", "wifi", "jio", "airtel", "bsnl", "vi ", "vodafone",
        "insurance", "lic", "premium", "emi", "loan",
    ],
    "healthcare": [
        "hospital", "pharmacy", "medical", "apollo", "cipla", "diagnostic",
        "doctor", "clinic", "lab", "medplus", "1mg", "netmeds",
    ],
    "entertainment": [
        "netflix", "hotstar", "prime video", "spotify", "youtube", "gaming",
        "movie", "pvr", "inox", "bookmyshow",
    ],
    "education": [
        "school", "college", "university", "course", "udemy", "coursera",
        "fees", "tuition", "books", "stationery",
    ],
}

DEFAULT_CATEGORY = "others"


def categorize(description: str) -> str:
    """Returns the best-matching category for a transaction description."""
    desc_lower = description.lower()
    for category, keywords in CATEGORY_RULES.items():
        for kw in keywords:
            if kw in desc_lower:
                return category
    return DEFAULT_CATEGORY
