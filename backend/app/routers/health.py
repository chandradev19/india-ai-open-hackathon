from datetime import datetime, timezone

from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.ai_service import is_gemini_configured
from app.database import get_db
from app.schemas import HealthResponse
from app.simulator import simulator_service

router = APIRouter(prefix="/api", tags=["Health"])


@router.get("/health", response_model=HealthResponse)
def health_check(db: Session = Depends(get_db)):
    db_status = "connected"
    try:
        db.execute(text("SELECT 1"))
    except Exception:
        db_status = "error"

    return HealthResponse(
        status="ok" if db_status == "connected" else "degraded",
        app="Krikbuzz Live",
        database=db_status,
        simulator_running=simulator_service.is_running,
        ai_configured=is_gemini_configured(),
        timestamp=datetime.now(timezone.utc),
    )
