from datetime import datetime, timezone

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[str] = mapped_column(String(20), default="fan", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    predictions: Mapped[list["Prediction"]] = relationship(back_populates="user", cascade="all, delete-orphan")
    leaderboard_entries: Mapped[list["Leaderboard"]] = relationship(back_populates="user", cascade="all, delete-orphan")
    chat_messages: Mapped[list["ChatMessage"]] = relationship(back_populates="user", cascade="all, delete-orphan")

    __table_args__ = (
        CheckConstraint("role IN ('fan', 'admin')", name="ck_users_role"),
    )


class Match(Base):
    __tablename__ = "matches"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    series: Mapped[str] = mapped_column(String(160), default="Krikbuzz T20 Championship", nullable=False)
    venue: Mapped[str] = mapped_column(String(200), default="M. Chinnaswamy Stadium, Bengaluru", nullable=False)
    format: Mapped[str] = mapped_column(String(20), default="T20", nullable=False)
    max_overs: Mapped[int] = mapped_column(Integer, default=20, nullable=False)

    team_a: Mapped[str] = mapped_column(String(100), nullable=False)
    team_a_code: Mapped[str] = mapped_column(String(10), nullable=False)
    team_b: Mapped[str] = mapped_column(String(100), nullable=False)
    team_b_code: Mapped[str] = mapped_column(String(10), nullable=False)

    status: Mapped[str] = mapped_column(String(20), default="live", nullable=False, index=True)
    current_innings: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    toss_info: Mapped[str] = mapped_column(String(255), default="", nullable=False)
    result_text: Mapped[str] = mapped_column(String(255), default="", nullable=False)

    is_simulating: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    last_seq: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    current_start_seq: Mapped[int] = mapped_column(Integer, default=0, server_default="0", nullable=False)
    match_number: Mapped[int] = mapped_column(Integer, default=1, nullable=False)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )

    innings_list: Mapped[list["Innings"]] = relationship(
        back_populates="match", cascade="all, delete-orphan", order_by="Innings.innings_number"
    )
    balls: Mapped[list["Ball"]] = relationship(back_populates="match", cascade="all, delete-orphan")
    predictions: Mapped[list["Prediction"]] = relationship(back_populates="match", cascade="all, delete-orphan")
    leaderboard_entries: Mapped[list["Leaderboard"]] = relationship(back_populates="match", cascade="all, delete-orphan")
    chat_messages: Mapped[list["ChatMessage"]] = relationship(back_populates="match", cascade="all, delete-orphan")

    __table_args__ = (
        CheckConstraint("status IN ('upcoming', 'live', 'completed')", name="ck_matches_status"),
    )


class Innings(Base):
    __tablename__ = "innings"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    match_id: Mapped[str] = mapped_column(ForeignKey("matches.id", ondelete="CASCADE"), nullable=False, index=True)
    innings_number: Mapped[int] = mapped_column(Integer, nullable=False)
    batting_team: Mapped[str] = mapped_column(String(100), nullable=False)
    batting_code: Mapped[str] = mapped_column(String(10), nullable=False)
    bowling_team: Mapped[str] = mapped_column(String(100), nullable=False)
    bowling_code: Mapped[str] = mapped_column(String(10), nullable=False)

    total_runs: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    wickets: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    legal_balls: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    extras: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    target: Mapped[int | None] = mapped_column(Integer, nullable=True)

    striker: Mapped[str] = mapped_column(String(100), default="", nullable=False)
    non_striker: Mapped[str] = mapped_column(String(100), default="", nullable=False)
    current_bowler: Mapped[str] = mapped_column(String(100), default="", nullable=False)
    is_completed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )

    match: Mapped["Match"] = relationship(back_populates="innings_list")

    __table_args__ = (
        UniqueConstraint("match_id", "innings_number", name="uq_innings_match_number"),
    )


class Ball(Base):
    __tablename__ = "balls"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    match_id: Mapped[str] = mapped_column(ForeignKey("matches.id", ondelete="CASCADE"), nullable=False, index=True)
    seq: Mapped[int] = mapped_column(Integer, nullable=False)
    innings: Mapped[int] = mapped_column(Integer, nullable=False)
    over: Mapped[int] = mapped_column(Integer, nullable=False)
    ball: Mapped[int] = mapped_column(Integer, nullable=False)

    runs: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    bat_runs: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    extra_runs: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    extra_type: Mapped[str | None] = mapped_column(String(20), nullable=True)  # wide, noball, bye, legbye
    is_legal: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    is_boundary: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    wicket: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    wicket_type: Mapped[str | None] = mapped_column(String(40), nullable=True)
    dismissed_player: Mapped[str | None] = mapped_column(String(100), nullable=True)

    batter: Mapped[str] = mapped_column(String(100), nullable=False)
    non_striker: Mapped[str] = mapped_column(String(100), nullable=False)
    bowler: Mapped[str] = mapped_column(String(100), nullable=False)

    batting_team: Mapped[str] = mapped_column(String(100), nullable=False)
    bowling_team: Mapped[str] = mapped_column(String(100), nullable=False)

    total_runs: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    total_wickets: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    overs_display: Mapped[str] = mapped_column(String(16), default="0.0", nullable=False)
    run_rate: Mapped[str] = mapped_column(String(16), default="0.00", nullable=False)

    label: Mapped[str] = mapped_column(String(16), default="0", nullable=False)
    commentary: Mapped[str] = mapped_column(Text, default="", nullable=False)
    over_completed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    innings_completed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    match_completed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    match: Mapped["Match"] = relationship(back_populates="balls")

    __table_args__ = (
        UniqueConstraint("match_id", "seq", name="uq_balls_match_seq"),
        Index("ix_balls_match_seq", "match_id", "seq"),
        Index("ix_balls_match_innings_over", "match_id", "innings", "over"),
    )


class Prediction(Base):
    __tablename__ = "predictions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    match_id: Mapped[str] = mapped_column(ForeignKey("matches.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    innings: Mapped[int] = mapped_column(Integer, nullable=False)
    over_number: Mapped[int] = mapped_column(Integer, nullable=False)  # 0-indexed over being predicted
    bucket: Mapped[str] = mapped_column(String(10), nullable=False)  # '0-5', '6-10', '11+'

    actual_runs: Mapped[int | None] = mapped_column(Integer, nullable=True)
    actual_bucket: Mapped[str | None] = mapped_column(String(10), nullable=True)
    points_awarded: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    is_scored: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    scored_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    user: Mapped["User"] = relationship(back_populates="predictions")
    match: Mapped["Match"] = relationship(back_populates="predictions")

    __table_args__ = (
        UniqueConstraint("match_id", "user_id", "innings", "over_number", name="uq_prediction_user_over"),
        CheckConstraint("bucket IN ('0-5', '6-10', '11+')", name="ck_prediction_bucket"),
        Index("ix_predictions_scoring", "match_id", "innings", "over_number", "is_scored"),
    )


class Leaderboard(Base):
    __tablename__ = "leaderboard"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    match_id: Mapped[str] = mapped_column(ForeignKey("matches.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    username: Mapped[str] = mapped_column(String(120), nullable=False)
    total_points: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    correct_predictions: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    adjacent_predictions: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    total_predictions: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )

    user: Mapped["User"] = relationship(back_populates="leaderboard_entries")
    match: Mapped["Match"] = relationship(back_populates="leaderboard_entries")

    __table_args__ = (
        UniqueConstraint("match_id", "user_id", name="uq_leaderboard_match_user"),
        Index("ix_leaderboard_rank", "match_id", "total_points", "correct_predictions"),
    )


class ChatMessage(Base):
    __tablename__ = "chat_messages"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    match_id: Mapped[str] = mapped_column(ForeignKey("matches.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    username: Mapped[str] = mapped_column(String(120), nullable=False)
    message: Mapped[str] = mapped_column(Text, nullable=False)
    is_blocked: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    moderation_reason: Mapped[str | None] = mapped_column(String(255), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    user: Mapped["User"] = relationship(back_populates="chat_messages")
    match: Mapped["Match"] = relationship(back_populates="chat_messages")

    __table_args__ = (
        Index("ix_chat_match_created", "match_id", "created_at"),
    )
