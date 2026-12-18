
import pandas as pd

from .business_analytics import analyze_sales_trends
from .expense_analysis import load_expense_data, detect_expense_anomalies
from .profit_analysis import identify_profitable_products


def generate_business_insights():
    """Combine sales, expenses and product profitability."""

    # Sales analysis
    sales = analyze_sales_trends()
    total_revenue = sales["total_revenue"]

    # Expense analysis
    expenses = load_expense_data()
    total_expenses = float(expenses["amount"].sum())

    expense_by_category = (
        expenses.groupby("expense_category")["amount"]
        .sum()
        .sort_values(ascending=False)
    )

    # Product profitability
    products = identify_profitable_products()
    total_gross_profit = float(products["gross_profit"].sum())

    # Estimated result after recorded expenses
    estimated_net_profit = total_gross_profit - total_expenses

    gross_margin = (
        (total_gross_profit / total_revenue) * 100
        if total_revenue > 0 else 0
    )

    net_margin = (
        (estimated_net_profit / total_revenue) * 100
        if total_revenue > 0 else 0
    )

    # Expense anomalies
    anomalies = detect_expense_anomalies()

    # Best-performing products
    top_profit_product = products.iloc[0]
    top_revenue_product = products.loc[
        products["total_revenue"].idxmax()
    ]

    return {
        "total_revenue": round(total_revenue, 2),
        "total_recorded_expenses": round(total_expenses, 2),
        "estimated_gross_profit": round(total_gross_profit, 2),
        "estimated_net_profit_after_recorded_expenses": round(
            estimated_net_profit, 2
        ),
        "gross_profit_margin_percent": round(gross_margin, 2),
        "estimated_net_margin_percent": round(net_margin, 2),
        "expense_anomalies_detected": len(anomalies),
        "highest_expense_category": {
            "category": str(expense_by_category.idxmax()),
            "amount": round(float(expense_by_category.max()), 2)
        },
        "most_profitable_product": {
            "product_name": str(top_profit_product["product_name"]),
            "gross_profit": round(float(top_profit_product["gross_profit"]), 2)
        },
        "highest_revenue_product": {
            "product_name": str(top_revenue_product["product_name"]),
            "revenue": round(float(top_revenue_product["total_revenue"]), 2)
        }
    }


if __name__ == "__main__":
    insights = generate_business_insights()

    print("\nBUSINESS PERFORMANCE INSIGHTS")
    print("-----------------------------")

    for key, value in insights.items():
        print(f"{key}: {value}")
