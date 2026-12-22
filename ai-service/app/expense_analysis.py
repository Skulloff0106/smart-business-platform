
import pandas as pd
import numpy as np
from pathlib import Path


DATA_PATH = (
    Path(__file__).resolve().parent.parent
    / "data"
    / "expenses.csv"
)

ANOMALY_THRESHOLD = 1.8


def load_expense_data():
    """Load and validate expense data."""

    if not DATA_PATH.exists():
        raise FileNotFoundError(
            f"Expense dataset not found: {DATA_PATH}"
        )

    df = pd.read_csv(DATA_PATH)

    required_columns = [
        "date",
        "expense_category",
        "description",
        "amount"
    ]

    for column in required_columns:
        if column not in df.columns:
            raise ValueError(
                f"Missing required column: {column}"
            )

    df["date"] = pd.to_datetime(
        df["date"], errors="coerce"
    )

    df["amount"] = pd.to_numeric(
        df["amount"], errors="coerce"
    )

    df = df.dropna(
        subset=["date", "expense_category", "amount"]
    )

    df = df[df["amount"] >= 0]

    if df.empty:
        raise ValueError("No valid expense records found.")

    return df


def detect_expense_anomalies():
    """Detect unusually high expenses by category."""

    df = load_expense_data()

    anomalies = []

    for category, category_data in df.groupby(
        "expense_category"
    ):

        amounts = category_data["amount"]

        mean = amounts.mean()
        std = amounts.std(ddof=0)

        if std == 0:
            continue

        for index, row in category_data.iterrows():

            z_score = (row["amount"] - mean) / std

            if z_score >= ANOMALY_THRESHOLD:

                anomalies.append({
                    "date": row["date"].strftime("%Y-%m-%d"),
                    "expense_category": category,
                    "description": row["description"],
                    "actual_amount": round(
                        float(row["amount"]), 2
                    ),
                    "average_amount": round(
                        float(mean), 2
                    ),
                    "z_score": round(
                        float(z_score), 2
                    ),
                    "anomaly_type": "HIGH_EXPENSE"
                })

    return anomalies


if __name__ == "__main__":

    results = detect_expense_anomalies()

    print("\nEXPENSE ANOMALY DETECTION")
    print("------------------------")

    print("Total anomalies detected:", len(results))

    if results:
        print(
            pd.DataFrame(results).to_string(index=False)
        )
    else:
        print("No unusual expenses detected.")
