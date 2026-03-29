
import numpy as np
import traceback
import sys
from database import db
from security import SecureFaceEncrypter
from face_ops import FaceOperator

# Redirect stdout/stderr to file with UTF-8 encoding
log_file = open("crash_debug.log", "w", encoding="utf-8")
sys.stdout = log_file
sys.stderr = log_file

print("Starting Reproduction Script...")

try:
    print("Loading DB...")
    known_encodings, known_names = db.get_all_encodings()
    print(f"Found {len(known_encodings)} users.")
except Exception as e:
    print(f"Error loading DB: {e}")
    traceback.print_exc()
    exit()

if len(known_encodings) == 0:
    print("No users in DB. 500 should not happen (API raises 404).")
    exit()

try:
    secure_encrypter = SecureFaceEncrypter()
    face_ops = FaceOperator()

    print("\nTesting Decryption and Comparison...")
    dummy_probe = np.random.rand(128).astype(np.float32)

    for i, encrypted_encoding in enumerate(known_encodings):
        name = known_names[i]
        print(f"Processing user: {name}")
        try:
            print(f"  - Encrypted length: {len(encrypted_encoding) if encrypted_encoding else 0}")
            # Test Decrypt
            decrypted = secure_encrypter.decrypt(encrypted_encoding, sender_ip="127.0.0.1", receiver_ip="127.0.0.1")
            print(f"  - Decrypted shape: {decrypted.shape}")
            
            if decrypted.shape != (128,):
                print(f"  - ERROR: Invalid shape {decrypted.shape}. Expected (128,)")
                continue
            
            # Test Compare
            print("  - Comparing...")
            is_match, distance = face_ops.compare_faces(decrypted, dummy_probe, tolerance=0.6)
            print(f"  - Result: {is_match}, Dist: {distance}")
            
        except Exception as e:
            print(f"  - CRASH processing {name}: {e}")
            traceback.print_exc()

except Exception as e:
    print(f"Global Crash: {e}")
    traceback.print_exc()

finally:
    log_file.close()
