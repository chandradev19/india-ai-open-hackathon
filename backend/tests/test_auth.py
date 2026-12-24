from tests.conftest import admin_token, signup_and_token


def test_health(client):
    resp = client.get("/api/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "ok"
    assert data["database"] == "connected"
    assert data["app"] == "Krikbuzz Live"


def test_signup_login_and_duplicate_email(client):
    signup = client.post(
        "/api/auth/signup",
        json={"name": "Rohit Fan", "email": "rohit@example.com", "password": "Password123!"},
    )
    assert signup.status_code == 201
    body = signup.json()
    assert body["token_type"] == "bearer"
    assert body["token"] == body["access_token"]
    assert body["user"]["role"] == "fan"

    dup = client.post(
        "/api/auth/signup",
        json={"name": "Rohit Fan 2", "email": "rohit@example.com", "password": "Password123!"},
    )
    assert dup.status_code == 409

    bad_login = client.post(
        "/api/auth/login",
        json={"email": "rohit@example.com", "password": "WrongPassword"},
    )
    assert bad_login.status_code == 401

    good_login = client.post(
        "/api/auth/login",
        json={"email": "rohit@example.com", "password": "Password123!"},
    )
    assert good_login.status_code == 200
    token = good_login.json()["access_token"]

    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["email"] == "rohit@example.com"


def test_rbac_blocks_fan_from_admin_endpoints(client):
    fan_tok = signup_and_token(client, "Fan User", "fan@example.com")
    adm_tok = admin_token(client)

    # Fan cannot simulate or view admin overview
    r1 = client.post(
        "/api/matches/demo/simulate",
        json={"action": "step", "count": 1},
        headers={"Authorization": f"Bearer {fan_tok}"},
    )
    assert r1.status_code == 403

    r2 = client.get("/api/admin/overview", headers={"Authorization": f"Bearer {fan_tok}"})
    assert r2.status_code == 403

    # Admin can access both
    r3 = client.post(
        "/api/matches/demo/simulate",
        json={"action": "step", "count": 2},
        headers={"Authorization": f"Bearer {adm_tok}"},
    )
    assert r3.status_code == 200
    assert len(r3.json()["generated_balls"]) == 2

    r4 = client.get("/api/admin/overview", headers={"Authorization": f"Bearer {adm_tok}"})
    assert r4.status_code == 200
    assert r4.json()["stats"]["total_balls"] == 2
