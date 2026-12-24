from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth import hash_password
from app.config import get_settings
from app.models import Innings, Match, User

TEAM_A_BATTERS = [
    "R. Sharma",
    "V. Kohli",
    "S. Yadav",
    "S. Gill",
    "H. Pandya",
    "R. Pant",
    "R. Jadeja",
    "A. Patel",
    "K. Yadav",
    "J. Bumrah",
    "M. Siraj",
]

TEAM_B_BATTERS = [
    "T. Head",
    "M. Marsh",
    "G. Maxwell",
    "M. Stoinis",
    "T. David",
    "J. Inglis",
    "P. Cummins",
    "M. Starc",
    "A. Zampa",
    "J. Hazlewood",
    "N. Ellis",
]

TEAM_A_BOWLERS = ["J. Bumrah", "M. Siraj", "H. Pandya", "A. Patel", "K. Yadav", "R. Jadeja"]
TEAM_B_BOWLERS = ["M. Starc", "P. Cummins", "J. Hazlewood", "A. Zampa", "G. Maxwell", "N. Ellis"]


def seed_admin_and_demo(db: Session) -> Match:
    settings = get_settings()

    # 1. Seed default Admin account
    admin = db.scalar(select(User).where(User.email == settings.admin_email.lower()))
    if not admin:
        admin = User(
            name=settings.admin_name,
            email=settings.admin_email.lower(),
            password_hash=hash_password(settings.admin_password),
            role="admin",
        )
        db.add(admin)
        db.flush()

    # 2. Seed demo match
    demo = db.get(Match, settings.demo_match_id)
    if not demo:
        demo = Match(
            id=settings.demo_match_id,
            title="India vs Australia – Live T20",
            series="Krikbuzz Live Champions Trophy",
            venue="M. Chinnaswamy Stadium, Bengaluru",
            format="T20",
            max_overs=20,
            team_a="India",
            team_a_code="IND",
            team_b="Australia",
            team_b_code="AUS",
            status="live",
            current_innings=1,
            toss_info="India won the toss and elected to bat first.",
            result_text="",
            is_simulating=True,
            last_seq=0,
            match_number=1,
        )
        db.add(demo)
        db.flush()

        innings_1 = Innings(
            match_id=demo.id,
            innings_number=1,
            batting_team="India",
            batting_code="IND",
            bowling_team="Australia",
            bowling_code="AUS",
            total_runs=0,
            wickets=0,
            legal_balls=0,
            extras=0,
            striker=TEAM_A_BATTERS[0],
            non_striker=TEAM_A_BATTERS[1],
            current_bowler=TEAM_B_BOWLERS[0],
            is_completed=False,
        )
        db.add(innings_1)
        db.flush()

    db.commit()
    db.refresh(demo)
    return demo
