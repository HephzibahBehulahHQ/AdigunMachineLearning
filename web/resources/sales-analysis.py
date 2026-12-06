# Reviewed edition of the existing Maincode.py by Hephzibah Behulah.
# Original notebook terms: non-commercial study with attribution.
# Download sales-practice.xlsx alongside this file. No original customer data is included.
from pathlib import Path
import pandas as pd

def clean(frame):
    frame = frame.copy()
    frame.columns = frame.columns.str.strip().str.lower().str.replace(" ", "_", regex=False)
    return frame

book = Path(__file__).with_name("sales-practice.xlsx")
orders = clean(pd.read_excel(book, sheet_name="Orders"))
customers = clean(pd.read_excel(book, sheet_name="Customers"))
orders["order_date"] = pd.to_datetime(orders["order_date"])
orders["year"] = orders["order_date"].dt.year
sales_by_region_category_year = orders.groupby(["region", "category", "year"], as_index=False)["sales"].sum()
profit_by_category = orders.groupby("category", as_index=False)["profit"].sum().sort_values("profit", ascending=False)
# Validate the intended many-to-one relationship; duplicate customers must not inflate sales.
joined = orders.merge(customers[["customer_id", "segment"]], on="customer_id", how="left", validate="many_to_one", suffixes=("", "_customer"))
sales_by_year = orders.groupby("year", as_index=False)["sales"].sum()
assert len(joined) == len(orders)
print("Synthetic orders:", len(orders), "Total sales:", round(orders["sales"].sum(), 2))
print(sales_by_region_category_year.to_string(index=False))
print(profit_by_category.to_string(index=False))
print(sales_by_year.to_string(index=False))
