
import pandas as pd
import numpy as np
from pathlib import Path


# Dataset location
DATA_PATH = (
    Path(__file__).resolve().parent.parent
    / "data"
    / "sales_daily.csv"
)

# Anomaly detection settings
LOOKBACK_DAYS = 7
ANOMALY_THRESHOLD = 2.5


def load_sales_data():
    """Load and validate sales data."""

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


def detect_sales_anomalies():
    """Detect unusually high or low daily product sales."""

    df = load_sales_data()

    anomalies = []

    for product_id, product_data in df.groupby("product_id"):

        product_name = product_data["product_name"].iloc[0]

        daily_sales = (
            product_data.groupby("date")["quantity"]
            .sum()
            .sort_index()
        )

        date_range = pd.date_range(
            start=daily_sales.index.min(),
            end=daily_sales.index.max(),
            freq="D"
        )

        daily_sales = daily_sales.reindex(
            date_range,
            fill_value=0
        )

        # Compare each day with the previous 7 days
        rolling_mean = daily_sales.shift(1).rolling(
            window=LOOKBACK_DAYS
        ).mean()

        rolling_std = daily_sales.shift(1).rolling(
            window=LOOKBACK_DAYS
        ).std(ddof=0)

        for date in daily_sales.index:

            mean = rolling_mean.loc[date]
            std = rolling_std.loc[date]
            actual = daily_sales.loc[date]

            if pd.isna(mean) or pd.isna(std):
                continue

            if std == 0:
                continue

            z_score = (actual - mean) / std

            if abs(z_score) >= ANOMALY_THRESHOLD:

                anomaly_type = (
                    "HIGH_SALES"
                    if z_score > 0
                    else "LOW_SALES"
                )

                anomalies.append({
                    "date": date.strftime("%Y-%m-%d"),
                    "product_id": product_id,
                    "product_name": product_name,
                    "actual_quantity": int(actual),
                    "expected_quantity": round(mean, 2),
                    "z_score": round(float(z_score), 2),
                    "anomaly_type": anomaly_type
                })

    return anomalies


if __name__ == "__main__":

    results = detect_sales_anomalies()

    print("\nSALES ANOMALY DETECTION")
    print("-----------------------")

    print("Total anomalies detected:", len(results))

    if results:
        print("\nANOMALY DETAILS:")
        print(
            pd.DataFrame(results).to_string(index=False)
        )
    else:
        print("\nNo unusual sales patterns detected.")
