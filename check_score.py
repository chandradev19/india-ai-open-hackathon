import requests
import json

# Ask for current score
response = requests.post(
    "http://localhost:8001/api/matches/demo/ask", 
    json={"question": "What is the current score?"}
)

if response.status_code == 200:
    data = response.json()
    print("Chatbot Response:")
    print(data["answer"])
    print(f"\nSource: {data['source']}")
    print(f"Current Score: {data['stats_snapshot']['current_score']}")
    print(f"Overs: {data['stats_snapshot']['current_overs']}")
    print(f"Run Rate: {data['stats_snapshot']['current_run_rate']}")
else:
    print(f"Error: {response.status_code}")
    print(response.text)