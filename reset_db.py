
import os
import glob

files = ["users.json", "encodings.npy", "names.npy"]

print("Resetting Database...")
for f in files:
    if os.path.exists(f):
        try:
            os.remove(f)
            print(f"Deleted {f}")
        except Exception as e:
            print(f"Error deleting {f}: {e}")
    else:
        print(f"{f} not found (clean).")

print("Database reset complete. Next API run will recreate empty files.")
