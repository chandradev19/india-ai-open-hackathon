# Krikbuzz Live - Login Credentials

## 🚀 DEFAULT ADMIN ACCOUNT

**Email:** `admin@krikbuzz.live`  
**Password:** `AdminPass123!`  
**Role:** `admin`

## 🔐 HOW TO LOGIN

### Method 1: Frontend Web Interface
1. Open http://localhost:3001 in your browser
2. Click on "Login" button
3. Enter:
   - Email: `admin@krikbuzz.live`
   - Password: `AdminPass123!`
4. Click "Sign In"

### Method 2: API Direct Login
```bash
# Using curl
curl -X POST http://localhost:8001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@krikbuzz.live", "password": "AdminPass123!"}'

# Using Python
import requests
response = requests.post(
    "http://localhost:8001/api/auth/login",
    json={"email": "admin@krikbuzz.live", "password": "AdminPass123!"}
)
```

## 📝 CREATE NEW USER ACCOUNTS

### Create Fan Account:
```bash
curl -X POST http://localhost:8001/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Your Name",
    "email": "your@email.com",
    "password": "yourpassword"
  }'
```

### Example Test Users:
```json
{
  "name": "Test Fan",
  "email": "fan@example.com",
  "password": "FanPass123!"
}
```

## 🔑 ADMIN FEATURES

With admin account you can:
- Control match simulation (start/pause/step/reset)
- Access admin dashboard
- View all users and chat logs
- Manage system settings

## 📍 TESTING LOGIN

### Verify Admin Login Works:
```python
import requests

# Test admin login
login_data = {
    "email": "admin@krikbuzz.live",
    "password": "AdminPass123!"
}

response = requests.post("http://localhost:8001/api/auth/login", json=login_data)

if response.status_code == 200:
    print("✅ Login successful!")
    token = response.json()["token"]
    print(f"Token: {token[:30]}...")
else:
    print(f"❌ Login failed: {response.status_code}")
```

## 🛠️ TROUBLESHOOTING

### If admin login doesn't work:
1. Check if database is initialized
2. Try creating a new user:
   ```bash
   curl -X POST http://localhost:8001/api/auth/signup \
     -H "Content-Type: application/json" \
     -d '{"name": "Admin", "email": "newadmin@test.com", "password": "NewPass123!"}'
   ```

### Password Requirements:
- Minimum 8 characters
- At least 1 uppercase letter
- At least 1 lowercase letter  
- At least 1 number
- At least 1 special character

## 🌐 ACCESS URLs

- **Frontend:** http://localhost:3001
- **Backend API:** http://localhost:8001
- **API Documentation:** http://localhost:8001/docs
- **Health Check:** http://localhost:8001/api/health

---

**Note:** For production, change the default admin password in the `.env` file:
```
ADMIN_EMAIL=your@email.com
ADMIN_PASSWORD=YourSecurePassword123!
```