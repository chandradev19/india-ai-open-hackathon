from types import SimpleNamespace

import pytest

from app import ai_service
from tests.conftest import admin_token, signup_and_token


@pytest.mark.asyncio
async def test_gemini_api_key_is_sent_in_header_not_url(monkeypatch):
    captured = {}

    class MockResponse:
        status_code = 200

        @staticmethod
        def json():
            return {"candidates": [{"content": {"parts": [{"text": "Grounded reply"}]}}]}

    class MockClient:
        def __init__(self, **_kwargs):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, *_args):
            return None

        async def post(self, url, json, headers):
            captured.update(url=url, headers=headers)
            return MockResponse()

    monkeypatch.setattr(
        ai_service,
        "get_settings",
        lambda: SimpleNamespace(gemini_api_key="test-secret", gemini_model="gemini-3.8-flash", groq_api_key=""),
    )
    monkeypatch.setattr(ai_service.httpx, "AsyncClient", MockClient)

    assert await ai_service._call_gemini("test prompt") == "Grounded reply"
    assert "test-secret" not in captured["url"]
    assert captured["headers"]["x-goog-api-key"] == "test-secret"


def test_chat_moderation_blocks_abuse_with_422(client):
    tok = signup_and_token(client, "Chat Fan", "chatfan@example.com")
    ok = client.post(
        "/api/matches/demo/chat",
        json={"text": "What a cover drive from Kohli!"},
        headers={"Authorization": f"Bearer {tok}"},
    )
    assert ok.status_code == 201

    blocked = client.post(
        "/api/matches/demo/chat",
        json={"message": "You are a fucking idiot"},
        headers={"Authorization": f"Bearer {tok}"},
    )
    assert blocked.status_code == 422


def test_chat_rate_limit_5_per_10_seconds(client):
    tok = signup_and_token(client, "Fast Typer", "fast@example.com")
    for i in range(5):
        r = client.post(
            "/api/matches/demo/chat",
            json={"message": f"Go India! #{i + 1}"},
            headers={"Authorization": f"Bearer {tok}"},
        )
        assert r.status_code == 201

    r6 = client.post(
        "/api/matches/demo/chat",
        json={"message": "One too many!"},
        headers={"Authorization": f"Bearer {tok}"},
    )
    assert r6.status_code == 429


def test_ask_the_match_is_grounded(client):
    adm_tok = admin_token(client)
    client.post(
        "/api/matches/demo/simulate",
        json={"action": "step", "count": 6},
        headers={"Authorization": f"Bearer {adm_tok}"},
    )

    r_score = client.post(
        "/api/matches/demo/ask",
        json={"question": "What is the current run rate?"},
    )
    assert r_score.status_code == 200
    assert r_score.json()["grounded"] is True
    assert "run rate" in r_score.json()["answer"].lower()

    r_unavail = client.post(
        "/api/matches/demo/ask",
        json={"question": "What is the weather forecast tomorrow?"},
    )
    assert r_unavail.status_code == 200
    assert "unavailable" in r_unavail.json()["answer"].lower()
