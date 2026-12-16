"""FastAPI application entry point for the NEXORA BI AI service.

Only service health is exposed here. Prediction and recommendation endpoints
must be implemented by the AI team and must return real model/service results.
"""

from fastapi import FastAPI

app = FastAPI(title="NEXORA BI AI Service", version="0.1.0")


@app.get("/health", tags=["operations"])
async def health() -> dict[str, str]:
    return {"status": "healthy", "service": "nexora-ai"}
