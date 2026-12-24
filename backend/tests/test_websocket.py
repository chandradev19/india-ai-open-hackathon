from tests.conftest import admin_token


def test_websocket_replay_and_reconnect(client):
    adm_tok = admin_token(client)
    client.post(
        "/api/matches/demo/simulate",
        json={"action": "step", "count": 5},
        headers={"Authorization": f"Bearer {adm_tok}"},
    )

    # Connect with since=2 -> should replay seq 3, 4, 5 then replay_complete
    with client.websocket_connect("/ws?matchId=demo&since=2") as ws:
        replayed = []
        while True:
            msg = ws.receive_json()
            if msg["type"] == "replay_complete":
                assert msg["lastSeq"] == 5
                break
            assert msg["type"] == "ball"
            replayed.append(msg["seq"])
        assert replayed == [3, 4, 5]

        # Ping/pong health check
        ws.send_text("ping")
        pong = ws.receive_json()
        assert pong["type"] == "pong"
