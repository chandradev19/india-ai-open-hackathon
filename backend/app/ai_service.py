import logging
import random
import re
import time
from typing import Any, Optional

import httpx
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import get_settings
from app.models import Ball, Innings, Match

logger = logging.getLogger(__name__)

# Local fallback moderation terms (word-boundary matched, case-insensitive)
_BLOCKED_PATTERNS = [
    r"\bf+u+c+k+\w*",
    r"\bs+h+i+t+\w*",
    r"\bb+i+t+c+h+\w*",
    r"\ba+s+s+h+o+l+e+\w*",
    r"\bb+a+s+t+a+r+d+\w*",
    r"\bd+i+c+k+\w*",
    r"\bc+u+n+t+\w*",
    r"\bs+l+u+t+\w*",
    r"\bw+h+o+r+e+\w*",
    r"\bn+i+g+g+\w*",
    r"\bf+a+g+g+\w*",
    r"\bkill yourself\b",
    r"\bkys\b",
    r"\bi will kill you\b",
    r"\bgo die\b",
    r"\bterrorist\b",
    r"\bmotherfucker\w*",
    r"\bmf\b",
    r"\bbhenchod\w*",
    r"\bmadarchod\w*",
    r"\bchutiya\w*",
    r"\bharami\w*",
    r"\bidiot\b",
    r"\bmoron\b",
    r"\bstupid\b",
]
_COMPILED_BLOCKED = [re.compile(p, re.IGNORECASE) for p in _BLOCKED_PATTERNS]


def is_gemini_configured() -> bool:
    s = get_settings()
    return bool(s.gemini_api_key.strip() or s.openrouter_api_key.strip() or s.groq_api_key.strip())


async def _call_groq(prompt: str, system_instruction: str = "", timeout: float = 8.0) -> Optional[str]:
    settings = get_settings()
    api_key = settings.groq_api_key.strip()
    if not api_key:
        return None

    messages = []
    if system_instruction:
        messages.append({"role": "system", "content": system_instruction})
    messages.append({"role": "user", "content": prompt})

    try:
        async with httpx.AsyncClient(timeout=timeout) as client:
            resp = await client.post(
                "https://api.groq.com/openai/v1/chat/completions",
                json={
                    "model": settings.groq_model,
                    "messages": messages,
                    "temperature": 0.4,
                    "max_tokens": 180,
                },
                headers={"Authorization": f"Bearer {api_key}"},
            )
            if resp.status_code != 200:
                logger.warning("Groq API returned %s: %s", resp.status_code, resp.text[:200])
                return None
            data = resp.json()
            choices = data.get("choices") or []
            if not choices:
                return None
            text = (choices[0].get("message", {}).get("content") or "").strip()
            return text or None
    except Exception as exc:
        logger.warning("Groq API call failed: %s", exc)
        return None


async def _call_openrouter(prompt: str, system_instruction: str = "", timeout: float = 8.0) -> Optional[str]:
    settings = get_settings()
    api_key = settings.openrouter_api_key.strip()
    if not api_key:
        return None

    messages = []
    if system_instruction:
        messages.append({"role": "system", "content": system_instruction})
    messages.append({"role": "user", "content": prompt})

    try:
        async with httpx.AsyncClient(timeout=timeout) as client:
            resp = await client.post(
                "https://openrouter.ai/api/v1/chat/completions",
                json={
                    "model": settings.openrouter_model,
                    "messages": messages,
                    "temperature": 0.4,
                    "max_tokens": 180,
                },
                headers={
                    "Authorization": f"Bearer {api_key}",
                    "HTTP-Referer": "http://localhost:3000",
                    "X-Title": "Krikbuzz Live",
                },
            )
            if resp.status_code != 200:
                logger.warning("OpenRouter API returned %s: %s", resp.status_code, resp.text[:200])
                return None
            data = resp.json()
            choices = data.get("choices") or []
            if not choices:
                return None
            text = (choices[0].get("message", {}).get("content") or "").strip()
            return text or None
    except Exception as exc:
        logger.warning("OpenRouter API call failed: %s", exc)
        return None


async def _call_gemini(prompt: str, system_instruction: str = "", timeout: float = 8.0) -> Optional[str]:
    settings = get_settings()
    if settings.groq_api_key.strip():
        groq_res = await _call_groq(prompt, system_instruction=system_instruction, timeout=timeout)
        if groq_res:
            return groq_res
    api_key = settings.gemini_api_key.strip()
    if not api_key:
        return await _call_openrouter(prompt, system_instruction=system_instruction, timeout=timeout)

    url = (
        f"https://generativelanguage.googleapis.com/v1beta/models/"
        f"{settings.gemini_model}:generateContent"
    )
    payload: dict[str, Any] = {
        "contents": [{"role": "user", "parts": [{"text": prompt}]}],
        "generationConfig": {"temperature": 0.4, "maxOutputTokens": 180},
    }
    if system_instruction:
        payload["systemInstruction"] = {"parts": [{"text": system_instruction}]}

    try:
        async with httpx.AsyncClient(timeout=timeout) as client:
            resp = await client.post(
                url,
                json=payload,
                headers={"x-goog-api-key": api_key},
            )
            if resp.status_code != 200:
                logger.warning("Gemini API returned %s: %s", resp.status_code, resp.text[:200])
                return None
            data = resp.json()
            candidates = data.get("candidates") or []
            if not candidates:
                return None
            parts = candidates[0].get("content", {}).get("parts", [])
            if not parts:
                return None
            text = parts[0].get("text", "").strip()
            return text or None
    except Exception as exc:
        logger.warning("Gemini API call failed: %s", exc)
        return None


def fallback_commentary(ball_data: dict[str, Any]) -> str:
    batter = ball_data.get("batter", "The batter")
    bowler = ball_data.get("bowler", "The bowler")
    runs = int(ball_data.get("runs", 0))
    bat_runs = int(ball_data.get("batRuns", runs))
    extra_type = ball_data.get("extraType")
    wicket = bool(ball_data.get("wicket", False))
    wicket_type = ball_data.get("wicketType") or "out"

    if wicket:
        lines = [
            f"OUT! {bowler} strikes — {batter} is dismissed ({wicket_type})!",
            f"Big breakthrough! {bowler} removes {batter}, {wicket_type}.",
            f"WICKET! Pressure pays off as {bowler} gets {batter} ({wicket_type}).",
        ]
        return random.choice(lines)
    if extra_type == "wide":
        return f"Wide ball from {bowler}, strays down leg and concedes {runs} extra run(s)."
    if extra_type == "noball":
        if bat_runs >= 4:
            return f"No ball punished! {batter} hammers {bowler} for {bat_runs} plus the extra!"
        return f"No ball from {bowler}, oversteps the line — free hit coming up!"
    if extra_type in ("bye", "legbye"):
        return f"Tricky delivery from {bowler}, sneaks through for {runs} {extra_type}(s)."
    if bat_runs == 6:
        lines = [
            f"SIX! {batter} launches {bowler} way over the ropes!",
            f"MAXIMUM! Clean strike from {batter} off {bowler} into the stands!",
            f"Huge hit! {batter} deposits {bowler} deep beyond the boundary for six!",
        ]
        return random.choice(lines)
    if bat_runs == 4:
        lines = [
            f"FOUR! {batter} pierces the gap off {bowler} with crisp timing.",
            f"Cracking boundary! {batter} leans into {bowler} and finds the rope.",
            f"FOUR runs! {bowler} offers width and {batter} makes no mistake.",
        ]
        return random.choice(lines)
    if bat_runs == 0:
        lines = [
            f"Dot ball. Tight line from {bowler}, {batter} defends solidly.",
            f"No run. {bowler} hits a good length and keeps {batter} quiet.",
            f"Swing and a miss! Good pace from {bowler}, beat the outside edge.",
        ]
        return random.choice(lines)
    if bat_runs == 1:
        return f"Worked away into the gap by {batter} off {bowler} for a smart single."
    if bat_runs == 2:
        return f"Good running! {batter} pushes {bowler} through the infield for two."
    return f"Great placement from {batter} off {bowler}, they hustle back for {bat_runs}."


_LAST_AI_COMMENTARY_AT = 0.0


async def generate_ai_commentary(ball_data: dict[str, Any]) -> str:
    """Generate a single-line cricket commentary using only the given ball data."""
    global _LAST_AI_COMMENTARY_AT
    if not is_gemini_configured():
        return fallback_commentary(ball_data)

    # Preserve free-tier Gemini RPM for Ask the Match & Moderation by throttling routine ball calls
    now = time.monotonic()
    is_highlight = bool(ball_data.get("wicket")) or int(ball_data.get("batRuns", 0)) in (4, 6)
    if not is_highlight and (now - _LAST_AI_COMMENTARY_AT) < 15.0:
        return fallback_commentary(ball_data)
    _LAST_AI_COMMENTARY_AT = now

    prompt = (
        "Write exactly ONE crisp, energetic TV-broadcast style cricket commentary line "
        "(max 22 words) describing only this delivery. Do not invent any extra stats or past balls.\n"
        f"Data: bowler={ball_data.get('bowler')}, batter={ball_data.get('batter')}, "
        f"over={ball_data.get('oversDisplay')}, runs={ball_data.get('runs')}, "
        f"bat_runs={ball_data.get('batRuns')}, extra_type={ball_data.get('extraType')}, "
        f"wicket={ball_data.get('wicket')}, wicket_type={ball_data.get('wicketType')}, "
        f"score={ball_data.get('totalRuns')}/{ball_data.get('totalWickets')}."
    )
    text = await _call_gemini(
        prompt=prompt,
        system_instruction="You are a concise, accurate cricket broadcaster. Output one line only.",
        timeout=5.0,
    )
    if text:
        return text.replace("\n", " ").strip().strip('"')
    return fallback_commentary(ball_data)


def fallback_moderate_message(message: str) -> tuple[bool, str]:
    cleaned = message.strip()
    if not cleaned:
        return True, "Empty message is not allowed."
    for pattern in _COMPILED_BLOCKED:
        if pattern.search(cleaned):
            return True, "Message blocked by moderation policy (abusive or offensive language)."
    # Check excessive shouting/spam (e.g. same character repeated 12+ times)
    if re.search(r"(.)\1{11,}", cleaned):
        return True, "Message blocked as spam."
    return False, ""


async def moderate_chat_message(message: str) -> tuple[bool, str]:
    """
    Returns (is_blocked, reason).
    Always runs fast local safety filter first, then Gemini if configured.
    """
    local_blocked, local_reason = fallback_moderate_message(message)
    if local_blocked:
        return True, local_reason

    if not is_gemini_configured():
        return False, ""

    prompt = (
        "You are a sports chat moderator. Decide if the following fan chat message contains "
        "hate speech, harassment, slurs, severe profanity, threats, or spam.\n"
        "Respond strictly with either: ALLOW or BLOCK: <short reason>.\n"
        f"Message: {message}"
    )
    result = await _call_gemini(
        prompt=prompt,
        system_instruction="Respond only with ALLOW or BLOCK: <short reason>.",
        timeout=4.0,
    )
    if not result:
        return False, ""
    upper = result.upper().strip()
    if upper.startswith("BLOCK"):
        reason = result.split(":", 1)[1].strip() if ":" in result else "Blocked by AI content moderation."
        return True, reason
    return False, ""


def compute_match_stats(db: Session, match: Match) -> dict[str, Any]:
    """Compute strictly grounded statistics directly from stored DB rows."""
    innings_rows = db.scalars(
        select(Innings).where(Innings.match_id == match.id).order_by(Innings.innings_number)
    ).all()
    balls = db.scalars(
        select(Ball)
        .where(Ball.match_id == match.id, Ball.seq > match.current_start_seq)
        .order_by(Ball.seq)
    ).all()

    batters: dict[str, dict[str, Any]] = {}
    bowlers: dict[str, dict[str, Any]] = {}
    total_fours = 0
    total_sixes = 0
    total_extras = 0
    total_wickets = 0

    for b in balls:
        # Batter stats
        bs = batters.setdefault(
            b.batter,
            {"name": b.batter, "team": b.batting_team, "runs": 0, "balls": 0, "fours": 0, "sixes": 0, "out": False},
        )
        bs["runs"] += b.bat_runs
        if b.is_legal or b.extra_type == "noball":
            bs["balls"] += 1
        if b.bat_runs == 4:
            bs["fours"] += 1
            total_fours += 1
        elif b.bat_runs == 6:
            bs["sixes"] += 1
            total_sixes += 1
        if b.wicket:
            bs["out"] = True
            total_wickets += 1

        total_extras += b.extra_runs

        # Bowler stats
        bw = bowlers.setdefault(
            b.bowler,
            {"name": b.bowler, "team": b.bowling_team, "runs": 0, "legal_balls": 0, "wickets": 0, "wides": 0, "noballs": 0},
        )
        if b.extra_type not in ("bye", "legbye"):
            bw["runs"] += b.runs
        if b.is_legal:
            bw["legal_balls"] += 1
        if b.wicket and b.wicket_type != "run out":
            bw["wickets"] += 1
        if b.extra_type == "wide":
            bw["wides"] += 1
        if b.extra_type == "noball":
            bw["noballs"] += 1

    batting_list = []
    for s in batters.values():
        sr = round((s["runs"] / s["balls"]) * 100, 1) if s["balls"] > 0 else 0.0
        batting_list.append({**s, "strikeRate": sr})
    batting_list.sort(key=lambda x: (-x["runs"], x["balls"]))

    bowling_list = []
    for s in bowlers.values():
        overs_str = f"{s['legal_balls'] // 6}.{s['legal_balls'] % 6}"
        econ = round((s["runs"] / (s["legal_balls"] / 6)), 2) if s["legal_balls"] > 0 else 0.0
        bowling_list.append({**s, "overs": overs_str, "economy": econ})
    bowling_list.sort(key=lambda x: (-x["wickets"], x["economy"]))

    current_inn = next((i for i in innings_rows if i.innings_number == match.current_innings), None)
    overs_display = f"{current_inn.legal_balls // 6}.{current_inn.legal_balls % 6}" if current_inn else "0.0"
    run_rate = (
        f"{current_inn.total_runs / (current_inn.legal_balls / 6):.2f}"
        if current_inn and current_inn.legal_balls > 0
        else "0.00"
    )

    innings_summary = [
        {
            "innings": i.innings_number,
            "batting_team": i.batting_team,
            "score": f"{i.total_runs}/{i.wickets}",
            "overs": f"{i.legal_balls // 6}.{i.legal_balls % 6}",
            "run_rate": f"{i.total_runs / (i.legal_balls / 6):.2f}" if i.legal_balls > 0 else "0.00",
            "extras": i.extras,
            "target": i.target,
        }
        for i in innings_rows
    ]

    last_over_info = None
    if balls:
        last_b = balls[-1]
        over_balls = [b for b in balls if b.innings == last_b.innings and b.over == last_b.over]
        last_over_info = {
            "innings": last_b.innings,
            "over_number": last_b.over + 1,
            "bowler": last_b.bowler,
            "runs": sum(b.runs for b in over_balls),
            "wickets": sum(1 for b in over_balls if b.wicket),
            "deliveries": [b.label for b in over_balls],
        }

    return {
        "match_id": match.id,
        "title": match.title,
        "status": match.status,
        "venue": match.venue,
        "toss_info": match.toss_info,
        "result_text": match.result_text,
        "current_innings": match.current_innings,
        "current_score": f"{current_inn.total_runs}/{current_inn.wickets}" if current_inn else "0/0",
        "current_overs": overs_display,
        "current_run_rate": run_rate,
        "current_batting_team": current_inn.batting_team if current_inn else match.team_a,
        "current_striker": current_inn.striker if current_inn else "",
        "current_non_striker": current_inn.non_striker if current_inn else "",
        "current_bowler": current_inn.current_bowler if current_inn else "",
        "total_balls_recorded": len(balls),
        "total_wickets": total_wickets,
        "total_fours": total_fours,
        "total_sixes": total_sixes,
        "total_extras": total_extras,
        "innings": innings_summary,
        "last_over": last_over_info,
        "top_scorers": batting_list[:5],
        "top_bowlers": bowling_list[:5],
        "all_batters": batting_list,
        "all_bowlers": bowling_list,
    }


def _answer_from_stats_locally(question: str, stats: dict[str, Any]) -> tuple[str, bool]:
    q = question.lower().strip()

    if stats["total_balls_recorded"] == 0:
        return "No deliveries have been recorded in this match yet, so that information is currently unavailable.", True

    if any(k in q for k in ("last over", "previous over", "recent over", "this over")):
        lo = stats.get("last_over")
        if not lo:
            return "No over data is available yet.", True
        seq_str = ", ".join(lo["deliveries"])
        return (
            f"In Over {lo['over_number']} (Innings {lo['innings']}) bowled by {lo['bowler']}, "
            f"{lo['runs']} run(s) and {lo['wickets']} wicket(s) were recorded: [{seq_str}].",
            True,
        )

    if any(k in q for k in ("summarize", "summary", "overview", "recap")):
        inn_parts = [f"{i['batting_team']}: {i['score']} ({i['overs']} ov)" for i in stats["innings"]]
        top_b = stats["top_scorers"][0] if stats["top_scorers"] else None
        top_bw = stats["top_bowlers"][0] if stats["top_bowlers"] else None
        parts = [f"{stats['title']} ({stats['status']}): " + " | ".join(inn_parts) + "."]
        if top_b:
            parts.append(f"Top scorer: {top_b['name']} ({top_b['runs']} off {top_b['balls']}).")
        if top_bw:
            parts.append(f"Top bowler: {top_bw['name']} ({top_bw['wickets']}/{top_bw['runs']}).")
        return " ".join(parts), True

    if any(k in q for k in ("top scorer", "highest scorer", "most runs", "leading run", "best batter", "best batsman")):
        top = stats["top_scorers"][0] if stats["top_scorers"] else None
        if not top:
            return "Batting statistics are unavailable right now.", True
        return (
            f"The top scorer is {top['name']} ({top['team']}) with {top['runs']} runs off "
            f"{top['balls']} balls (SR {top['strikeRate']}, {top['fours']} fours, {top['sixes']} sixes).",
            True,
        )

    if any(k in q for k in ("most wickets", "top bowler", "best bowler", "leading wicket", "highest wicket")):
        top = stats["top_bowlers"][0] if stats["top_bowlers"] else None
        if not top:
            return "Bowling statistics are unavailable right now.", True
        return (
            f"The leading bowler is {top['name']} ({top['team']}) with {top['wickets']} wicket(s) "
            f"in {top['overs']} overs (conceding {top['runs']} runs, Econ {top['economy']}).",
            True,
        )

    if "run rate" in q or "crr" in q:
        return (
            f"The current run rate for {stats['current_batting_team']} is {stats['current_run_rate']} "
            f"({stats['current_score']} in {stats['current_overs']} overs).",
            True,
        )

    if "wicket" in q and any(k in q for k in ("how many", "fallen", "lost", "total", "down")):
        curr_wickets = stats["current_score"].split("/")[1]
        return (
            f"In the current innings, {stats['current_batting_team']} have lost {curr_wickets} wicket(s) "
            f"(score: {stats['current_score']} in {stats['current_overs']} overs). "
            f"Total wickets fallen across the match: {stats['total_wickets']}.",
            True,
        )

    if any(k in q for k in ("score", "overs", "status")):
        return (
            f"{stats['title']} is currently {stats['status']}. "
            f"{stats['current_batting_team']}: {stats['current_score']} in {stats['current_overs']} overs "
            f"(CRR {stats['current_run_rate']}).",
            True,
        )

    if any(k in q for k in ("six", "6s", "four", "4s", "boundar")):
        return (
            f"So far in the match there have been {stats['total_fours']} four(s) and {stats['total_sixes']} six(es).",
            True,
        )

    if "extra" in q:
        return f"There have been {stats['total_extras']} extra run(s) conceded so far in this match.", True

    if any(k in q for k in ("weather", "ticket", "umpire", "stadium capacity", "crowd", "pitch report", "injury")):
        return "That information is unavailable in the stored match data.", True

    if any(k in q for k in ("venue", "where", "stadium")):
        return f"This match is being played at {stats['venue']}.", True

    if "toss" in q:
        return stats["toss_info"] or "Toss information is unavailable in the database.", True

    if any(k in q for k in ("batting", "crease", "striker", "who is batting")):
        return (
            f"Currently at the crease for {stats['current_batting_team']}: "
            f"{stats['current_striker']} (striker) and {stats['current_non_striker']} (non-striker), "
            f"facing {stats['current_bowler']}.",
            True,
        )

    # Check if user asked about a specific player in DB
    for b in stats["all_batters"]:
        if b["name"].lower() in q:
            return (
                f"{b['name']} ({b['team']}): {b['runs']} runs off {b['balls']} balls "
                f"({b['fours']} fours, {b['sixes']} sixes, SR {b['strikeRate']}).",
                True,
            )
    for bw in stats["all_bowlers"]:
        if bw["name"].lower() in q:
            return (
                f"{bw['name']} ({bw['team']}): {bw['wickets']} wicket(s) in {bw['overs']} overs, "
                f"{bw['runs']} runs conceded (Econ {bw['economy']}).",
                True,
            )

    return (
        "I can only answer questions backed by stored match data (score, run rate, wickets, top scorer, "
        "top bowler, boundaries, extras, venue, toss, or active players). That specific information is unavailable.",
        True,
    )


async def answer_match_question(db: Session, match: Match, question: str) -> dict[str, Any]:
    stats = compute_match_stats(db, match)

    if is_gemini_configured():
        import json

        system_prompt = (
            "You are 'Ask the Match', a strictly grounded AI cricket analyst for Krikbuzz Live. "
            "ONLY use the facts inside the JSON match stats provided below. "
            "NEVER invent statistics, players, scores, weather, umpires, or external facts. "
            "If the JSON does not contain the answer, clearly state that the information is unavailable in the stored match data. "
            "Keep answers concise (1-3 sentences)."
        )
        prompt = f"MATCH STATS JSON:\n{json.dumps(stats)}\n\nUSER QUESTION: {question}"
        ai_text = await _call_gemini(prompt=prompt, system_instruction=system_prompt, timeout=8.0)
        if ai_text:
            return {
                "matchId": match.id,
                "question": question,
                "answer": ai_text,
                "grounded": True,
                "source": "groq" if get_settings().groq_api_key.strip() else "gemini",
                "stats_snapshot": {
                    "current_score": stats["current_score"],
                    "current_overs": stats["current_overs"],
                    "current_run_rate": stats["current_run_rate"],
                    "total_balls_recorded": stats["total_balls_recorded"],
                },
            }

    answer, grounded = _answer_from_stats_locally(question, stats)
    return {
        "matchId": match.id,
        "question": question,
        "answer": answer,
        "grounded": grounded,
        "source": "database_grounded_engine",
        "stats_snapshot": {
            "current_score": stats["current_score"],
            "current_overs": stats["current_overs"],
            "current_run_rate": stats["current_run_rate"],
            "total_balls_recorded": stats["total_balls_recorded"],
        },
    }


def generate_innings_highlights(db: Session, match: Match, innings_number: int) -> list[str]:
    """Generate 3 strictly grounded highlights from stored DB stats when an innings ends (G2)."""
    stats = compute_match_stats(db, match)
    inn = next((i for i in stats["innings"] if i["innings"] == innings_number), None)
    if not inn:
        return []

    highlights = [
        f"{inn['batting_team']} finished Innings {innings_number} on {inn['score']} in {inn['overs']} overs (RR {inn['run_rate']})."
    ]
    team_batters = [b for b in stats["all_batters"] if b["team"] == inn["batting_team"]]
    if team_batters:
        top_b = team_batters[0]
        highlights.append(
            f"Top scorer: {top_b['name']} with {top_b['runs']} off {top_b['balls']} balls ({top_b['fours']}x4, {top_b['sixes']}x6)."
        )
    team_bowlers = [bw for bw in stats["all_bowlers"] if bw["team"] != inn["batting_team"]]
    if team_bowlers:
        top_bw = team_bowlers[0]
        highlights.append(
            f"Pick of the bowlers: {top_bw['name']} ({top_bw['wickets']}/{top_bw['runs']} in {top_bw['overs']} ov)."
        )
    return highlights[:3]
