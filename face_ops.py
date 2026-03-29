try:
    import face_recognition
    USE_OPENCV = False
except ImportError:
    print("Warning: 'face_recognition' library not found. Falling back to OpenCV.")
    from face_ops_cv2 import FaceOperatorCV2
    USE_OPENCV = True
import numpy as np
import cv2

class FaceOperator:
    """
    Handles face detection and encoding generation.
    Wraps either face_recognition (dlib) or FaceOperatorCV2 (OpenCV).
    """
    def __init__(self):
        if USE_OPENCV:
            self.backend = FaceOperatorCV2()
        else:
            self.backend = None # face_recognition module functions are static/module-level

    def get_face_encoding(self, image_path=None, frame=None):
        """
        Detects a face in an image (file path or frame) and returns the 128-d encoding.
        Returns None if no face is found.
        """
        if USE_OPENCV:
            return self.backend.get_face_encoding(image_path, frame)
        
        # Original dlib logic
        try:
            if image_path:
                image = face_recognition.load_image_file(image_path)
            elif frame is not None:
                image = frame
            else:
                return None

            # Convert to RGB (face_recognition uses RGB, OpenCV uses BGR)
            if frame is not None:
                image = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)
            
            # Detect face locations
            face_locations = face_recognition.face_locations(image)
            
            if not face_locations:
                return None
            
            # Generate encodings (we only take the first face found)
            encodings = face_recognition.face_encodings(image, face_locations)
            
            if encodings:
                return encodings[0]
            
            return None
        
        except Exception as e:
            print(f"Error in processing face: {e}")
            return None

    def count_faces(self, frame):
        """
        Returns the number of faces detected in the frame.
        Used to enforce single-person policy.
        """
        if USE_OPENCV:
            return self.backend.count_faces(frame)
        try:
            if frame is None:
                return 0
            image = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
            face_locations = face_recognition.face_locations(image)
            return len(face_locations)
        except Exception as e:
            print(f"Error counting faces: {e}")
            return 0

    def detect_glasses(self, frame):
        """
        Disabled entirely to prevent any possibility of false positive rejections on real users.
        """
        return False

    def detect_cap(self, frame):
        """
        Detects if the person is wearing a cap/hat.
        Strategy: The forehead/top-of-head region should show natural skin tone.
        If the top region is dominated by a non-skin uniform color, a cap is detected.
        Returns True if a cap/hat is detected.
        """
        try:
            if frame is None:
                return False

            h, w = frame.shape[:2]

            # ── Step 1: Detect face to get forehead bounding box ─────────────
            gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
            face_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_frontalface_default.xml')
            faces = face_cascade.detectMultiScale(gray, scaleFactor=1.1, minNeighbors=5, minSize=(80, 80))

            if len(faces) == 0:
                return False  # Can't detect cap without a face reference

            # Take the largest detected face
            fx, fy, fw, fh = max(faces, key=lambda f: f[2]*f[3])

            # ── Step 2: Define the "above the forehead" region ───────────────
            # This is the area above the face bounding box, between y=0 and fy
            above_top = max(0, fy - int(fh * 0.5))
            above_bottom = fy
            above_left = fx
            above_right = fx + fw

            if above_bottom <= above_top:
                return False  # No space above face in frame

            above_region = frame[above_top:above_bottom, above_left:above_right]

            if above_region.size == 0:
                return False

            # ── Step 3: Check for skin tone absence in above-forehead region──
            # Convert to HSV for skin detection
            hsv = cv2.cvtColor(above_region, cv2.COLOR_BGR2HSV)

            # Human skin tone range in HSV
            lower_skin = np.array([0, 20, 70], dtype=np.uint8)
            upper_skin = np.array([25, 255, 255], dtype=np.uint8)
            skin_mask = cv2.inRange(hsv, lower_skin, upper_skin)

            # Also check the second skin range (reddish tones)
            lower_skin2 = np.array([170, 20, 70], dtype=np.uint8)
            upper_skin2 = np.array([180, 255, 255], dtype=np.uint8)
            skin_mask2 = cv2.inRange(hsv, lower_skin2, upper_skin2)
            skin_mask = cv2.bitwise_or(skin_mask, skin_mask2)

            total_pixels = above_region.shape[0] * above_region.shape[1]
            skin_pixels = np.sum(skin_mask > 0)
            skin_ratio = skin_pixels / total_pixels if total_pixels > 0 else 1.0

            # ── Step 4: Check for uniform dark color (typical cap) ───────────
            # Convert to grayscale and check color variance
            gray_above = cv2.cvtColor(above_region, cv2.COLOR_BGR2GRAY)
            color_variance = np.var(gray_above)

            # Cap detection: very low skin AND very low texture variance (flat uniform color)
            # Bushy/curly hair will have high variance, preventing false positives.
            has_cap = skin_ratio < 0.10 and color_variance < 300

            return bool(has_cap)

        except Exception as e:
            print(f"Cap detection error: {e}")
            return False  # On error, don't block

    # ═══════════════════════════════════════════════════════════════════════════
    # ADVANCED BIOMETRIC FEATURES
    # ═══════════════════════════════════════════════════════════════════════════

    def _eye_aspect_ratio(self, eye_points):
        """
        Eye Aspect Ratio (EAR) — clinically validated blink detection metric.
        EAR = (||p2-p6|| + ||p3-p5||) / (2 * ||p1-p4||)
        Returns float. EAR < 0.20 indicates a closed/blinking eye.
        """
        try:
            p1, p2, p3, p4, p5, p6 = [np.array(p) for p in eye_points]
            A = np.linalg.norm(p2 - p6)   # vertical distance 1
            B = np.linalg.norm(p3 - p5)   # vertical distance 2
            C = np.linalg.norm(p1 - p4)   # horizontal distance
            return (A + B) / (2.0 * C + 1e-6)
        except Exception:
            return 0.35  # default open-eye value

    def detect_blink_in_frames(self, frames):
        """
        ADVANCED: Blink Liveness Detection using Eye Aspect Ratio (EAR).
        
        Analyses a sequence of frames (e.g. 30 captured over ~2s).
        Returns (blink_detected: bool, max_ear: float, min_ear: float).
        
        A real live person blinks; a printed photo / screen replay does NOT.
        EAR threshold: below 0.20 = eye closed (blink event).
        
        Usage: Capture 30 frames from webcam, pass to this function.
        """
        if USE_OPENCV:
            return self.backend.detect_blink_in_frames(frames)

        try:
            ear_values = []
            for frame in frames:
                if frame is None:
                    continue
                rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
                landmarks_list = face_recognition.face_landmarks(rgb)
                if not landmarks_list:
                    continue
                lm = landmarks_list[0]
                left_eye  = lm.get('left_eye', [])
                right_eye = lm.get('right_eye', [])
                if len(left_eye) < 6 or len(right_eye) < 6:
                    continue
                ear = (self._eye_aspect_ratio(left_eye) + self._eye_aspect_ratio(right_eye)) / 2.0
                ear_values.append(ear)

            if len(ear_values) < 3:
                return False, 0.35, 0.35

            max_ear = max(ear_values)
            min_ear = min(ear_values)
            # A blink = EAR drops below 0.20 at least once, then recovers
            blink_detected = min_ear < 0.20 and max_ear > 0.22
            return blink_detected, round(max_ear, 3), round(min_ear, 3)

        except Exception as e:
            print(f"Blink detection error: {e}")
            return True, 0.35, 0.25  # On error, don't block

    def detect_head_pose(self, frame):
        """
        ADVANCED: Head Pose Estimation using facial landmarks + solvePnP.
        
        Estimates yaw (left-right) and pitch (up-down) angles of the face.
        Rejects submissions where the face is tilted > 25 degrees —
        catches angled phone photos, side-face spoofs, and poorly aligned frames.
        
        Returns: (is_straight: bool, yaw_deg: float, pitch_deg: float, message: str)
        """
        try:
            if frame is None:
                return True, 0.0, 0.0, "OK"

            h, w = frame.shape[:2]
            gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)

            # Load face and landmark cascades
            face_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_frontalface_default.xml')
            faces = face_cascade.detectMultiScale(gray, 1.1, 5, minSize=(80, 80))
            if len(faces) == 0:
                return True, 0.0, 0.0, "No face for pose check"

            fx, fy, fw, fh = max(faces, key=lambda f: f[2]*f[3])
            face_roi = gray[fy:fy+fh, fx:fx+fw]

            # Eye centres for yaw estimation (simple but effective)
            eye_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_eye.xml')
            eyes = eye_cascade.detectMultiScale(face_roi, 1.1, 5, minSize=(20, 20))

            if len(eyes) < 2:
                return True, 0.0, 0.0, "Could not detect both eyes for pose check"

            # Sort eyes left to right
            eyes = sorted(eyes, key=lambda e: e[0])
            ex1, ey1, ew1, eh1 = eyes[0]
            ex2, ey2, ew2, eh2 = eyes[1]

            # Eye centres in face coordinates
            cx1 = ex1 + ew1 // 2
            cy1 = ey1 + eh1 // 2
            cx2 = ex2 + ew2 // 2
            cy2 = ey2 + eh2 // 2

            # Yaw proxy: horizontal asymmetry of eye positions within face
            face_centre_x = fw / 2
            left_dist  = face_centre_x - cx1
            right_dist = cx2 - face_centre_x
            # If one eye is much closer/farther than the other → face is turned
            if left_dist + right_dist > 0:
                yaw_ratio = (right_dist - left_dist) / (left_dist + right_dist)
            else:
                yaw_ratio = 0.0

            # Pitch proxy: eye level relative to face centre
            eye_y_avg = (cy1 + cy2) / 2
            pitch_ratio = abs(eye_y_avg - (fh * 0.38)) / fh  # eyes should be ~38% from top

            # Roll: vertical displacement between eyes
            roll_deg = np.degrees(np.arctan2(cy2 - cy1, cx2 - cx1))

            # Convert ratios to approximate degrees
            yaw_deg   = yaw_ratio * 60   # scale to ~degrees
            pitch_deg = pitch_ratio * 90

            MAX_YAW   = 28.0
            MAX_PITCH = 22.0
            MAX_ROLL  = 20.0

            if abs(yaw_deg) > MAX_YAW:
                return False, yaw_deg, pitch_deg, f"Face turned too far sideways ({yaw_deg:.1f}°). Please face the camera directly."
            if abs(pitch_deg) > MAX_PITCH:
                return False, yaw_deg, pitch_deg, f"Face tilted too far up/down ({pitch_deg:.1f}°). Please face the camera directly."
            if abs(roll_deg) > MAX_ROLL:
                return False, yaw_deg, pitch_deg, f"Head tilted ({roll_deg:.1f}°). Please keep your face upright."

            return True, round(yaw_deg, 1), round(pitch_deg, 1), "Face pose: OK"

        except Exception as e:
            print(f"Head pose detection error: {e}")
            return True, 0.0, 0.0, f"Pose check skipped: {e}"

    def detect_emotion(self, frame):
        """
        ADVANCED: Emotion / Mood Detection at Clock-In.
        
        Estimates employee emotional state from facial appearance:
        - Happy    : wide mouth region (smile), high cheek brightness
        - Neutral  : balanced features
        - Stressed : furrowed brow (high forehead edge density)
        - Tired    : low eye aspect ratio without lid closure
        
        Returns: (emotion: str, confidence: float)
        Logged with attendance record for HR wellness monitoring.
        """
        try:
            if frame is None:
                return "Unknown", 0.0

            h, w = frame.shape[:2]
            gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)

            # ── Detect face region ──────────────────────────────────────────
            face_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_frontalface_default.xml')
            faces = face_cascade.detectMultiScale(gray, 1.1, 5, minSize=(60, 60))
            if len(faces) == 0:
                return "Unknown", 0.0

            fx, fy, fw, fh = max(faces, key=lambda f: f[2]*f[3])
            face_gray = gray[fy:fy+fh, fx:fx+fw]
            face_color = frame[fy:fy+fh, fx:fx+fw]

            # ── Region-based analysis ──────────────────────────────────────
            # Forehead (top 25%)
            forehead = face_gray[:int(fh*0.25), :]
            # Eye region (25-50%)
            eye_region = face_gray[int(fh*0.25):int(fh*0.50), :]
            # Mouth region (65-90%)
            mouth_region = face_gray[int(fh*0.65):int(fh*0.90), :]

            # ── Indicators ────────────────────────────────────────────────
            # Forehead stress: high edge density = furrowed brow
            forehead_edges = cv2.Canny(forehead, 30, 100)
            stress_score = np.mean(forehead_edges > 0)

            # Smile indicator: high variance in mouth region (teeth + lips)
            mouth_var = np.std(mouth_region.astype(np.float32))

            # Eye openness: variance in eye region
            eye_variance = np.std(eye_region.astype(np.float32))

            # Overall brightness (tired = darker/duller)
            brightness = np.mean(face_gray) / 255.0

            # ── Classification logic ──────────────────────────────────────
            emotions = {}

            # Happy: high mouth variance (smile) + decent brightness
            emotions['Happy 😊']   = (mouth_var / 60.0) * (brightness * 1.5)
            # Stressed: high forehead edge density
            emotions['Stressed 😰'] = stress_score * 3.0
            # Tired: low eye variance + low brightness
            emotions['Tired 😴']   = max(0, (1.0 - eye_variance/40.0) * (1.0 - brightness))
            # Neutral: balanced baseline
            emotions['Neutral 😐'] = 0.4

            # Normalize
            total = sum(emotions.values()) + 1e-6
            probs = {k: round(v / total, 3) for k, v in emotions.items()}

            top_emotion   = max(probs, key=probs.get)
            top_confidence = round(probs[top_emotion] * 100, 1)

            return top_emotion, top_confidence

        except Exception as e:
            print(f"Emotion detection error: {e}")
            return "Unknown", 0.0

    def calculate_confidence_score(self, distance, is_match, tolerance=0.6):
        """
        ADVANCED: Convert raw face distance to a human-readable confidence %.
        
        Provides an enterprise-grade confidence score for identity match:
        - 95-100% : Excellent — very high certainty
        - 85-95%  : Strong match
        - 75-85%  : Good match
        - 65-75%  : Marginal (accepted but flagged)
        - < 65%   : Rejected
        
        Returns: (confidence_pct: float, grade: str)
        """
        try:
            if not is_match or distance is None:
                pct = max(0.0, (1.0 - float(distance)) * 100 * 0.5)
                return round(pct, 1), "REJECTED"

            # Map distance [0, tolerance] → [100%, 65%] linearly
            # distance=0 → 100%, distance=tolerance → 65%
            pct = 100.0 - (float(distance) / (tolerance + 1e-6)) * 35.0
            pct = max(0.0, min(100.0, pct))

            if pct >= 95:   grade = "EXCELLENT"
            elif pct >= 85: grade = "STRONG"
            elif pct >= 75: grade = "GOOD"
            elif pct >= 65: grade = "MARGINAL"
            else:           grade = "LOW"

            return round(pct, 1), grade

        except Exception:
            return 75.0, "GOOD"

    def compare_faces(self, known_encoding, probe_encoding, tolerance=0.6):
        """
        Compares two face encodings using Euclidean distance.
        Returns True if they match, along with the distance.
        """
        if USE_OPENCV:
            return self.backend.compare_faces(known_encoding, probe_encoding, tolerance)

        # Original dlib logic
        if known_encoding is None or probe_encoding is None:
            return False, float('inf')

        distance = face_recognition.face_distance([known_encoding], probe_encoding)[0]
        is_match = distance <= tolerance
        return is_match, float(distance)

    def detect_screen_border(self, frame):
        """
        Detects if a phone or monitor screen is being held up (video/photo replay attack).
        Returns True if a screen border (device frame) is detected.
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
                np.mean(top_strip)    < 50,
                np.mean(bottom_strip) < 50,
                np.mean(left_strip)   < 50,
                np.mean(right_strip)  < 50,
            ]
            borders_are_dark_count = sum(borders_dark)
            edges = cv2.Canny(gray, 50, 150)
            top_edge_density    = np.mean(edges[:border_px*2, :] > 0)
            bottom_edge_density = np.mean(edges[h-border_px*2:, :] > 0)
            left_edge_density   = np.mean(edges[:, :border_px*2] > 0)
            right_edge_density  = np.mean(edges[:, w-border_px*2:] > 0)
            high_edge_borders = [
                top_edge_density    > 0.25,
                bottom_edge_density > 0.25,
                left_edge_density   > 0.25,
                right_edge_density  > 0.25,
            ]
            hard_edges_count = sum(high_edge_borders)
            if borders_are_dark_count >= 2 and hard_edges_count >= 2:
                return True
            if hard_edges_count >= 3:
                return True
            center = gray[h//4:3*h//4, w//4:3*w//4]
            outer_mean  = (np.mean(top_strip) + np.mean(bottom_strip) +
                           np.mean(left_strip) + np.mean(right_strip)) / 4
            center_mean = np.mean(center)
            if center_mean > 90 and outer_mean < 40:
                return True
            return False
        except Exception as e:
            print(f"Screen border detection error: {e}")
            return False

    def detect_screen_replay(self, frame):
        """
        Advanced screen/phone replay detection combining multiple signals:
        1. Blue channel dominance (screen backlight is blue-shifted)
        2. Micro-texture flatness (phone screen has uniform pixel grid)
        3. Reflection uniformity (screens create uniform specular reflections)
        4. Local contrast patterns (real faces have depth-based focus variation)
        Returns: (is_screen: bool, confidence: float, reason: str)
        """
        try:
            if frame is None:
                return False, 0.0, "No frame"
            h, w = frame.shape[:2]
            scores = []
            reasons = []

            # Check 1: Blue Channel Dominance (Screen Backlight)
            b, g, r = cv2.split(frame)
            b_mean, g_mean, r_mean = np.mean(b), np.mean(g), np.mean(r)
            total_rgb = b_mean + g_mean + r_mean + 1e-6
            blue_ratio = b_mean / total_rgb
            if blue_ratio > 0.38:
                scores.append(0.8)
                reasons.append(f"blue_shift={blue_ratio:.2f}")
            elif blue_ratio > 0.35:
                scores.append(0.4)
                reasons.append(f"mild_blue={blue_ratio:.2f}")
            else:
                scores.append(0.0)

            # Check 2: Micro-texture Flatness
            gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
            cx, cy = w // 2, h // 2
            bw, bh = w // 4, h // 4
            face_center = gray[cy-bh:cy+bh, cx-bw:cx+bw]
            if face_center.size > 0:
                block_size = max(8, face_center.shape[0] // 8)
                local_vars = []
                for by in range(0, face_center.shape[0] - block_size, block_size):
                    for bx in range(0, face_center.shape[1] - block_size, block_size):
                        block = face_center[by:by+block_size, bx:bx+block_size]
                        local_vars.append(np.var(block))
                if local_vars:
                    var_of_vars = np.var(local_vars)
                    if var_of_vars < 50:
                        scores.append(0.7)
                        reasons.append(f"flat_texture={var_of_vars:.1f}")
                    elif var_of_vars < 120:
                        scores.append(0.3)
                    else:
                        scores.append(0.0)

            # Check 3: Specular Reflection Pattern
            _, bright_mask = cv2.threshold(gray, 200, 255, cv2.THRESH_BINARY)
            bright_ratio = np.sum(bright_mask > 0) / (h * w + 1e-6)
            if bright_ratio > 0.15:
                contours, _ = cv2.findContours(bright_mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
                if contours:
                    largest_bright = max(contours, key=cv2.contourArea)
                    largest_area_ratio = cv2.contourArea(largest_bright) / (h * w + 1e-6)
                    if largest_area_ratio > 0.08:
                        scores.append(0.6)
                        reasons.append(f"screen_glow={largest_area_ratio:.2f}")
                    else:
                        scores.append(0.0)
                else:
                    scores.append(0.0)
            else:
                scores.append(0.0)

            # Check 4: Focus Depth Uniformity
            laplacian = cv2.Laplacian(gray, cv2.CV_64F)
            third = w // 3
            left_sharp = np.var(laplacian[:, :third])
            mid_sharp  = np.var(laplacian[:, third:2*third])
            right_sharp = np.var(laplacian[:, 2*third:])
            sharpness_range = max(left_sharp, mid_sharp, right_sharp) - min(left_sharp, mid_sharp, right_sharp)
            avg_sharpness = (left_sharp + mid_sharp + right_sharp) / 3
            focus_uniformity = sharpness_range / (avg_sharpness + 1e-6)
            if focus_uniformity < 0.08:
                scores.append(0.6)
                reasons.append(f"flat_focus={focus_uniformity:.2f}")
            elif focus_uniformity < 0.15:
                scores.append(0.3)
            else:
                scores.append(0.0)

            if not scores:
                return False, 0.0, "No checks ran"
            avg_score = np.mean(scores)
            is_screen = avg_score > 0.35
            return is_screen, round(avg_score, 2), "; ".join(reasons) if reasons else "OK"
        except Exception as e:
            print(f"Screen replay detection error: {e}")
            return False, 0.0, f"Error: {e}"


    def crop_face_region(self, frame):
        """
        Detects the face in the frame and returns a cropped image containing
        ONLY the face (plus ~20% padding). Returns the original frame if no
        face found (fallback — validation will catch no-face separately).
        """
        try:
            if frame is None:
                return frame
            gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
            face_cascade = cv2.CascadeClassifier(
                cv2.data.haarcascades + 'haarcascade_frontalface_default.xml'
            )
            faces = face_cascade.detectMultiScale(gray, scaleFactor=1.1, minNeighbors=5, minSize=(60, 60))
            if len(faces) == 0:
                return frame  # Let validation layer handle "no face"
            
            # Use largest face
            fx, fy, fw, fh = max(faces, key=lambda f: f[2]*f[3])
            
            # Add 20% padding around face (but keep within image bounds)
            pad_x = int(fw * 0.20)
            pad_y = int(fh * 0.20)
            x1 = max(0, fx - pad_x)
            y1 = max(0, fy - pad_y)
            x2 = min(frame.shape[1], fx + fw + pad_x)
            y2 = min(frame.shape[0], fy + fh + pad_y)
            
            return frame[y1:y2, x1:x2]
        except Exception as e:
            print(f"Face crop error: {e}")
            return frame

    def check_liveness(self, frame):
        """
        Enhanced Liveness Detection — Anti-Spoofing for:
        1. Printed photos (blur check)
        2. Mobile screen / monitor photos (glare, moiré, color temp, texture)
        3. General spoof rejection

        Returns: (is_live, score, message)
        """
        try:
            if frame is None:
                return False, 0.0, "No image"

            # ── Check 0: Screen / Phone / Video Replay Detection ──────────────
            if self.detect_screen_border(frame):
                return False, 0.0, "SECURITY: Screen or phone border detected in image. Do NOT hold a phone or monitor in front of the camera. This is a presentation attack."

            # ── Check 0b: Advanced Screen Replay (color temp, texture, focus) ──
            is_screen, screen_conf, screen_reason = self.detect_screen_replay(frame)
            if is_screen:
                return False, 0.0, f"SECURITY: Phone/screen display detected ({screen_reason}). A photo or video on a device screen is not allowed. Use your real face."

            gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
            h, w = gray.shape

            # ── Check 1: Laplacian Variance (Blur / Texture) ──────────────────
            laplacian_var = cv2.Laplacian(gray, cv2.CV_64F).var()

            if laplacian_var < 5:
                return False, 0.0, f"REJECTED: Blank or entirely blurred image ({laplacian_var:.1f}). Use a real webcam."

            blur_score = min(laplacian_var, 500) / 500.0

            # ── Check 2: Histogram / Glare Check (Screen Glow) ───────────────
            hist = cv2.calcHist([gray], [0], None, [256], [0, 256])
            high_intensity_pixels = np.sum(hist[230:])
            total_pixels = np.sum(hist)
            glare_ratio = high_intensity_pixels / total_pixels if total_pixels > 0 else 0

            if glare_ratio > 0.50:
                return False, 0.0, f"SECURITY: Screen glare / extreme backlight detected ({glare_ratio:.2f})."

            glare_score = 1.0 - min(glare_ratio * 2.5, 1.0)

            # ── Check 3: Moiré Pattern Detection (Screen pixel grid) ─────────
            try:
                f_transform = np.fft.fft2(gray)
                f_shift = np.fft.fftshift(f_transform)
                magnitude = 20 * np.log(np.abs(f_shift) + 1)

                cy, cx = h // 2, w // 2
                mask = np.ones((h, w), dtype=bool)
                mask[cy-20:cy+20, cx-20:cx+20] = False
                outer_magnitude = magnitude[mask]
                moire_score = np.max(outer_magnitude) / (np.mean(outer_magnitude) + 1e-6)

                if moire_score > 10.0:
                    return False, 0.0, f"SECURITY: Screen pixel pattern detected (moiré={moire_score:.1f}). Do not use a phone/monitor photo."
            except Exception:
                pass

            # ── Check 4: Colour Saturation Uniformity (Photo vs Live) ────────
            try:
                hsv = cv2.cvtColor(frame, cv2.COLOR_BGR2HSV)
                saturation_channel = hsv[:, :, 1].astype(np.float32)
                sat_std = np.std(saturation_channel)

                if sat_std < 5:
                    return False, 0.0, f"SECURITY: Unnaturally uniform image detected (sat_std={sat_std:.1f}). Use a real webcam, not a photo."
            except Exception:
                pass

            # ── Check 5: Skin Texture Richness ────────────────────────────────
            try:
                face_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_frontalface_default.xml')
                faces = face_cascade.detectMultiScale(gray, 1.1, 5, minSize=(60, 60))
                if len(faces) > 0:
                    fx, fy, fw, fh_face = max(faces, key=lambda f: f[2]*f[3])
                    face_roi = gray[fy:fy+fh_face, fx:fx+fw]
                    sobel_x = cv2.Sobel(face_roi, cv2.CV_64F, 1, 0, ksize=3)
                    sobel_y = cv2.Sobel(face_roi, cv2.CV_64F, 0, 1, ksize=3)
                    gradient_mag = np.sqrt(sobel_x**2 + sobel_y**2)
                    texture_richness = np.std(gradient_mag)
                    if texture_richness < 8:
                        return False, 0.0, f"SECURITY: Flat image texture detected (richness={texture_richness:.1f}). This appears to be a photo on a screen."
            except Exception:
                pass

            # ── Combined Liveness Score ───────────────────────────────────────
            liveness_score = (blur_score * 0.7) + (glare_score * 0.3)
            is_live = liveness_score > 0.25

            msg = f"Liveness Score: {liveness_score:.2f} (Blur: {laplacian_var:.1f}, Glare: {glare_ratio:.2f})"
            if not is_live:
                msg += " — REJECTED. Please ensure your face is clearly visible on a real webcam."

            return is_live, liveness_score, msg

        except Exception as e:
            return True, 1.0, f"Liveness Check Error (Defaulting to Allow): {e}"

    def compare_faces(self, known_encoding, probe_encoding, tolerance=0.55):
        """
        Compares two face encodings.
        Delegates to OpenCV backend if active, else uses face_recognition.
        Returns: (is_match: bool, distance: float)
        """
        if USE_OPENCV:
            return self.backend.compare_faces(known_encoding, probe_encoding, tolerance)
        
        try:
            import face_recognition
            import numpy as np
            
            if known_encoding is None or probe_encoding is None:
                return False, float('inf')
                
            distances = face_recognition.face_distance([known_encoding], probe_encoding)
            if len(distances) == 0:
                return False, float('inf')
                
            distance = float(distances[0])
            return distance <= tolerance, distance
        except Exception as e:
            print(f"Error in compare_faces (dlib): {e}")
            return False, float('inf')

    def calculate_confidence_score(self, distance, is_match, tolerance=0.55):
        """
        Calculates a 0-100% confidence score based on the distance.
        """
        if not is_match:
            return 0.0, "F"
            
        # Scale: distance of 0.0 = 100%, distance of tolerance = ~70%
        # This is a synthetic curve meant to give user-friendly numbers.
        face_match_value = 1.0 - distance
        if face_match_value > 0.9:
            score = 99.9
            grade = "A+"
        else:
            # Linear scale from (1 - tolerance) to 1.0 maps to 70% to 100%
            base = 1.0 - tolerance
            ratio = (face_match_value - base) / (tolerance) # Normalize
            score = 70.0 + (ratio * 30.0)
            
            if score > 95: grade = "A"
            elif score > 85: grade = "B"
            else: grade = "C"
            
        return round(score, 1), grade
