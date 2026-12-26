import requests
import json

response = requests.get('http://localhost:8001/api/matches')
data = response.json()
match = data[0]

print("Current match status:")
print(f"Title: {match['title']}")
print(f"Status: {match['status']}")
print(f"Current Innings: {match['current_innings']}")

print("\nInnings data:")
for inning in match['innings']:
    print(f"\nInnings {inning.get('innings_number', inning.get('innings', 'N/A'))}:")
    print(f"  Batting Team: {inning.get('batting_team', 'N/A')}")
    print(f"  Total Runs: {inning.get('total_runs', 'N/A')}")
    print(f"  Wickets: {inning.get('wickets', 'N/A')}")
    print(f"  Legal Balls: {inning.get('legal_balls', 'N/A')}")
    print(f"  Extras: {inning.get('extras', 'N/A')}")
    if inning.get('target'):
        print(f"  Target: {inning.get('target')}")

print("\nLast few balls:")
if match['last_six']:
    for ball in match['last_six'][-3:]:
        print(f"  {ball.get('overs_display', 'N/A')}: {ball.get('label', 'N/A')} - {ball.get('commentary', 'N/A')}")
else:
    print("  No balls recorded yet")