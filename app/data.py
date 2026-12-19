"""Made-up data for the test app: the same rows on every run."""

import pandas as pd

MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"]

SALES = pd.DataFrame(
    {
        "Region": ["North", "South", "East", "West"] * 6,
        "Month": [m for m in MONTHS for _ in range(4)],
        "Orders": [12, 9, 15, 7, 14, 11, 13, 8, 17, 12, 16, 9, 15, 10, 18, 11, 19, 13, 20, 12, 21, 14, 22, 15],
        "Revenue": [1200, 900, 1500, 700, 1400, 1100, 1300, 800, 1700, 1200, 1600, 900,
                    1500, 1000, 1800, 1100, 1900, 1300, 2000, 1200, 2100, 1400, 2200, 1500],
    }
)

PRODUCTS = pd.DataFrame(
    {
        "Product": ["Desk lamp", "Notebook", "Pen set", "Backpack", "Water bottle"],
        "Price": [24.5, 3.2, 7.9, 39.0, 12.0],
        "In stock": [14, 220, 85, 0, 41],
    }
)


def sales_for(region: str) -> pd.DataFrame:
    if region == "All regions":
        return SALES
    return SALES[SALES["Region"] == region]
