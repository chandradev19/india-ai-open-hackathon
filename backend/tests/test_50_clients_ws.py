import time
from contextlib import ExitStack

from tests.conftest import admin_token


def test_50_simultaneous_websocket_clients_receive_ball_under_1s(client):
    adm_tok = admin_token(client)
    # Seed 1 ball first so replay completes cleanly
    client.post(
        "/api/matches/demo/simulate",
        json={"action": "step", "count": 1},
        headers={"Authorization": f"Bearer {adm_tok}"},
    )

    with ExitStack() as stack:
        sockets = []
        for _ in range(50):
            ws = stack.enter_context(client.websocket_connect("/ws?matchId=demo&since=0"))
            # Drain replay until replay_complete
            while True:
                msg = ws.receive_json()
                if msg["type"] == "replay_complete":
                    break
            sockets.append(ws)

        # Broadcast 1 live ball to all 50 simultaneous clients and measure fan-out latency
        t0 = time.perf_counter()
        resp = client.post(
            "/api/matches/demo/simulate",
            json={"action": "step", "count": 1},
            headers={"Authorization": f"Bearer {adm_tok}"},
        )
        assert resp.status_code == 200
        expected_seq = resp.json()["generated_balls"][0]["seq"]

        received_seqs = []
        for ws in sockets:
            while True:
                msg = ws.receive_json()
                if msg["type"] == "ball":
                    received_seqs.append(msg["seq"])
                    break
        elapsed = time.perf_counter() - t0

        assert len(received_seqs) == 50
        assert all(s == expected_seq for s in received_seqs)
        assert elapsed < 1.0, f"50-client fan-out took {elapsed:.3f}s (expected < 1.0s)"
