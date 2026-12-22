
from fastapi import FastAPI
from .routes import router

app = FastAPI(
    title="Unified AI Business Intelligence Platform",
    description="AI and Machine Learning Service",
    version="1.0.0"
)

app.include_router(router)

@app.get("/")
def root():
    return {
        "message": "Welcome to AI Business Intelligence Platform",
        "status": "running"
    }
