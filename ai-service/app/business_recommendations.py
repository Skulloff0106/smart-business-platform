
from .business_analytics import analyze_sales_trends
from .expense_analysis import detect_expense_anomalies
from .profit_analysis import identify_profitable_products
from .slow_moving import detect_slow_moving_products


def generate_business_recommendations():
    """Generate actionable recommendations from business analysis."""

    recommendations = []

    # 1. Sales performance recommendations
    sales = analyze_sales_trends()
    monthly_sales = sales["monthly_trends"]

    if len(monthly_sales) >= 2:
        latest_sales = monthly_sales[-1]["sales"]
        previous_sales = monthly_sales[-2]["sales"]

        if previous_sales > 0:
            change = (
                (latest_sales - previous_sales)
                / previous_sales
            ) * 100

            if change < -10:
                recommendations.append({
                    "category": "SALES",
                    "priority": "HIGH",
                    "recommendation": (
                        "Sales have declined significantly. "
                        "Review marketing campaigns and customer demand."
                    ),
                    "reason": f"Monthly sales declined by {abs(change):.2f}%."
                })

            elif change > 10:
                recommendations.append({
                    "category": "SALES",
                    "priority": "MEDIUM",
                    "recommendation": (
                        "Sales are growing. Consider increasing "
                        "inventory for high-demand products."
                    ),
                    "reason": f"Monthly sales increased by {change:.2f}%."
                })

    # 2. Expense recommendations
    expense_anomalies = detect_expense_anomalies()

    for anomaly in expense_anomalies:
        recommendations.append({
            "category": "EXPENSE",
            "priority": "HIGH",
            "recommendation": (
                f"Review the unusual {anomaly['expense_category']} expense."
            ),
            "reason": (
                f"{anomaly['description']} recorded "
                f"{anomaly['actual_amount']}, with a Z-score "
                f"of {anomaly['z_score']}."
            )
        })

    # 3. Product profitability recommendations
    products = identify_profitable_products()

    if not products.empty:
        best_product = products.iloc[0]

        recommendations.append({
            "category": "PROFITABILITY",
            "priority": "MEDIUM",
            "recommendation": (
                f"Focus on maintaining and growing sales of "
                f"{best_product['product_name']}."
            ),
            "reason": (
                f"It currently has the highest estimated gross profit "
                f"of {best_product['gross_profit']:.2f}."
            )
        })

        low_margin_products = products[
            products["profit_margin_percent"] < 20
        ]

        for _, product in low_margin_products.iterrows():
            recommendations.append({
                "category": "PROFITABILITY",
                "priority": "MEDIUM",
                "recommendation": (
                    f"Review pricing and costs for {product['product_name']}."
                ),
                "reason": (
                    f"Estimated gross profit margin is only "
                    f"{product['profit_margin_percent']:.2f}%."
                )
            })

    # 4. Slow-moving inventory recommendations
    slow_products = detect_slow_moving_products()

    for product in slow_products:
        recommendations.append({
            "category": "INVENTORY",
            "priority": "MEDIUM",
            "recommendation": (
                f"Review inventory levels for {product['product_name']}."
            ),
            "reason": "This product has been identified as slow-moving."
        })

    # 5. General recommendation if no issues are detected
    if not recommendations:
        recommendations.append({
            "category": "GENERAL",
            "priority": "LOW",
            "recommendation": (
                "Continue monitoring sales, expenses and inventory."
            ),
            "reason": "No major business issues were identified."
        })

    return {
        "total_recommendations": len(recommendations),
        "recommendations": recommendations
    }


if __name__ == "__main__":
    results = generate_business_recommendations()

    print("\nAI BUSINESS RECOMMENDATIONS")
    print("--------------------------")
    print("Total recommendations:", results["total_recommendations"])

    for index, item in enumerate(results["recommendations"], start=1):
        print(f"\n{index}. {item['category']} - {item['priority']}")
        print("Recommendation:", item["recommendation"])
        print("Reason:", item["reason"])
