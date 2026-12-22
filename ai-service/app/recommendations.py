
import math
from pathlib import Path

import numpy as np
import pandas as pd


# Dataset location
DATA_PATH = (
    Path(__file__).resolve().parent.parent
    / "data"
    / "sales_daily.csv"
)

# Inventory planning settings
DEFAULT_LEAD_TIME_DAYS = 7
DEFAULT_TARGET_STOCK_DAYS = 30
SERVICE_LEVEL_Z = 1.65


def load_sales_data():
    """Load historical sales data."""

    if not DATA_PATH.exists():
        raise FileNotFoundError(
            f"Sales dataset not found: {DATA_PATH}"
        )

    df = pd.read_csv(DATA_PATH)

    required_columns = [
        "date",
        "product_id",
        "product_name",
        "quantity"
    ]

    for column in required_columns:
        if column not in df.columns:
            raise ValueError(
                f"Missing required column: {column}"
            )

    df["date"] = pd.to_datetime(
        df["date"], errors="coerce"
    )

    df["quantity"] = pd.to_numeric(
        df["quantity"], errors="coerce"
    )

    df = df.dropna(
        subset=["date", "product_id", "quantity"]
    )

    df = df[df["quantity"] >= 0]

    if df.empty:
        raise ValueError("No valid sales records found.")

    return df


def calculate_product_demand(df, product_id):
    """Calculate average daily demand and demand variation."""

    product_data = df[
        df["product_id"] == product_id
    ].copy()

    if product_data.empty:
        raise ValueError(
            f"No sales history found for product {product_id}"
        )

    # Aggregate quantities by date
    daily_demand = (
        product_data.groupby("date")["quantity"]
        .sum()
        .sort_index()
    )

    # Use the latest 30 calendar days
    end_date = df["date"].max()
    start_date = end_date - pd.Timedelta(days=29)

    date_range = pd.date_range(
        start=start_date,
        end=end_date,
        freq="D"
    )

    daily_demand = daily_demand.reindex(
        date_range,
        fill_value=0
    )

    average_daily_demand = float(
        daily_demand.mean()
    )

    demand_std = float(
        daily_demand.std(ddof=0)
    )

    return average_daily_demand, demand_std


def generate_inventory_recommendations(
    inventory_items,
    lead_time_days=DEFAULT_LEAD_TIME_DAYS,
    target_stock_days=DEFAULT_TARGET_STOCK_DAYS
):
    """
    Generate inventory recommendations.

    Each inventory item must contain:
    product_id and current_stock.
    """

    if lead_time_days <= 0:
        raise ValueError(
            "Lead time must be greater than zero."
        )

    if target_stock_days <= 0:
        raise ValueError(
            "Target stock days must be greater than zero."
        )

    if not inventory_items:
        raise ValueError(
            "At least one inventory item is required."
        )

    df = load_sales_data()

    product_names = (
        df[["product_id", "product_name"]]
        .drop_duplicates("product_id")
        .set_index("product_id")["product_name"]
        .to_dict()
    )

    recommendations = []

    for item in inventory_items:

        if "product_id" not in item:
            raise ValueError(
                "Each item must contain product_id."
            )

        if "current_stock" not in item:
            raise ValueError(
                "Each item must contain current_stock."
            )

        product_id = str(item["product_id"])
        current_stock = float(item["current_stock"])

        if not math.isfinite(current_stock) or current_stock < 0:
            raise ValueError(
                f"Invalid stock quantity for {product_id}."
            )

        if product_id not in product_names:
            raise ValueError(
                f"Unknown product ID: {product_id}"
            )

        average_demand, demand_std = calculate_product_demand(
            df,
            product_id
        )

        # Safety stock accounts for demand variation
        safety_stock = (
            SERVICE_LEVEL_Z
            * demand_std
            * math.sqrt(lead_time_days)
        )

        # Stock level at which a reorder should be placed
        reorder_point = (
            average_demand * lead_time_days
            + safety_stock
        )

        # Desired stock to cover the target period
        target_stock = (
            average_demand * target_stock_days
            + safety_stock
        )

        reorder_quantity = max(
            0,
            math.ceil(target_stock - current_stock)
        )

        if current_stock <= reorder_point:
            stock_status = "LOW_STOCK"
        else:
            stock_status = "HEALTHY"

        recommendations.append({
            "product_id": product_id,
            "product_name": product_names[product_id],
            "current_stock": round(current_stock, 2),
            "average_daily_demand": round(
                average_demand, 2
            ),
            "safety_stock": math.ceil(safety_stock),
            "reorder_point": math.ceil(reorder_point),
            "recommended_reorder_quantity": reorder_quantity,
            "stock_status": stock_status
        })

    return recommendations


if __name__ == "__main__":

    # Temporary mock inventory quantities for testing
    mock_inventory = [
        {"product_id": "P001", "current_stock": 20},
        {"product_id": "P002", "current_stock": 500},
        {"product_id": "P003", "current_stock": 100},
        {"product_id": "P004", "current_stock": 30}
    ]

    results = generate_inventory_recommendations(
        mock_inventory
    )

    print("\nINVENTORY RECOMMENDATIONS")
    print("-------------------------")

    print(
        pd.DataFrame(results).to_string(index=False)
    )
