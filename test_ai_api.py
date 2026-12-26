import requests
import json

questions = [
    "What is the current score?",
    "Who is the top scorer?",
    "Who has taken the most wickets?",
    "What is the run rate?",
    "How many wickets have fallen?",
    "How many boundaries have been hit?",
    "Where is the match being played?",
    "Who won the toss?",
    "Who is currently batting?",
    "What happened in the last over?"
]

print("Testing Krikbuzz AI API with Groq integration")
print("=" * 50)

for q in questions:
    print(f"\nQuestion: {q}")
    response = requests.post("http://localhost:8001/api/matches/demo/ask", json={"question": q})
    if response.status_code == 200:
        data = response.json()
        print(f"Answer: {data['answer']}")
        print(f"Source: {data['source']}")
        print(f"Grounded: {data['grounded']}")
    else:
        print(f"Error: {response.status_code}")
        print(response.text)

print("\n" + "=" * 50)
print("API Testing Complete")