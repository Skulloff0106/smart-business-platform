
import pandas as pd


def load_sales_data(file_path):
    """Load sales data from a CSV file."""
    try:
        df = pd.read_csv(file_path)
        return df
    except FileNotFoundError:
        raise FileNotFoundError(f"Sales data file not found: {file_path}")


def clean_sales_data(df):
    """Clean and prepare sales data."""

    # Remove duplicate records
    df = df.drop_duplicates().copy()

    # Convert date column to datetime
    df["date"] = pd.to_datetime(df["date"], errors="coerce")

    # Convert numeric columns
    numeric_columns = [
        "quantity",
        "unit_price",
        "total_sales"
    ]

    for column in numeric_columns:
        df[column] = pd.to_numeric(df[column], errors="coerce")

    # Remove rows with missing essential values
    df = df.dropna(
        subset=["date", "product_id", "quantity", "unit_price", "total_sales"]
    )

    # Remove invalid sales records
    df = df[
        (df["quantity"] > 0) &
        (df["unit_price"] >= 0) &
        (df["total_sales"] >= 0)
    ]

    # Sort records by date
    df = df.sort_values("date").reset_index(drop=True)

    return df

if __name__ == "__main__":
    from pathlib import Path

    data_path = (
        Path(__file__).resolve().parent.parent
        / "data"
        / "sales_daily.csv"
    )

    df = load_sales_data(data_path)

    print("Original rows:", len(df))

    cleaned_df = clean_sales_data(df)

    print("Cleaned rows:", len(cleaned_df))
    print("Missing values:", cleaned_df.isnull().sum().sum())
    print("\nCleaned data preview:")
    print(cleaned_df.head())
