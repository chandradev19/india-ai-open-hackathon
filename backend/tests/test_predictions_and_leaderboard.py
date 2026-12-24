from app.database import SessionLocal
from app.predictions import bucket_for_runs, points_for_prediction, score_over_predictions
from app.simulator import generate_next_ball
from app.models import Innings
from tests.conftest import signup_and_token


def test_bucket_and_points_rules():
    assert bucket_for_runs(0) == "0-5"
    assert bucket_for_runs(5) == "0-5"
    assert bucket_for_runs(6) == "6-10"
    assert bucket_for_runs(10) == "6-10"
    assert bucket_for_runs(11) == "11+"
    assert bucket_for_runs(24) == "11+"

    assert points_for_prediction("0-5", "0-5") == 10
    assert points_for_prediction("0-5", "6-10") == 3
    assert points_for_prediction("6-10", "11+") == 3
    assert points_for_prediction("0-5", "11+") == 0
    assert points_for_prediction("11+", "0-5") == 0


def test_prediction_lifecycle_dedup_and_leaderboard(client):
    tok1 = signup_and_token(client, "Alice", "alice@example.com")
    tok2 = signup_and_token(client, "Bob", "bob@example.com")

    # Submit prediction for over 0 (before any ball is bowled)
    r1 = client.post(
        "/api/matches/demo/predictions",
        json={"bucket": "6-10", "over": 0, "innings": 1},
        headers={"Authorization": f"Bearer {tok1}"},
    )
    assert r1.status_code == 201

    # Duplicate prediction for same user + over must fail
    r1_dup = client.post(
        "/api/matches/demo/predictions",
        json={"bucket": "0-5", "over": 0, "innings": 1},
        headers={"Authorization": f"Bearer {tok1}"},
    )
    assert r1_dup.status_code == 409

    # Bob predicts 0-5 for over 0
    r2 = client.post(
        "/api/matches/demo/predictions",
        json={"bucket": "0-5", "over": 0, "innings": 1},
        headers={"Authorization": f"Bearer {tok2}"},
    )
    assert r2.status_code == 201

    # Complete over 0 by simulating until over_completed=True
    with SessionLocal() as db:
        for _ in range(30):
            ball, _ = generate_next_ball(db, "demo")
            if ball.over_completed:
                break
        # Calling score again must be idempotent (0 newly scored)
        assert score_over_predictions(db, "demo", 1, 0) == 0

    # New prediction for started/completed over 0 must be locked
    tok3 = signup_and_token(client, "Charlie", "charlie@example.com")
    locked = client.post(
        "/api/matches/demo/predictions",
        json={"bucket": "11+", "over": 0, "innings": 1},
        headers={"Authorization": f"Bearer {tok3}"},
    )
    assert locked.status_code == 409

    # Leaderboard should now contain Alice and Bob
    lb = client.get("/api/matches/demo/leaderboard")
    assert lb.status_code == 200
    entries = lb.json()["entries"]
    assert len(entries) == 2
    assert entries[0]["rank"] == 1
    assert entries[0]["totalPredictions"] == 1


def test_prediction_targets_next_unstarted_over_and_locks_on_wide(client, monkeypatch):
    token = signup_and_token(client, "Wide Ball Fan", "wide@example.com")
    future = client.post(
        "/api/matches/demo/predictions",
        json={"bucket": "6-10", "over": 5},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert future.status_code == 409

    monkeypatch.setattr(
        "app.simulator._pick_delivery_outcome",
        lambda *_: {
            "extra_type": "wide",
            "extra_runs": 1,
            "bat_runs": 0,
            "is_legal": False,
            "wicket": False,
        },
    )
    with SessionLocal() as db:
        ball, _ = generate_next_ball(db, "demo")
        assert ball.extra_type == "wide"
        assert ball.is_legal is False

    match = client.get("/api/matches/demo").json()
    assert match["next_predictable_over"] == 1

    current_over = client.post(
        "/api/matches/demo/predictions",
        json={"bucket": "0-5", "over": 0},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert current_over.status_code == 409

    next_over = client.post(
        "/api/matches/demo/predictions",
        json={"bucket": "6-10"},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert next_over.status_code == 201
    assert next_over.json()["over"] == 1

    with SessionLocal() as db:
        innings = db.query(Innings).filter_by(match_id="demo", innings_number=1).one()
        innings.legal_balls = 6
        db.commit()
    at_over_boundary = client.get("/api/matches/demo").json()
    assert at_over_boundary["next_predictable_over"] == 1
