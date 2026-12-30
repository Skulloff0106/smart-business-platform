from typing import List, Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from .anomaly_detection import detect_sales_anomalies
from .business_analytics import analyze_sales_trends
from .business_assistant import answer_business_question
from .business_health import analyze_business_health
from .business_insights import generate_business_insights
from .business_recommendations import generate_business_recommendations
from .expense_analysis import detect_expense_anomalies
from .nvidia_assistant import (
    AssistantConfigurationError,
    AssistantProviderError,
    answer_with_nvidia,
)
from .profit_analysis import identify_profitable_products
from .recommendations import generate_inventory_recommendations
from .slow_moving import detect_slow_moving_products


router = APIRouter()


class InventoryItem(BaseModel):
    product_id: str
    current_stock: float = Field(ge=0)


class InventoryRequest(BaseModel):
    inventory: List[InventoryItem]
    lead_time_days: int = Field(default=7, gt=0)
    target_stock_days: int = Field(default=30, gt=0)


@router.get("/health")
def health_check():
    return {
        "status": "success",
        "service": "AI/ML Service",
        "message": "AI service is running"
    }


@router.post("/inventory/restock")
def inventory_restock(request: InventoryRequest):
    try:
        inventory_items = [
            item.model_dump()
            for item in request.inventory
        ]

        results = generate_inventory_recommendations(
            inventory_items,
            lead_time_days=request.lead_time_days,
            target_stock_days=request.target_stock_days
        )

        return {
            "status": "success",
            "total_products": len(results),
            "recommendations": results
        }

    except (ValueError, FileNotFoundError) as error:
        raise HTTPException(status_code=400, detail=str(error))


@router.get("/anomalies")
def get_sales_anomalies():
    try:
        results = detect_sales_anomalies()

        return {
            "status": "success",
            "total_anomalies": len(results),
            "anomalies": results
        }

    except (ValueError, FileNotFoundError) as error:
        raise HTTPException(status_code=400, detail=str(error))


@router.get("/inventory/slow-moving")
def get_slow_moving_products():
    try:
        results = detect_slow_moving_products()

        return {
            "status": "success",
            "total_slow_moving_products": len(results),
            "products": results
        }

    except (ValueError, FileNotFoundError) as error:
        raise HTTPException(status_code=400, detail=str(error))


# DAY 4 ENDPOINTS


@router.get("/analytics/sales-trends")
def get_sales_trends():
    try:
        results = analyze_sales_trends()

        return {
            "status": "success",
            "sales_analysis": results
        }

    except (ValueError, FileNotFoundError) as error:
        raise HTTPException(status_code=400, detail=str(error))


@router.get("/analytics/expense-anomalies")
def get_expense_anomalies():
    try:
        results = detect_expense_anomalies()

        return {
            "status": "success",
            "total_anomalies": len(results),
            "anomalies": results
        }

    except (ValueError, FileNotFoundError) as error:
        raise HTTPException(status_code=400, detail=str(error))


@router.get("/analytics/profitable-products")
def get_profitable_products():
    try:
        results = identify_profitable_products()

        return {
            "status": "success",
            "total_products": len(results),
            "products": results.to_dict(orient="records")
        }

    except (ValueError, FileNotFoundError) as error:
        raise HTTPException(status_code=400, detail=str(error))


@router.get("/analytics/business-insights")
def get_business_insights():
    try:
        results = generate_business_insights()

        return {
            "status": "success",
            "business_insights": results
        }

    except (ValueError, FileNotFoundError) as error:
        raise HTTPException(status_code=400, detail=str(error))


# DAY 5 ENDPOINTS


@router.get("/recommendations/business")
def get_business_recommendations():
    try:
        results = generate_business_recommendations()

        return {
            "status": "success",
            "total_recommendations": results["total_recommendations"],
            "recommendations": results["recommendations"]
        }

    except (ValueError, FileNotFoundError) as error:
        raise HTTPException(status_code=400, detail=str(error))


@router.get("/analytics/business-health")
def get_business_health():
    try:
        results = analyze_business_health()

        return {
            "status": "success",
            "business_health": results
        }

    except (ValueError, FileNotFoundError) as error:
        raise HTTPException(status_code=400, detail=str(error))


# DAY 6 BUSINESS ASSISTANT ENDPOINT


class BusinessQuestion(BaseModel):
    question: str
    business_context: Optional[dict] = None


@router.post("/assistant/query")
def query_business_assistant(request: BusinessQuestion):
    try:
        # Use NVIDIA when the authenticated PHP backend supplies
        # business-scoped context. Preserve legacy local behavior otherwise.
        if request.business_context is not None:
            answer = answer_with_nvidia(
                question=request.question,
                business_context=request.business_context
            )

            return {
                "success": True,
                "answer": answer
            }

        return answer_business_question(request.question)

    except AssistantConfigurationError:
        raise HTTPException(
            status_code=503,
            detail="AI assistant is not configured."
        )

    except AssistantProviderError:
        raise HTTPException(
            status_code=502,
            detail="AI provider is temporarily unavailable."
        )

    except (ValueError, FileNotFoundError) as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
from typing import List, Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from .anomaly_detection import detect_sales_anomalies
from .business_analytics import analyze_sales_trends
from .business_assistant import answer_business_question
from .business_health import analyze_business_health
from .business_insights import generate_business_insights
from .business_recommendations import generate_business_recommendations
from .expense_analysis import detect_expense_anomalies
from .nvidia_assistant import (
    AssistantConfigurationError,
    AssistantProviderError,
    answer_with_nvidia,
)
from .profit_analysis import identify_profitable_products
from .recommendations import generate_inventory_recommendations
from .slow_moving import detect_slow_moving_products


router = APIRouter()


class InventoryItem(BaseModel):
    product_id: str
    current_stock: float = Field(ge=0)


class InventoryRequest(BaseModel):
    inventory: List[InventoryItem]
    lead_time_days: int = Field(default=7, gt=0)
    target_stock_days: int = Field(default=30, gt=0)


@router.get("/health")
def health_check():
    return {
        "status": "success",
        "service": "AI/ML Service",
        "message": "AI service is running"
    }


@router.post("/inventory/restock")
def inventory_restock(request: InventoryRequest):
    try:
        inventory_items = [
            item.model_dump()
            for item in request.inventory
        ]

        results = generate_inventory_recommendations(
            inventory_items,
            lead_time_days=request.lead_time_days,
            target_stock_days=request.target_stock_days
        )

        return {
            "status": "success",
            "total_products": len(results),
            "recommendations": results
        }

    except (ValueError, FileNotFoundError) as error:
        raise HTTPException(status_code=400, detail=str(error))


@router.get("/anomalies")
def get_sales_anomalies():
    try:
        results = detect_sales_anomalies()

        return {
            "status": "success",
            "total_anomalies": len(results),
            "anomalies": results
        }

    except (ValueError, FileNotFoundError) as error:
        raise HTTPException(status_code=400, detail=str(error))


@router.get("/inventory/slow-moving")
def get_slow_moving_products():
    try:
        results = detect_slow_moving_products()

        return {
            "status": "success",
            "total_slow_moving_products": len(results),
            "products": results
        }

    except (ValueError, FileNotFoundError) as error:
        raise HTTPException(status_code=400, detail=str(error))


# DAY 4 ENDPOINTS


@router.get("/analytics/sales-trends")
def get_sales_trends():
    try:
        results = analyze_sales_trends()

        return {
            "status": "success",
            "sales_analysis": results
        }

    except (ValueError, FileNotFoundError) as error:
        raise HTTPException(status_code=400, detail=str(error))


@router.get("/analytics/expense-anomalies")
def get_expense_anomalies():
    try:
        results = detect_expense_anomalies()

        return {
            "status": "success",
            "total_anomalies": len(results),
            "anomalies": results
        }

    except (ValueError, FileNotFoundError) as error:
        raise HTTPException(status_code=400, detail=str(error))


@router.get("/analytics/profitable-products")
def get_profitable_products():
    try:
        results = identify_profitable_products()

        return {
            "status": "success",
            "total_products": len(results),
            "products": results.to_dict(orient="records")
        }

    except (ValueError, FileNotFoundError) as error:
        raise HTTPException(status_code=400, detail=str(error))


@router.get("/analytics/business-insights")
def get_business_insights():
    try:
        results = generate_business_insights()

        return {
            "status": "success",
            "business_insights": results
        }

    except (ValueError, FileNotFoundError) as error:
        raise HTTPException(status_code=400, detail=str(error))


# DAY 5 ENDPOINTS


@router.get("/recommendations/business")
def get_business_recommendations():
    try:
        results = generate_business_recommendations()

        return {
            "status": "success",
            "total_recommendations": results["total_recommendations"],
            "recommendations": results["recommendations"]
        }

    except (ValueError, FileNotFoundError) as error:
        raise HTTPException(status_code=400, detail=str(error))


@router.get("/analytics/business-health")
def get_business_health():
    try:
        results = analyze_business_health()

        return {
            "status": "success",
            "business_health": results
        }

    except (ValueError, FileNotFoundError) as error:
        raise HTTPException(status_code=400, detail=str(error))


# DAY 6 BUSINESS ASSISTANT ENDPOINT


class BusinessQuestion(BaseModel):
    question: str
    business_context: Optional[dict] = None


@router.post("/assistant/query")
def query_business_assistant(request: BusinessQuestion):
    try:
        # Use NVIDIA when the authenticated PHP backend supplies
        # business-scoped context. Preserve legacy local behavior otherwise.
        if request.business_context is not None:
            answer = answer_with_nvidia(
                question=request.question,
                business_context=request.business_context
            )

            return {
                "success": True,
                "answer": answer
            }

        return answer_business_question(request.question)

    except AssistantConfigurationError:
        raise HTTPException(
            status_code=503,
            detail="AI assistant is not configured."
        )

    except AssistantProviderError:
        raise HTTPException(
            status_code=502,
            detail="AI provider is temporarily unavailable."
        )

    except (ValueError, FileNotFoundError) as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )