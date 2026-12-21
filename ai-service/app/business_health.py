
from .business_analytics import analyze_sales_trends
from .expense_analysis import detect_expense_anomalies
from .profit_analysis import identify_profitable_products
from .slow_moving import detect_slow_moving_products


def analyze_business_health():
    """Evaluate business health using sales, expenses, profitability and inventory."""

    indicators = []

    # 1. Sales health
    sales = analyze_sales_trends()
    monthly_sales = sales["monthly_trends"]

    if len(monthly_sales) >= 2:
        latest = monthly_sales[-1]["sales"]
        previous = monthly_sales[-2]["sales"]

        if previous > 0:
            change = ((latest - previous) / previous) * 100

            if change >= 0:
                status = "HEALTHY"
            elif change >= -10:
                status = "WARNING"
            else:
                status = "CRITICAL"

            indicators.append({
                "category": "SALES",
                "status": status,
                "value": round(change, 2),
                "unit": "percent_change",
                "message": f"Monthly sales changed by {change:.2f}%."
            })

    # 2. Expense health
    expense_anomalies = detect_expense_anomalies()
    anomaly_count = len(expense_anomalies)

    indicators.append({
        "category": "EXPENSES",
        "status": "HEALTHY" if anomaly_count == 0 else "WARNING",
        "value": anomaly_count,
        "unit": "anomalies",
        "message": f"{anomaly_count} unusual expenses detected."
    })

    # 3. Profitability health
    products = identify_profitable_products()

    if not products.empty:
        average_margin = products["profit_margin_percent"].mean()

        if average_margin >= 20:
            status = "HEALTHY"
        elif average_margin >= 10:
            status = "WARNING"
        else:
            status = "CRITICAL"

        indicators.append({
            "category": "PROFITABILITY",
            "status": status,
            "value": round(float(average_margin), 2),
            "unit": "average_profit_margin_percent",
            "message": (
                f"Average estimated gross profit margin is "
                f"{average_margin:.2f}%."
            )
        })

    # 4. Inventory health
    slow_products = detect_slow_moving_products()
    slow_count = len(slow_products)

    indicators.append({
        "category": "INVENTORY",
        "status": "HEALTHY" if slow_count == 0 else "WARNING",
        "value": slow_count,
        "unit": "slow_moving_products",
        "message": f"{slow_count} slow-moving products detected."
    })

    # Overall business health
    if any(item["status"] == "CRITICAL" for item in indicators):
        overall_status = "CRITICAL"
    elif any(item["status"] == "WARNING" for item in indicators):
        overall_status = "NEEDS_ATTENTION"
    else:
        overall_status = "HEALTHY"

    return {
        "overall_status": overall_status,
        "total_indicators": len(indicators),
        "indicators": indicators
    }


if __name__ == "__main__":
    result = analyze_business_health()

    print("\nBUSINESS HEALTH REPORT")
    print("----------------------")
    print("Overall Status:", result["overall_status"])

    for item in result["indicators"]:
        print(f"\n{item['category']} - {item['status']}")
        print("Value:", item["value"])
        print("Message:", item["message"])
