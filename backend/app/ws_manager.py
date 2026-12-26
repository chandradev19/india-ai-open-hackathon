import asyncio
import logging
from collections import defaultdict
from dataclasses import dataclass, field
from typing import Any

from fastapi import WebSocket

logger = logging.getLogger(__name__)


@dataclass(eq=False)
class ClientConnection:
    websocket: WebSocket
    match_id: str
    last_sent_seq: int = 0
    lock: asyncio.Lock = field(default_factory=asyncio.Lock)


class MatchWebSocketManager:
    """
    Manages WebSocket connections per match with ordered delivery and
    sequence-based replay without missing or duplicating balls.
    """

    def __init__(self):
        self._connections: dict[str, set[ClientConnection]] = defaultdict(set)
        self._lock = asyncio.Lock()

    async def connect(
        self,
        websocket: WebSocket,
        match_id: str,
        replay_balls: list[dict[str, Any]],
        initial_seq: int = 0,
    ) -> ClientConnection:
        await websocket.accept()
        client = ClientConnection(websocket=websocket, match_id=match_id, last_sent_seq=initial_seq)

        # Hold the lock while sending replay? No, send replay first while buffering?
        # Even simpler and race-free: register client after lock? Actually if we register
        # inside lock and use client.lock around send_json, we can replay inside client.lock
        # and then any live event with seq <= client.last_sent_seq is skipped automatically.
        async with client.lock:
            async with self._lock:
                self._connections[match_id].add(client)

            try:
                for ball_event in replay_balls:
                    seq = int(ball_event.get("seq", 0))
                    if seq > client.last_sent_seq:
                        await client.websocket.send_json(ball_event)
                        client.last_sent_seq = seq
                await client.websocket.send_json(
                    {
                        "type": "replay_complete",
                        "matchId": match_id,
                        "lastSeq": client.last_sent_seq,
                    }
                )
            except Exception:
                await self.disconnect(client)
                raise

        return client

    async def disconnect(self, client: ClientConnection) -> None:
        async with self._lock:
            conns = self._connections.get(client.match_id)
            if conns and client in conns:
                conns.remove(client)
                if not conns:
                    self._connections.pop(client.match_id, None)

    async def broadcast_ball(self, match_id: str, event: dict[str, Any]) -> None:
        seq = int(event.get("seq", 0))
        async with self._lock:
            clients = list(self._connections.get(match_id, ()))

        stale: list[ClientConnection] = []
        for client in clients:
            try:
                async with client.lock:
                    if seq <= client.last_sent_seq:
                        continue
                    await client.websocket.send_json(event)
                    client.last_sent_seq = seq
            except Exception:
                stale.append(client)

        for client in stale:
            await self.disconnect(client)

    async def broadcast_event(self, match_id: str, event: dict[str, Any]) -> None:
        """Broadcast non-ball events (chat, leaderboard_update, commentary_update, match_status)."""
        async with self._lock:
            clients = list(self._connections.get(match_id, ()))

        stale: list[ClientConnection] = []
        for client in clients:
            try:
                async with client.lock:
                    await client.websocket.send_json(event)
            except Exception:
                stale.append(client)

        for client in stale:
            await self.disconnect(client)

    def connection_count(self, match_id: str | None = None) -> int:
        if match_id is not None:
            return len(self._connections.get(match_id, ()))
        return sum(len(v) for v in self._connections.values())


ws_manager = MatchWebSocketManager()
