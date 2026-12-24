from app.database import SessionLocal
from app.simulator import generate_next_ball
from tests.conftest import admin_token, signup_and_token


def test_ball_generation_monotonic_seq_and_legal_overs(client):
    with SessionLocal() as db:
        seqs = []
        legal_count = 0
        for _ in range(15):
            ball, _ = generate_next_ball(db, "demo")
            seqs.append(ball.seq)
            if ball.is_legal:
                legal_count += 1
        assert seqs == list(range(1, 16))
        expected_overs = f"{legal_count // 6}.{legal_count % 6}"
        assert ball.overs_display == expected_overs

    # REST replay via ?since=
    r = client.get("/api/matches/demo/balls?since=5")
    assert r.status_code == 200
    data = r.json()
    assert data["since"] == 5
    assert data["count"] == 10
    assert [b["seq"] for b in data["balls"]] == list(range(6, 16))


def test_matches_endpoint_includes_demo(client):
    adm_tok = admin_token(client)
    client.post(
        "/api/matches/demo/simulate",
        json={"action": "step", "count": 3},
        headers={"Authorization": f"Bearer {adm_tok}"},
    )
    resp = client.get("/api/matches")
    assert resp.status_code == 200
    matches = resp.json()
    demo = next(m for m in matches if m["id"] == "demo")
    assert demo["last_seq"] == 3
    assert len(demo["last_six"]) == 3
    assert demo["innings"][0]["batting_team"] == "India"


def test_reset_preserves_replay_but_scopes_current_match_data(client):
    adm_tok = admin_token(client)
    fan_tok = signup_and_token(client, "Reset Fan", "reset@example.com")
    prediction = client.post(
        "/api/matches/demo/predictions",
        json={"bucket": "6-10", "over": 0},
        headers={"Authorization": f"Bearer {fan_tok}"},
    )
    assert prediction.status_code == 201

    client.post(
        "/api/matches/demo/simulate",
        json={"action": "step", "count": 2},
        headers={"Authorization": f"Bearer {adm_tok}"},
    )
    reset = client.post(
        "/api/matches/demo/simulate",
        json={"action": "reset"},
        headers={"Authorization": f"Bearer {adm_tok}"},
    )
    assert reset.status_code == 200
    assert reset.json()["last_seq"] == 2

    new_prediction = client.post(
        "/api/matches/demo/predictions",
        json={"bucket": "0-5", "over": 0},
        headers={"Authorization": f"Bearer {fan_tok}"},
    )
    assert new_prediction.status_code == 201

    client.post(
        "/api/matches/demo/simulate",
        json={"action": "step", "count": 1},
        headers={"Authorization": f"Bearer {adm_tok}"},
    )

    match = client.get("/api/matches/demo").json()
    assert match["current_start_seq"] == 2
    assert match["last_seq"] == 3
    assert [ball["seq"] for ball in match["last_six"]] == [3]

    replay = client.get("/api/matches/demo/balls?since=0").json()
    assert [ball["seq"] for ball in replay["balls"]] == [1, 2, 3]
    answer = client.post(
        "/api/matches/demo/ask",
        json={"question": "How many deliveries have been recorded?"},
    ).json()
    assert answer["stats_snapshot"]["total_balls_recorded"] == 1
