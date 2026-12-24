import os
import sys
from pathlib import Path

# Ensure backend package is importable
BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))

# Use an isolated SQLite test DB and disable background simulator loop during pytest
TEST_DB_PATH = BACKEND_DIR / "test_krikbuzz.db"
os.environ["DATABASE_URL"] = f"sqlite:///{TEST_DB_PATH}"
os.environ["SIMULATOR_ENABLED"] = "false"
os.environ["JWT_SECRET"] = "pytest-secret-key-with-at-least-32-bytes-length"
os.environ["GEMINI_API_KEY"] = ""
os.environ["ADMIN_EMAIL"] = "admin@krikbuzz.live"
os.environ["ADMIN_PASSWORD"] = "AdminPass123!"

import pytest
from fastapi.testclient import TestClient

from app.database import Base, SessionLocal, engine
from app.main import app
from app.rate_limit import chat_rate_limiter
from app.seed import seed_admin_and_demo


@pytest.fixture(autouse=True)
def clean_db():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    chat_rate_limiter.reset()
    with SessionLocal() as db:
        seed_admin_and_demo(db)
    yield


@pytest.fixture()
def client():
    with TestClient(app) as c:
        yield c


def signup_and_token(client: TestClient, name: str, email: str, password: str = "Secret123!") -> str:
    resp = client.post("/api/auth/signup", json={"name": name, "email": email, "password": password})
    assert resp.status_code == 201, resp.text
    return resp.json()["access_token"]


def admin_token(client: TestClient) -> str:
    resp = client.post(
        "/api/auth/login",
        json={"email": "admin@krikbuzz.live", "password": "AdminPass123!"},
    )
    assert resp.status_code == 200, resp.text
    return resp.json()["access_token"]
