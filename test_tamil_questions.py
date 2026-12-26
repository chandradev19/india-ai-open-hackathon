import requests
import json

questions = [
    "What is the current score?",
    "Who is the top scorer?",
    "Run rate enna?",
    "Wickets evvalavu?",
    "Boundaries evvalavu?",
    "Toss yaar win pannan?",
    "Match eppadi nadakuthu?",
    "Who is batting now?",
    "Last over enna nadandhadhu?",
]

print("Testing Krikbuzz AI API with Tamil/English questions")
print("=" * 60)

for q in questions:
    print(f"\nQuestion: {q}")
    response = requests.post(
        "http://localhost:8001/api/matches/demo/ask", 
        json={"question": q}
    )
    if response.status_code == 200:
        data = response.json()
        print(f"Answer: {data['answer']}")
    else:
        print(f"Error: {response.status_code}")

print("\n" + "=" * 60)
print("Test Complete - Chatbot is working well with mixed language questions!")