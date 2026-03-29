# Secure Face Recognition System - Setup & Usage

## Prerequisites
- **Python 3.8+**
- **Python 3.8+**
- **OpenCV**: Installed automatically via `requirements.txt`.
- **Note**: `dlib` and `CMake` are **NO LONGER REQUIRED**. The system now uses OpenCV's DNN module for face recognition.

## Installation

1.  **Install Prerequisites**:
    - Install CMake and ensure it's in your system PATH.
    - Install Visual Studio Build Tools (Desktop C++ workload).

2.  **Run the Project**:
    - Double-click **`run_app.bat`**.
    - This script will automatically:
        - Install Python dependencies (`face_recognition`, `opencv-python`, etc.)
        - Launch the application.

    *Alternative Manual Steps:*
    ```bash
    pip install -r requirements.txt
    python download_models.py
    python main.py
    ```

## Usage

1.  **Register a User**:
    - Select Option `1`.
    - Enter a username.
    - Look at the camera.
    - The system will detect your face, encrypt the features, and store them securely.

2.  **Authenticate**:
    - Select Option `2`.
    - Look at the camera.
    - The system will detect your face, decrypt stored data, and match it against your real-time face.

## Project Structure
- `main.py`: Entry point and CLI interface.
- `security.py`: Contains the Chaos-based encryption/decryption logic.
- `face_ops.py`: Handles face detection and encoding using `face_recognition` library.
- `requirements.txt`: List of dependencies.
- `run_app.bat`: Helper script for easy run.
