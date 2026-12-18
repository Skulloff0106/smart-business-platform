
import pandas as pd
from pathlib import Path


BASE_DIR = Path(__file__).resolve().parent.parent

SALES_PATH = BASE_DIR / "data" / "sales_daily.csv"
COST_PATH = BASE_DIR / "data" / "product_costs.csv"


def identify_profitable_products():
    """Calculate product revenue, cost, gross profit and margin."""

    if not SALES_PATH.exists():
        raise FileNotFoundError(f"Sales dataset not found: {SALES_PATH}")

    if not COST_PATH.exists():
        raise FileNotFoundError(f"Product cost dataset not found: {COST_PATH}")

    sales = pd.read_csv(SALES_PATH)
    costs = pd.read_csv(COST_PATH)

    required_sales = ["product_id", "product_name", "quantity", "total_sales"]
    required_costs = ["product_id", "unit_cost"]

    for column in required_sales:
        if column not in sales.columns:
            raise ValueError(f"Missing sales column: {column}")

    for column in required_costs:
        if column not in costs.columns:
            raise ValueError(f"Missing cost column: {column}")

    sales["quantity"] = pd.to_numeric(sales["quantity"], errors="coerce")
    sales["total_sales"] = pd.to_numeric(sales["total_sales"], errors="coerce")
    costs["unit_cost"] = pd.to_numeric(costs["unit_cost"], errors="coerce")

    sales = sales.dropna(subset=["product_id", "quantity", "total_sales"])
    costs = costs.dropna(subset=["product_id", "unit_cost"])

    if (sales["quantity"] < 0).any() or (sales["total_sales"] < 0).any():
        raise ValueError("Sales quantity and revenue cannot be negative.")

    if (costs["unit_cost"] < 0).any():
        raise ValueError("Unit cost cannot be negative.")

    if costs["product_id"].duplicated().any():
        raise ValueError("Duplicate product IDs found in cost dataset.")

    product_sales = (
        sales.groupby(["product_id", "product_name"], as_index=False)
        .agg(
            total_quantity=("quantity", "sum"),
            total_revenue=("total_sales", "sum")
        )
    )

    results = product_sales.merge(
        costs[["product_id", "unit_cost"]],
        on="product_id",
        how="left"
    )

    if results["unit_cost"].isna().any():
        missing = results.loc[
            results["unit_cost"].isna(), "product_id"
        ].unique().tolist()
        raise ValueError(f"Missing unit costs for product IDs: {missing}")

    results["total_cost"] = results["total_quantity"] * results["unit_cost"]
    results["gross_profit"] = results["total_revenue"] - results["total_cost"]

    results["profit_margin_percent"] = (
        results["gross_profit"] / results["total_revenue"].replace(0, float("nan"))
    ) * 100

    results["profit_margin_percent"] = (
        results["profit_margin_percent"].fillna(0)
    )

    results = results.sort_values(
        by="gross_profit",
        ascending=False
    )

    results["profit_rank"] = range(1, len(results) + 1)

    return results.round(2)


if __name__ == "__main__":
    profitable_products = identify_profitable_products()

    print("\nPROFITABLE PRODUCT ANALYSIS")
    print("---------------------------")
    print(profitable_products.to_string(index=False))
