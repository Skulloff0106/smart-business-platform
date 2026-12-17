
import pandas as pd
from pathlib import Path


DATA_PATH = (
    Path(__file__).resolve().parent.parent
    / "data"
    / "sales_daily.csv"
)

LOW_DEMAND_THRESHOLD = 8
ANALYSIS_DAYS = 30


def detect_slow_moving_products():
    """Identify products with low average daily sales."""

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

    end_date = df["date"].max()
    start_date = end_date - pd.Timedelta(
        days=ANALYSIS_DAYS - 1
    )

    recent_data = df[
        (df["date"] >= start_date)
        & (df["date"] <= end_date)
    ]

    results = []

    for product_id, product_data in recent_data.groupby(
        "product_id"
    ):

        product_name = product_data["product_name"].iloc[0]

        total_quantity = product_data["quantity"].sum()

        average_daily_sales = (
            total_quantity / ANALYSIS_DAYS
        )

        if average_daily_sales < LOW_DEMAND_THRESHOLD:

            results.append({
                "product_id": product_id,
                "product_name": product_name,
                "total_quantity_sold": int(total_quantity),
                "average_daily_sales": round(
                    float(average_daily_sales), 2
                ),
                "status": "SLOW_MOVING"
            })

    return results


if __name__ == "__main__":

    results = detect_slow_moving_products()

    print("\nSLOW-MOVING PRODUCT ANALYSIS")
    print("----------------------------")

    print("Slow-moving products:", len(results))

    if results:
        print(pd.DataFrame(results).to_string(index=False))
    else:
        print("No slow-moving products detected.")
