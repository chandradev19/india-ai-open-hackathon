import requests
import json

print("Testing Login Credentials")
print("=" * 50)

# Try default admin login first
admin_credentials = {
    'email': 'admin@krikbuzz.live',
    'password': 'AdminPass123!'
}

print(f"Trying admin login: {admin_credentials['email']}")

response = requests.post('http://localhost:8001/api/auth/login', json=admin_credentials)

if response.status_code == 200:
    data = response.json()
    print("\n✅ ADMIN LOGIN SUCCESSFUL!")
    print(f"User: {data['user']['name']} ({data['user']['email']})")
    print(f"Role: {data['user']['role']}")
    print(f"Token: {data['token'][:30]}...")
    
    print("\n📋 ADMIN CREDENTIALS:")
    print(f"Email: admin@krikbuzz.live")
    print(f"Password: AdminPass123!")
    
elif response.status_code == 401:
    print("\n❌ Admin credentials don't work.")
    print("The admin user might not exist in the database yet.")
    
    print("\n🔧 Creating a test user instead...")
    
    # Create a test user
    test_user = {
        'name': 'Test Fan',
        'email': 'fan@example.com',
        'password': 'FanPass123!'
    }
    
    signup_response = requests.post('http://localhost:8001/api/auth/signup', json=test_user)
    
    if signup_response.status_code == 201:
        user_data = signup_response.json()
        print("\n✅ TEST USER CREATED!")
        print(f"Email: {user_data['user']['email']}")
        print(f"Password: FanPass123!")
        print(f"Name: {user_data['user']['name']}")
        print(f"Role: {user_data['user']['role']}")
    else:
        print(f"\n❌ Could not create test user: {signup_response.status_code}")
        print(signup_response.text)

else:
    print(f"\n❌ Unexpected error: {response.status_code}")
    print(response.text)

print("\n" + "=" * 50)
print("LOGIN OPTIONS:")
print("\n1. Use Frontend Login Form:")
print("   - Go to http://localhost:3001")
print("   - Click 'Login' or 'Sign Up'")
print("\n2. Use API Directly:")
print("   - POST http://localhost:8001/api/auth/login")
print("   - Body: {\"email\": \"...\", \"password\": \"...\"}")
print("\n3. Create New User:")
print("   - POST http://localhost:8001/api/auth/signup")
print("   - Body: {\"name\": \"...\", \"email\": \"...\", \"password\": \"...\"}")

# Try to check if there are any existing users in the database
print("\n" + "=" * 50)
print("Checking database for existing users...")

# This would require database access, but let me check the seed file
import os
if os.path.exists("backend/app/seed.py"):
    print("Found seed.py - checking for default users...")
    with open("backend/app/seed.py", "r") as f:
        content = f.read()
        if "admin@krikbuzz.live" in content:
            print("Default admin email found in seed file")
        if "AdminPass123!" in content:
            print("Default admin password found in seed file")