
from .business_analytics import analyze_sales_trends
from .expense_analysis import detect_expense_anomalies
from .profit_analysis import identify_profitable_products
from .business_insights import generate_business_insights
from .business_recommendations import generate_business_recommendations
from .business_health import analyze_business_health
'''
from .business_assistant import answer_business_question
from .business_analytics import analyze_sales_trends
from .expense_analysis import detect_expense_anomalies
from .profit_analysis import identify_profitable_products
from .business_insights import generate_business_insights
from .business_recommendations import generate_business_recommendations
from .business_health import analyze_business_health
'''

def answer_business_question(question):
    """Answer business questions using existing analytics modules."""

    if not question or not question.strip():
        return {
            "status": "error",
            "answer": "Please enter a business question."
        }

    query = question.lower().strip()

    # 1. Sales questions
    if any(word in query for word in ["sales", "revenue"]):
        results = analyze_sales_trends()

        return {
            "status": "success",
            "category": "SALES",
            "answer": (
                f"Your total recorded revenue is "
                f"{results['total_revenue']:.2f}."
            ),
            "data": results
        }

    # 2. Expense questions
    elif any(word in query for word in ["expense", "spending", "cost"]):
        results = detect_expense_anomalies()

        return {
            "status": "success",
            "category": "EXPENSES",
            "answer": (
                f"I detected {len(results)} unusual expenses. "
                "Please review these transactions."
                if results else
                "No unusual expenses were detected."
            ),
            "data": results
        }

    # 3. Profit questions
    elif any(word in query for word in ["profit", "profitable", "margin"]):
        results = identify_profitable_products()

        if results.empty:
            return {
                "status": "success",
                "category": "PROFITABILITY",
                "answer": "No profitability data is available.",
                "data": []
            }

        best_product = results.iloc[0]

        return {
            "status": "success",
            "category": "PROFITABILITY",
            "answer": (
                f"{best_product['product_name']} has the highest "
                f"estimated gross profit of "
                f"{best_product['gross_profit']:.2f}."
            ),
            "data": results.to_dict(orient="records")
        }

    # 4. Business health questions
    elif any(word in query for word in ["health", "healthy", "status"]):
        results = analyze_business_health()

        return {
            "status": "success",
            "category": "BUSINESS_HEALTH",
            "answer": (
                f"Your overall business health is "
                f"{results['overall_status']}."
            ),
            "data": results
        }

    # 5. Recommendation questions
    elif any(word in query for word in ["recommend", "suggest", "improve"]):
        results = generate_business_recommendations()

        return {
            "status": "success",
            "category": "RECOMMENDATIONS",
            "answer": (
                f"I have generated "
                f"{results['total_recommendations']} business recommendations."
            ),
            "data": results["recommendations"]
        }

    # 6. General business summary
    elif any(word in query for word in ["business", "summary", "overview"]):
        results = generate_business_insights()

        return {
            "status": "success",
            "category": "BUSINESS_OVERVIEW",
            "answer": "Here is your overall business performance summary.",
            "data": results
        }

    # 7. Unknown questions
    else:
        return {
            "status": "success",
            "category": "GENERAL",
            "answer": (
                "I can help with sales, revenue, expenses, profitability, "
                "business health and recommendations. "
                "Please ask a question related to these topics."
            ),
            "data": []
        }


if __name__ == "__main__":
    questions = [
        "Which product is most profitable?",
        "How are my sales?",
        "Are there unusual expenses?",
        "What is my business health?",
        "Give me recommendations."
    ]

    for question in questions:
        print("\nQUESTION:", question)
        result = answer_business_question(question)
        print("ANSWER:", result["answer"])
