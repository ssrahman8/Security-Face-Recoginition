import json
import os
import numpy as np
import datetime
import hashlib
import secrets

USERS_FILE = "users.json"
ENCODINGS_FILE = "encodings.npy"
NAMES_FILE = "names.npy"

class Database:
    def __init__(self):
        self._ensure_files()

    def _ensure_files(self):
        if not os.path.exists(USERS_FILE):
            with open(USERS_FILE, 'w') as f:
                json.dump([], f)
        if not os.path.exists(ENCODINGS_FILE):
            np.save(ENCODINGS_FILE, [])
        if not os.path.exists(NAMES_FILE):
            np.save(NAMES_FILE, [])
        IPS_FILE = "ips.json"
        if not os.path.exists(IPS_FILE):
             with open(IPS_FILE, 'w') as f: json.dump([], f)

    def _load_users(self):
        if not os.path.exists(USERS_FILE):
            return []
        with open(USERS_FILE, 'r') as f:
            try:
                return json.load(f)
            except json.JSONDecodeError:
                return []

    def _save_users(self, users):
        with open(USERS_FILE, 'w') as f:
            json.dump(users, f, indent=4)

    def _hash_password(self, password):
        """Hashes password using SHA-256 with a random salt."""
        salt = secrets.token_hex(16)
        salted_pass = password + salt
        hashed = hashlib.sha256(salted_pass.encode()).hexdigest()
        return f"{salt}${hashed}"

    def verify_password(self, stored_hash, input_password):
        try:
            salt, hashed = stored_hash.split('$')
            check = hashlib.sha256((input_password + salt).encode()).hexdigest()
            return check == hashed
        except:
            return False

    def add_user(self, user_data, encoding, enrollment_ip="127.0.0.1", photo_path=None):
        users = self._load_users()

        for u in users:
            if u.get('email') == user_data['email']:
                return False, "Email already registered"

        # SECURE HASHING
        if 'password' in user_data:
            user_data['password'] = self._hash_password(user_data['password'])

        user_data['failed_attempts'] = 0
        user_data['locked_until'] = None
        user_data['login_history'] = []
        user_data['work_sessions'] = []
        user_data['leave_requests'] = []
        user_data.setdefault('leaves', {"total": 20, "used": 0, "wfh_used": 0})
        user_data.setdefault('project', {"name": "Unassigned", "role": "Employee"})
        user_data.setdefault('seat', {"floor": 1, "desk": "TBD", "zone": "General"})

        if photo_path:
            user_data['photo_path'] = photo_path

        users.append(user_data)
        self._save_users(users)

        # Add encoding
        try:
            known_encodings = list(np.load(ENCODINGS_FILE, allow_pickle=True)) if os.path.exists(ENCODINGS_FILE) else []
            known_names = list(np.load(NAMES_FILE, allow_pickle=True)) if os.path.exists(NAMES_FILE) else []
            
            IPS_FILE = "ips.json"
            if os.path.exists(IPS_FILE):
                 with open(IPS_FILE, 'r') as f: known_ips = json.load(f)
            else:
                 known_ips = []
        except Exception:
            known_encodings, known_names, known_ips = [], [], []

        known_encodings.append(encoding)
        known_names.append(user_data['name'])
        known_ips.append(enrollment_ip)
        
        np.save(ENCODINGS_FILE, np.array(known_encodings, dtype=object))
        np.save(NAMES_FILE, np.array(known_names, dtype=object))
        with open("ips.json", 'w') as f: json.dump(known_ips, f)

        return True, "User registered successfully"

    def get_user_by_name(self, name):
        for u in self._load_users():
            if u.get('name') == name:
                return u
        return None

    def get_user_by_email(self, email):
        for u in self._load_users():
            if u.get('email') == email:
                return u
        return None

    def check_account_locked(self, identifier, is_email=False):
        users = self._load_users()
        for u in users:
            match = u.get('email') == identifier if is_email else u.get('name') == identifier
            if match:
                locked_until_str = u.get('locked_until')
                if locked_until_str:
                    try:
                        locked_until = datetime.datetime.fromisoformat(locked_until_str)
                        if datetime.datetime.now() < locked_until:
                            return True, locked_until.strftime("%H:%M:%S")
                        else:
                            u['locked_until'] = None
                            u['failed_attempts'] = 0
                            self._save_users(users)
                            return False, None
                    except: pass
                return False, None
        return False, None

    def record_failed_login(self, identifier, is_email=False):
        users = self._load_users()
        for u in users:
            match = u.get('email') == identifier if is_email else u.get('name') == identifier
            if match:
                attempts = u.get('failed_attempts', 0) + 1
                u['failed_attempts'] = attempts
                if attempts >= 3:
                    u['locked_until'] = (datetime.datetime.now() + datetime.timedelta(minutes=15)).isoformat()
                self._save_users(users)
                return attempts
        return 0

    def reset_failed_login(self, name):
        users = self._load_users()
        for u in users:
            if u.get('name') == name:
                u['failed_attempts'] = 0
                u['locked_until'] = None
                self._save_users(users)
                break

    def record_login(self, name):
        users = self._load_users()
        now = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        for u in users:
            if u.get('name') == name:
                if 'login_history' not in u:
                    u['login_history'] = []
                u['login_history'].insert(0, now)
                u['login_history'] = u['login_history'][:10]
        self._save_users(users)

    def record_clockin(self, name):
        users = self._load_users()
        today = datetime.date.today().isoformat()
        now_time = datetime.datetime.now().strftime("%H:%M")
        for u in users:
            if u.get('name') == name:
                if 'work_sessions' not in u:
                    u['work_sessions'] = []
                # Prevent duplicate clock-in for same day
                for s in u['work_sessions']:
                    if s.get('date') == today and s.get('clock_out') is None:
                        return False, "Already clocked in today"
                    if s.get('date') == today and s.get('clock_out') is not None:
                        return False, "Already have a complete session today"
                u['work_sessions'].insert(0, {
                    "date": today,
                    "clock_in": now_time,
                    "clock_out": None,
                    "type": "office"
                })
                u['work_sessions'] = u['work_sessions'][:30]
        self._save_users(users)
        return True, now_time

    def record_clockout(self, name):
        users = self._load_users()
        today = datetime.date.today().isoformat()
        now_time = datetime.datetime.now().strftime("%H:%M")
        found = False
        for u in users:
            if u.get('name') == name:
                for s in u.get('work_sessions', []):
                    if s.get('date') == today and s.get('clock_out') is None:
                        s['clock_out'] = now_time
                        found = True
                        break
        if not found:
            return False, "No active clock-in session found for today"
        self._save_users(users)
        return True, now_time

    def submit_leave_request(self, name, req_type, from_date, to_date, reason):
        """req_type: 'leave' | 'wfh'"""
        users = self._load_users()
        now = datetime.datetime.now().strftime("%Y-%m-%d %H:%M")
        for u in users:
            if u.get('name') == name:
                if 'leave_requests' not in u:
                    u['leave_requests'] = []
                u['leave_requests'].insert(0, {
                    "type":      req_type,
                    "from_date": from_date,
                    "to_date":   to_date,
                    "reason":    reason,
                    "status":    "pending",
                    "submitted": now
                })
        self._save_users(users)
        return True, "Request submitted successfully"

    def has_approved_wfh_today(self, name):
        """MNC Security Policy: Checks if a user has an approved Work From Home (WFH) request for today."""
        users = self._load_users()
        today = datetime.date.today().isoformat()
        for u in users:
            if u.get('name') == name:
                for r in u.get('leave_requests', []):
                    if r.get('status') == 'approved' and r.get('type') == 'wfh':
                        if r.get('from_date') <= today <= r.get('to_date'):
                            return True
        return False

    def get_all_employees(self):
        users = self._load_users()
        # Return full info for admin visibility
        result = []
        for u in users:
            result.append({
                "name": u.get("name"),
                "email": u.get("email"),
                "phone": u.get("phone"),
                "gender": u.get("gender"),
                "birthday": u.get("birthday"),
                "vehicle_model": u.get("vehicle_model"),
                "plate_number": u.get("plate_number"),
                "project": u.get("project", {}),
                "seat": u.get("seat", {}),
                "photo_path": u.get("photo_path"),
            })
        return result

    def get_all_encodings(self):
        try:
            IPS_FILE = "ips.json"
            if os.path.exists(IPS_FILE):
                 with open(IPS_FILE, 'r') as f: known_ips = json.load(f)
            else:
                 known_ips = []
            
            # If length mismatch (legacy data), pad with default localhost
            encs = np.load(ENCODINGS_FILE, allow_pickle=True)
            if len(known_ips) < len(encs):
                known_ips.extend(["127.0.0.1"] * (len(encs) - len(known_ips)))
                
            return encs, np.load(NAMES_FILE, allow_pickle=True), known_ips
        except:
            return [], [], []

    # ── Admin Methods ─────────────────────────────────────────────────────────────

    def record_log(self, event_type, details, name="Unknown", ip_address="Unknown", user_agent="Unknown"):
        """
        Records a security log including IP Address and User Agent for tracing attacks.
        """
        users = self._load_users()
        # We'll store logs in a separate file or just append to a global list in users[0] for simplicity? 
        # Better: dedicated logs file. But for this single-file DB approach, let's make a "system" user or just use a separate JSON.
        # Let's use a separate JSON for global logs.
        LOGS_FILE = "logs.json"
        
        if not os.path.exists(LOGS_FILE):
             with open(LOGS_FILE, 'w') as f: json.dump([], f)
             
        try:
            with open(LOGS_FILE, 'r') as f: logs = json.load(f)
        except: logs = []
        
        now = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        logs.insert(0, {
            "timestamp": now,
            "type": event_type,
            "details": details,
            "user": name,
            "ip_address": ip_address,
            "user_agent": user_agent
        })
        logs = logs[:100] # Keep last 100
        
        with open(LOGS_FILE, 'w') as f: json.dump(logs, f, indent=4)

    def get_security_logs(self):
        LOGS_FILE = "logs.json"
        if not os.path.exists(LOGS_FILE): return []
        try:
            with open(LOGS_FILE, 'r') as f: return json.load(f)
        except: return []

    def get_all_leave_requests(self):
        """Returns a flat list of all pending requests from all users."""
        users = self._load_users()
        all_reqs = []
        for u in users:
            for i, r in enumerate(u.get('leave_requests', [])):
                if r['status'] == 'pending':
                    all_reqs.append({
                        "id": f"{u['name']}_{i}", # Simple unique ID
                        "user": u['name'],
                        "user_role": u.get('project', {}).get('role', 'Employee'),
                        "type": r['type'],
                        "from": r['from_date'],
                        "to": r['to_date'],
                        "reason": r['reason'],
                        "submitted": r['submitted']
                    })
        return all_reqs

    def update_leave_status(self, req_id, action):
        """action: 'approve' | 'reject'"""
        users = self._load_users()
        target_user_name, idx_str = req_id.rsplit('_', 1)
        idx = int(idx_str)
        
        found = False
        mess = ""
        
        for u in users:
            if u.get('name') == target_user_name:
                reqs = u.get('leave_requests', [])
                if idx < len(reqs):
                    req = reqs[idx]
                    if req['status'] != 'pending':
                         return False, "Request already processed"
                    
                    req['status'] = 'approved' if action == 'approve' else 'declined'
                    
                    # If approved, deduct balance
                    if action == 'approve':
                        leaves = u.get('leaves', {"total": 20, "used": 0, "wfh_used": 0})
                        # Calculate days (approx)
                        try:
                            d1 = datetime.datetime.strptime(req['from_date'], "%Y-%m-%d")
                            d2 = datetime.datetime.strptime(req['to_date'], "%Y-%m-%d")
                            days = (d2 - d1).days + 1
                            if req['type'] == 'leave':
                                leaves['used'] += days
                            else:
                                leaves['wfh_used'] += days
                            u['leaves'] = leaves
                        except: pass
                        
                    found = True
                    mess = f"Request {action}d successfully"
                break
        
        if found:
            self._save_users(users)
            return True, mess
        return False, "Request not found"

    def delete_user(self, email):
        """
        Deletes a user by email, ensuring synchronization between:
        - users.json (profile data)
        - names.npy (face matching names)
        - encodings.npy (encrypted biometric vectors)
        - ips.json (dynamic keys)
        """
        users = self._load_users()
        target_name = None
        user_idx = -1

        # 1. Find and remove from users.json
        for i, u in enumerate(users):
            if u.get('email') == email:
                target_name = u.get('name')
                photo_path = u.get('photo_path')
                user_idx = i
                break
        
        if user_idx == -1:
            return False, "User not found"

        users.pop(user_idx)
        self._save_users(users)

        # 2. Find and remove from NPY/IPS files
        if target_name:
            try:
                known_encodings, known_names, known_ips = self.get_all_encodings()
                
                # Convert to lists for easier manipulation
                enc_list = list(known_encodings)
                names_list = list(known_names)
                ips_list = list(known_ips)
                
                # Biometric index might be different from JSON index, search by name
                biometric_idx = -1
                for i, name in enumerate(names_list):
                    if name == target_name:
                        biometric_idx = i
                        break
                
                if biometric_idx != -1:
                    enc_list.pop(biometric_idx)
                    names_list.pop(biometric_idx)
                    ips_list.pop(biometric_idx)
                    
                    # Save NPY files
                    np.save(ENCODINGS_FILE, np.array(enc_list, dtype=object))
                    np.save(NAMES_FILE, np.array(names_list, dtype=object))
                    
                    # Save IPS file
                    with open("ips.json", 'w') as f:
                        json.dump(ips_list, f)
            except Exception as e:
                # Log error but user is already gone from users.json
                self.record_log("System Error", f"Biometric deletion failure: {str(e)}", "System")

        # 3. Remove photo file
        if photo_path and os.path.exists(photo_path):
            try:
                os.remove(photo_path)
            except: pass

        self.record_log("Admin Action", f"User deleted: {email} ({target_name})", "Admin")
        return True, "User deleted successfully"

    def get_raw_encodings_audit(self):
        """Returns valid encrypted strings from DB for audit."""
        try:
            enc = np.load(ENCODINGS_FILE, allow_pickle=True)
            names = np.load(NAMES_FILE, allow_pickle=True)
            audit_data = []
            for i in range(len(names)):
                 # Truncate for display
                 full_cipher = str(enc[i])
                 short_cipher = full_cipher[:50] + "..." if len(full_cipher) > 50 else full_cipher
                 audit_data.append({"name": names[i], "ciphertext": short_cipher})
            return audit_data
        except:
            return []

db = Database()
