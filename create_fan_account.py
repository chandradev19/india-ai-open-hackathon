import requests
import json
import time

print("Creating Test Fan Account...")
print("=" * 40)

# Create a unique test user
timestamp = int(time.time())
fan_data = {
    "name": "Cricket Fan",
    "email": f"fan{timestamp}@example.com",
    "password": "FanPass123!"
}

signup_response = requests.post("http://localhost:8001/api/auth/signup", json=fan_data)

if signup_response.status_code == 201:
    user_data = signup_response.json()
    print("✅ FAN ACCOUNT CREATED!")
    print(f"Email: {fan_data['email']}")
    print(f"Password: {fan_data['password']}")
    print(f"Name: {user_data['user']['name']}")
    print(f"Role: {user_data['user']['role']}")
    
    # Test login with new account
    login_response = requests.post("http://localhost:8001/api/auth/login", json={
        "email": fan_data["email"],
        "password": fan_data["password"]
    })
    
    if login_response.status_code == 200:
        print("\n✅ Login test successful!")
        token = login_response.json()["token"]
        print(f"Token: {token[:30]}...")
    else:
        print(f"\n❌ Login test failed: {login_response.status_code}")
        
else:
    print(f"❌ Could not create fan account: {signup_response.status_code}")
    print(signup_response.text)

print("\n" + "=" * 40)
print("READY TO USE CREDENTIALS:")
print("\nADMIN:")
print("  Email: admin@krikbuzz.live")
print("  Password: AdminPass123!")
print("\nFAN:")
if signup_response.status_code == 201:
    print(f"  Email: {fan_data['email']}")
    print(f"  Password: {fan_data['password']}")
else:
    print("  Email: Create your own at /api/auth/signup")
    print("  Password: Min 8 chars with uppercase, lowercase, number, special char")