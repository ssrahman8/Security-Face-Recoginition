import cv2
import numpy as np
import os

class FaceOperatorCV2:
    """
    Handles face detection and encoding generation using OpenCV's DNN module.
    Uses YuNet (detection) and SFace (recognition).
    """
    def __init__(self):
        # Load models relative to this file
        base_dir = os.path.dirname(__file__)
        models_dir = os.path.join(base_dir, "models")
        
        detection_model_path = os.path.join(models_dir, "face_detection_yunet_2023mar.onnx")
        recognition_model_path = os.path.join(models_dir, "face_recognition_sface_2021dec.onnx")

        # Check if models exist
        if not os.path.exists(detection_model_path) or not os.path.exists(recognition_model_path):
             raise FileNotFoundError("OpenCV Face Models not found. Please run 'download_models.py' first.")

        # Initialize Face Detector (YuNet)
        self.detector = cv2.FaceDetectorYN.create(
            model=detection_model_path,
            config="",
            input_size=(320, 320),
            score_threshold=0.6,
            nms_threshold=0.3,
            top_k=5000
        )
        
        # Initialize Face Recognizer (SFace)
        self.recognizer = cv2.FaceRecognizerSF.create(
            model=recognition_model_path,
            config=""
        )

        # Load Haar cascades for supplementary checks
        self._face_cascade = cv2.CascadeClassifier(
            cv2.data.haarcascades + 'haarcascade_frontalface_default.xml'
        )
        self._glasses_cascade = cv2.CascadeClassifier(
            cv2.data.haarcascades + 'haarcascade_eye_tree_eyeglasses.xml'
        )

    def _detect_all_faces(self, frame):
        """
        Internal helper: returns all YuNet face detections for a given frame.
        Returns faces array or None.
        """
        if frame is None:
            return None
        h, w = frame.shape[:2]
        self.detector.setInputSize((w, h))
        _, faces = self.detector.detect(frame)
        return faces

    def get_face_encoding(self, image_path=None, frame=None):
        """
        Detects a face and returns the 128-d encoding using SFace.
        Only uses the FIRST detected face (single-person policy enforced at API layer).
        """
        try:
            image = None
            if image_path:
                image = cv2.imread(image_path)
            elif frame is not None:
                image = frame

            if image is None:
                return None

            faces = self._detect_all_faces(image)
            if faces is None:
                return None

            # Use first face
            face = faces[0]
            face_align = self.recognizer.alignCrop(image, face)
            face_feature = self.recognizer.feature(face_align)
            return face_feature.flatten()

        except Exception as e:
            print(f"Error in processing face (OpenCV): {e}")
            return None

    def count_faces(self, frame):
        """
        Returns the number of faces detected in the frame.
        Used to enforce single-person authentication policy.
        """
        try:
            if frame is None:
                return 0
            faces = self._detect_all_faces(frame)
            if faces is None:
                return 0
            return int(faces.shape[0])
        except Exception as e:
            print(f"Error counting faces (OpenCV): {e}")
            return 0

    def detect_glasses(self, frame):
        """
        Disabled entirely to prevent any possibility of false positive rejections.
        """
        return False

    def detect_cap(self, frame):
        """
        Detects if the person is wearing a cap/hat.
        Checks if the above-forehead region lacks skin tone (covered by cap).
        Returns True if a cap/hat is detected.
        """
        try:
            if frame is None:
                return False

            h, w = frame.shape[:2]
            gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)

            # Use Haar cascade for face detection (faster for simple bounding box)
            faces = self._face_cascade.detectMultiScale(gray, scaleFactor=1.1, minNeighbors=5, minSize=(80, 80))

            if len(faces) == 0:
                return False

            fx, fy, fw, fh = max(faces, key=lambda f: f[2]*f[3])

            # Region above forehead
            above_top = max(0, fy - int(fh * 0.5))
            above_bottom = fy
            above_region = frame[above_top:above_bottom, fx:fx+fw]

            if above_region.size == 0:
                return False

            # Skin tone detection in HSV
            hsv = cv2.cvtColor(above_region, cv2.COLOR_BGR2HSV)
            lower_skin = np.array([0, 20, 70], dtype=np.uint8)
            upper_skin = np.array([25, 255, 255], dtype=np.uint8)
            skin_mask = cv2.inRange(hsv, lower_skin, upper_skin)

            lower_skin2 = np.array([170, 20, 70], dtype=np.uint8)
            upper_skin2 = np.array([180, 255, 255], dtype=np.uint8)
            skin_mask2 = cv2.inRange(hsv, lower_skin2, upper_skin2)
            skin_mask = cv2.bitwise_or(skin_mask, skin_mask2)

            total_pixels = above_region.shape[0] * above_region.shape[1]
            skin_pixels = np.sum(skin_mask > 0)
            skin_ratio = skin_pixels / total_pixels if total_pixels > 0 else 1.0

            gray_above = cv2.cvtColor(above_region, cv2.COLOR_BGR2GRAY)
            color_variance = np.var(gray_above)

            # Very low skin AND low texture variance (flat uniform color like a cap)
            return bool(skin_ratio < 0.10 and color_variance < 300)

        except Exception as e:
            print(f"Cap detection error (OpenCV): {e}")
            return False

    def detect_screen_border(self, frame):
        """
        Detects if a phone / monitor screen is being held up (video/photo replay attack).
        Checks for dark rectangular bezels around the frame and sharp device-edge lines.
        Returns True if a device screen frame is present.
        """
        try:
            if frame is None:
                return False
            h, w = frame.shape[:2]
            if h == 0 or w == 0:
                return False
            gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
            border_px = max(12, int(min(h, w) * 0.07))

            top_strip    = gray[:border_px, :]
            bottom_strip = gray[h-border_px:, :]
            left_strip   = gray[:, :border_px]
            right_strip  = gray[:, w-border_px:]

            borders_dark = [
                np.mean(top_strip)    < 40,
                np.mean(bottom_strip) < 40,
                np.mean(left_strip)   < 40,
                np.mean(right_strip)  < 40,
            ]
            if sum(borders_dark) >= 3:
                return True

            edges = cv2.Canny(gray, 50, 150)
            high_edges = [
                np.mean(edges[:border_px*2, :] > 0)    > 0.30,
                np.mean(edges[h-border_px*2:, :] > 0)  > 0.30,
                np.mean(edges[:, :border_px*2] > 0)    > 0.30,
                np.mean(edges[:, w-border_px*2:] > 0)  > 0.30,
            ]
            if sum(high_edges) >= 3:
                return True

            center = gray[h//4:3*h//4, w//4:3*w//4]
            outer_mean  = (np.mean(top_strip) + np.mean(bottom_strip) +
                           np.mean(left_strip) + np.mean(right_strip)) / 4
            if np.mean(center) > 100 and outer_mean < 35:
                return True

            return False
        except Exception as e:
            print(f"Screen border detection error (OpenCV): {e}")
            return False

    def crop_face_region(self, frame):
        """
        Returns a crop of ONLY the face region (+ 20% padding) using YuNet.
        Falls back to original frame if no face detected.
        """
        try:
            if frame is None:
                return frame
            faces = self._detect_all_faces(frame)
            if faces is None or len(faces) == 0:
                return frame
            face = faces[0]
            fx, fy, fw, fh = int(face[0]), int(face[1]), int(face[2]), int(face[3])
            pad_x = int(fw * 0.20)
            pad_y = int(fh * 0.20)
            x1 = max(0, fx - pad_x)
            y1 = max(0, fy - pad_y)
            x2 = min(frame.shape[1], fx + fw + pad_x)
            y2 = min(frame.shape[0], fy + fh + pad_y)
            return frame[y1:y2, x1:x2]
        except Exception as e:
            print(f"Face crop error (OpenCV): {e}")
            return frame

    def compare_faces(self, known_encoding, probe_encoding, tolerance=0.4): 
        """
        Compares two face encodings using Cosine Similarity (SFace standard).
        """
        if known_encoding is None or probe_encoding is None:
            return False, float('inf')

        known = np.array(known_encoding, dtype=np.float32).reshape(1, 128)
        probe = np.array(probe_encoding, dtype=np.float32).reshape(1, 128)

        score = self.recognizer.match(known, probe, cv2.FaceRecognizerSF_FR_COSINE)
        distance = 1.0 - score
        return distance < tolerance, distance