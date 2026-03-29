
import requests
import json

try:
    resp = requests.get("http://localhost:8000/openapi.json")
    if resp.status_code == 200:
        schema = resp.json()
        print("Registered Paths:")
        for path in schema.get('paths', {}):
            print(path)
    else:
        print(f"Failed to get schema: {resp.status_code}")
except Exception as e:
    print(f"Error: {e}")
