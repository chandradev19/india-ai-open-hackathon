from datetime import datetime
from typing import Any, Literal, Optional

from pydantic import BaseModel, EmailStr, Field, model_validator


# ---------- Health ----------
class HealthResponse(BaseModel):
    status: str = "ok"
    app: str = "Krikbuzz Live"
    database: str = "connected"
    simulator_running: bool = False
    ai_configured: bool = False
    timestamp: datetime


# ---------- Auth ----------
class SignupRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(..., min_length=6, max_length=128)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1, max_length=128)


class UserOut(BaseModel):
    id: int
    name: str
    email: str
    role: Literal["fan", "admin"]
    created_at: datetime

    model_config = {"from_attributes": True}


class AuthResponse(BaseModel):
    token: str
    access_token: str
    token_type: str = "bearer"
    user: UserOut


# ---------- Matches & Balls ----------
class InningsOut(BaseModel):
    innings_number: int
    batting_team: str
    batting_code: str
    bowling_team: str
    bowling_code: str
    total_runs: int
    wickets: int
    legal_balls: int
    overs_display: str
    run_rate: str
    extras: int
    target: Optional[int] = None
    striker: str
    non_striker: str
    current_bowler: str
    is_completed: bool


class MatchOut(BaseModel):
    id: str
    title: str
    series: str
    venue: str
    format: str
    max_overs: int
    team_a: str
    team_a_code: str
    team_b: str
    team_b_code: str
    status: str
    current_innings: int
    toss_info: str
    result_text: str
    is_simulating: bool
    last_seq: int
    current_start_seq: int = 0
    match_number: int
    innings: list[InningsOut] = []
    last_six: list[dict[str, Any]] = []
    next_predictable_over: int = 0
    batting_stats: list[dict[str, Any]] = []
    bowling_stats: list[dict[str, Any]] = []
    updated_at: datetime


class BallEvent(BaseModel):
    type: str = "ball"
    seq: int
    matchId: str
    innings: int
    over: int
    ball: int
    runs: int
    wicket: bool
    batRuns: int = 0
    extraRuns: int = 0
    extraType: Optional[str] = None
    isLegal: bool = True
    isBoundary: bool = False
    wicketType: Optional[str] = None
    dismissedPlayer: Optional[str] = None
    batter: str = ""
    nonStriker: str = ""
    bowler: str = ""
    battingTeam: str = ""
    bowlingTeam: str = ""
    totalRuns: int = 0
    totalWickets: int = 0
    oversDisplay: str = "0.0"
    runRate: str = "0.00"
    label: str = "0"
    commentary: str = ""
    overCompleted: bool = False
    inningsCompleted: bool = False
    matchCompleted: bool = False
    timestamp: str = ""


class BallsListResponse(BaseModel):
    matchId: str
    since: int
    count: int
    lastSeq: int
    balls: list[BallEvent]


# ---------- Predictions & Leaderboard ----------
class PredictionCreate(BaseModel):
    bucket: Literal["0-5", "6-10", "11+"]
    innings: Optional[int] = None
    over: Optional[int] = None


class PredictionOut(BaseModel):
    id: int
    matchId: str
    userId: int
    innings: int
    over: int
    bucket: str
    actualRuns: Optional[int] = None
    actualBucket: Optional[str] = None
    pointsAwarded: int = 0
    isScored: bool = False
    createdAt: datetime


class LeaderboardEntry(BaseModel):
    rank: int
    userId: int
    username: str
    totalPoints: int
    correctPredictions: int
    adjacentPredictions: int
    totalPredictions: int


class LeaderboardResponse(BaseModel):
    matchId: str
    entries: list[LeaderboardEntry]


# ---------- Chat ----------
class ChatCreate(BaseModel):
    text: Optional[str] = Field(default=None, max_length=500)
    message: Optional[str] = Field(default=None, max_length=500)

    @model_validator(mode="after")
    def require_text_or_message(self):
        content = (self.text or self.message or "").strip()
        if not content:
            raise ValueError("Either 'text' or 'message' is required.")
        self.text = content
        self.message = content
        return self


class ChatMessageOut(BaseModel):
    id: int
    matchId: str
    userId: int
    username: str
    message: str
    createdAt: datetime


class ChatListResponse(BaseModel):
    matchId: str
    messages: list[ChatMessageOut]


# ---------- Ask the Match ----------
class AskRequest(BaseModel):
    question: str = Field(..., min_length=2, max_length=500)


class AskResponse(BaseModel):
    matchId: str
    question: str
    answer: str
    grounded: bool = True
    source: str = "gemini"
    stats_snapshot: dict[str, Any] = {}


# ---------- Simulation ----------
class SimulateRequest(BaseModel):
    action: Literal["start", "pause", "step", "reset"] = "step"
    count: int = Field(default=1, ge=1, le=20)


class SimulateResponse(BaseModel):
    matchId: str
    action: str
    is_simulating: bool
    last_seq: int
    generated_balls: list[BallEvent] = []
    message: str
