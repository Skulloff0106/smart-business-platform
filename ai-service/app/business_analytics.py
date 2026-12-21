
import pandas as pd
from pathlib import Path


# Dataset location
DATA_PATH = (
    Path(__file__).resolve().parent.parent
    / "data"
    / "sales_daily.csv"
)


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
        "quantity",
        "total_sales"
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

    df["total_sales"] = pd.to_numeric(
        df["total_sales"], errors="coerce"
    )

    df = df.dropna(
        subset=["date", "quantity", "total_sales"]
    )

    df = df[
        (df["quantity"] >= 0)
        & (df["total_sales"] >= 0)
    ]

    if df.empty:
        raise ValueError("No valid sales records found.")

    return df


def analyze_sales_trends():
    """Analyze daily, weekly and monthly sales trends."""

    df = load_sales_data()

    # Daily sales
    daily_sales = (
        df.groupby(df["date"].dt.strftime("%Y-%m-%d"))
        ["total_sales"]
        .sum()
    )

    # Weekly sales
    weekly_sales = (
        df.set_index("date")["total_sales"]
        .resample("W")
        .sum()
    )

    # Monthly sales
    monthly_sales = (
        df.set_index("date")["total_sales"]
        .resample("ME")
        .sum()
    )

    return {
        "total_revenue": round(
            float(df["total_sales"].sum()), 2
        ),
        "daily_trends": [
            {
                "date": date,
                "sales": round(float(value), 2)
            }
            for date, value in daily_sales.items()
        ],
        "weekly_trends": [
            {
                "week_ending": date.strftime("%Y-%m-%d"),
                "sales": round(float(value), 2)
            }
            for date, value in weekly_sales.items()
        ],
        "monthly_trends": [
            {
                "month": date.strftime("%Y-%m"),
                "sales": round(float(value), 2)
            }
            for date, value in monthly_sales.items()
        ]
    }


if __name__ == "__main__":

    results = analyze_sales_trends()

    print("\nSALES TREND ANALYSIS")
    print("--------------------")

    print("Total revenue:", results["total_revenue"])

    print("\nMONTHLY SALES:")
    print(
        pd.DataFrame(
            results["monthly_trends"]
        ).to_string(index=False)
    )

    print("\nWEEKLY SALES (LATEST 5 WEEKS):")
    print(
        pd.DataFrame(
            results["weekly_trends"]
        ).tail(5).to_string(index=False)
    )
