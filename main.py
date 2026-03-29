
import cv2
import json
import os
import numpy as np
from security import SecureFaceEncrypter
from face_ops import FaceOperator

DATA_FILE = "secure_face_db.json"

class SecureFaceSystem:
    def __init__(self):
        self.encrypter = SecureFaceEncrypter()
        self.face_ops = FaceOperator()
        self.db = self._load_db()

    def _load_db(self):
        if os.path.exists(DATA_FILE):
            try:
                with open(DATA_FILE, 'r') as f:
                    data = json.load(f)
                    return data
            except:
                return {}
        return {}

    def _save_db(self):
        with open(DATA_FILE, 'w') as f:
            json.dump(self.db, f, indent=4)

    def register_user(self):
        name = input("Enter user name: ")
        if name in self.db:
            print("User already exists!")
            return

        print("Look at the camera for registration...")
        cap = cv2.VideoCapture(0)
        
        if not cap.isOpened():
            print("Cannot open camera")
            return

        ret, frame = cap.read()
        cap.release()
        cv2.destroyAllWindows()

        if not ret:
            print("Failed to capture image.")
            return

        print("Processing image...")
        encoding = self.face_ops.get_face_encoding(frame=frame)
        
        if encoding is None:
            print("No face detected! Try again.")
            return

        print("Face detected. Encrypting data (MNC Standard Security)...")
        # Encrypt the encoding with default IPs for this CLI demo
        encrypted_encoding = self.encrypter.encrypt(encoding)
        
        # Store in DB (encrypted string)
        self.db[name] = encrypted_encoding
        self._save_db()
        print(f"User '{name}' registered securely.")

    def authenticate_user(self):
        print("Look at the camera for authentication...")
        cap = cv2.VideoCapture(0)
        
        if not cap.isOpened():
            print("Cannot open camera")
            return

        ret, frame = cap.read()
        cap.release()
        cv2.destroyAllWindows()

        if not ret:
            print("Failed to capture image.")
            return

        print("Processing image...")
        probe_encoding = self.face_ops.get_face_encoding(frame=frame)
        
        if probe_encoding is None:
            print("No face detected!")
            return

        print("Face detected. Verifying identity...")
        
        best_match = None
        min_dist = float('inf')
        
        # Iterate through DB, decrypt and compare
        for name, encrypted_data in self.db.items():
            # encrypted_data is the ciphertext string
            
            # Decrypt
            decrypted_encoding = self.encrypter.decrypt(encrypted_data)
            
            # Compare
            match, dist = self.face_ops.compare_faces(decrypted_encoding, probe_encoding)
            
            if match and dist < min_dist:
                min_dist = dist
                best_match = name

        if best_match:
            print(f"Authentication Successful! Welcome, {best_match}. (Distance: {min_dist:.4f})")
        else:
            print("Authentication Failed. User not recognized.")

def main():
    system = SecureFaceSystem()
    
    while True:
        print("\n=== Secure Face Recognition System (MNC Standard) ===")
        print("1. Register New User")
        print("2. Authenticate User")
        print("3. Exit")
        choice = input("Enter choice (1-3): ")

        if choice == '1':
            system.register_user()
        elif choice == '2':
            system.authenticate_user()
        elif choice == '3':
            print("Exiting...")
            break
        else:
            print("Invalid choice.")

if __name__ == "__main__":
    main()
