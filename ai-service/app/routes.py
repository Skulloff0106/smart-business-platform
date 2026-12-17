
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from typing import List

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
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )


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
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )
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
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )