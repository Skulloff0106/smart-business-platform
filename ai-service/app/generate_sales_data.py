
import pandas as pd
import numpy as np
from pathlib import Path

# Make results reproducible
np.random.seed(42)

# Generate one year of daily dates
dates = pd.date_range(
    start="2025-01-01",
    end="2025-12-31",
    freq="D"
)

products = [
    {"product_id": "P001", "product_name": "Laptop", "unit_price": 45000},
    {"product_id": "P002", "product_name": "Mouse", "unit_price": 500},
    {"product_id": "P003", "product_name": "Keyboard", "unit_price": 1200},
    {"product_id": "P004", "product_name": "Monitor", "unit_price": 12000},
]

records = []

for date in dates:
    for product in products:

        # Simulate weekend demand
        weekend_effect = 1.3 if date.weekday() >= 5 else 1.0

        # Simulate seasonal variation
        seasonal_effect = 1 + 0.2 * np.sin(
            2 * np.pi * date.day_of_year / 365
        )

        quantity = max(
            1,
            int(np.random.poisson(10 * weekend_effect * seasonal_effect))
        )

        total_sales = quantity * product["unit_price"]

        records.append({
            "date": date,
            "product_id": product["product_id"],
            "product_name": product["product_name"],
            "quantity": quantity,
            "unit_price": product["unit_price"],
            "total_sales": total_sales
        })

# Create DataFrame
df = pd.DataFrame(records)

# Save dataset in ai-service/data
output_path = Path(__file__).resolve().parent.parent / "data" / "sales_daily.csv"
output_path.parent.mkdir(parents=True, exist_ok=True)

df.to_csv(output_path, index=False)

print("Synthetic sales dataset generated successfully!")
print("Total records:", len(df))
print("Saved to:", output_path)
print(df.head())
