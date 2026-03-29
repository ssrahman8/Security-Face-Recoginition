
import requests

try:
    print("Testing /api/clockin...")
    files = {'image': ('test.jpg', b'fake_content', 'image/jpeg')}
    resp = requests.post("http://localhost:8000/api/clockin", files=files)
    print(f"Status: {resp.status_code}")
    print(f"Response: {resp.text}")
except Exception as e:
    print(f"Error: {e}")

print("\nTesting /docs...")
try:
    resp = requests.get("http://localhost:8000/docs")
    print(f"Status: {resp.status_code}")
except Exception as e:
    print(f"Error: {e}")
