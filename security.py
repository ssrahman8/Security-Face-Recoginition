import math
import random
import string
import numpy as np
import time

# Constants from the paper
EULER_CONSTANT_STR = "71828182845904523536028747135266249775724709369995"
RAMANUJAN_SOLDNER_STR = "45136923488338105028396848589202744949303228"

class SecureFaceEncrypter:
    """
    Implements the 'Novel Encryption Approach' for Face Recognition from IEEE Access 2024.
    Includes Replay Attack Prevention (Timestamping).
    """
    def __init__(self, key=None, r=None):
        self.lookup_table = self._generate_lookup_table()
        self.reverse_lookup_table = {v: k for k, v in self.lookup_table.items()}

    def _generate_lookup_table(self):
        """
        Generates a deterministic lookup table mapping '000'-'999' to unique 2-char strings.
        Paper says: "generated using a random function so that all printable ASCII characters are included."
        We seed it to ensure consistency.
        """
        rng = random.Random(42)
        
        # Printable characters excluding whitespace to avoid parsing issues
        # Also exclude '|' (separator) and '-' (sign) to avoid ambiguity
        chars = string.ascii_letters + string.digits + string.punctuation
        chars = chars.replace('|', '').replace('-', '')
        
        all_pairs = [c1 + c2 for c1 in chars for c2 in chars]
        
        rng.shuffle(all_pairs)
        if len(all_pairs) < 1000:
            raise ValueError("Not enough unique 2-char combinations for 000-999")
            
        table = {}
        for i in range(1000):
            key = f"{i:03d}"
            table[key] = all_pairs[i]
            
        return table

    def _get_digit_at_index(self, constant_str, index):
        """Returns the digit at the specified index of the constant's decimal part."""
        idx = int(index) % len(constant_str)
        return int(constant_str[idx])

    def _calculate_fnl_itr(self, sender_ip, receiver_ip):
        """
        Calculates Final Iterator (FnlItr) from IPs.
        """
        try:
            sip_parts = [int(x) for x in sender_ip.split('.')]
            rip_parts = [int(x) for x in receiver_ip.split('.')]
        except:
            sip_parts = [127, 0, 0, 1]
            rip_parts = [127, 0, 0, 1]

        in_itr = sum(s - r for s, r in zip(sip_parts, rip_parts))
        
        sign = -1 if in_itr < 0 else 1
        abs_in_itr_str = str(abs(in_itr))
        
        fnl_digits = ""
        for digit_char in abs_in_itr_str:
            d_idx = int(digit_char)
            val = self._get_digit_at_index(EULER_CONSTANT_STR, d_idx)
            fnl_digits += str(val)
            
        return sign * int(fnl_digits)

    def _g_x(self, x, a, b):
        return a * x - b

    def _p_y(self, y):
        return y**2 - y + 1

    def _generate_substitution_table(self, fnl_itr):
        """
        Generates the substitution table (Q values) for digits 0-9.
        """
        g_val = self._g_x(fnl_itr, 3, 4)
        
        def restrict_p(val):
            s = str(abs(val))
            if len(s) < 6:
                s = s.ljust(6, '0')
            elif len(s) > 6:
                s = s[:6]
                
            # Clamp to 999990 to ensure +p (max 9) doesn't overflow to 7 digits
            # Max p is generally length of modified_encoding_str (6 digits -> indices 0-5)
            # Safe limit: 999990
            int_val = int(s)
            if int_val > 999990:
                int_val = 999990
            elif int_val < 100000:
                # Should not happen with ljust, but good for safety
                int_val = 100000
                
            return int_val

        p_current = restrict_p(self._p_y(g_val))
        
        P_values = {0: p_current}
        G_values = {0: g_val}

        for x in range(1, 10):
            prev_p_str = str(P_values[x-1])
            d1 = int(prev_p_str[-1])
            d2 = int(prev_p_str[-2])
            
            a_coeff = self._get_digit_at_index(RAMANUJAN_SOLDNER_STR, d1)
            b_coeff = self._get_digit_at_index(RAMANUJAN_SOLDNER_STR, d2)

            g_val = self._g_x(G_values[x-1], a_coeff, b_coeff)
            G_values[x] = g_val
            
            p_current = restrict_p(self._p_y(g_val))
            P_values[x] = p_current

        Q_values = {}
        for j in range(10):
            if j % 2 == 0:
                Q_values[j] = P_values[j]
            else:
                Q_values[j] = P_values[9 - (j - 1)]
                
        return Q_values

    def _encrypt_digit_string(self, s, q_table):
        """
        Encrypts a string of digits (like a timestamp) using Q(d) + p logic.
        """
        cipher_chunk = ""
        q_concat = ""
        for p, digit_char in enumerate(s):
            if not digit_char.isdigit():
                continue
            d = int(digit_char)
            # p is position. Logic matches Algorithm 2 scaling
            val_mod_dig = q_table[d] + p
            q_concat += str(val_mod_dig)

        for i in range(0, len(q_concat), 3):
            triplet = q_concat[i:i+3]
            if len(triplet) < 3:
                triplet = triplet.ljust(3, '0')
            
            if triplet in self.lookup_table:
                cipher_chunk += self.lookup_table[triplet]
            else:
                cipher_chunk += "!!" 
        
        return cipher_chunk

    def _decrypt_digit_string(self, enc_str, reverse_q):
        """
        Decrypts a cipher string back to digits.
        """
        dig_str = ""
        for i in range(0, len(enc_str), 2):
            pair = enc_str[i:i+2]
            if pair in self.reverse_lookup_table:
                dig_str += self.reverse_lookup_table[pair]
            else:
                dig_str += "000"
        
        group_size = 6
        num_groups = len(dig_str) // group_size
        
        result_digits = ""
        for p in range(num_groups):
            chunk = dig_str[p*group_size : (p+1)*group_size]
            if not chunk: continue
            
            try:
                N_mod = int(chunk)
                N_base = N_mod - p
                if N_base in reverse_q:
                    result_digits += str(reverse_q[N_base])
                else:
                    result_digits += "?"
            except:
                result_digits += "?"
                
        return result_digits

    def encrypt(self, encoding, sender_ip='127.0.0.1', receiver_ip='127.0.0.1', include_timestamp=False):
        """
        Encrypts a 128-d facial encoding vector.
        """
        if encoding is None:
            return None
            
        fnl_itr = self._calculate_fnl_itr(sender_ip, receiver_ip)
        q_table = self._generate_substitution_table(fnl_itr)
        
        full_ciphertext = ""
        
        try:
             iter(encoding)
        except TypeError:
            return None

        for val in encoding:
            is_negative = val < 0
            mag = abs(val)
            
            # 6 digits of precision
            scaled = int(mag * 1000000)
            modified_encoding_str = f"{scaled:06d}" 
            
            if len(modified_encoding_str) > 6:
                 modified_encoding_str = modified_encoding_str[-6:] 
                 if scaled > 999999:
                     scaled = 999999
                     modified_encoding_str = "999999"
            
            q_concat = ""
            for p, digit_char in enumerate(modified_encoding_str):
                d = int(digit_char)
                val_mod_dig = q_table[d] + p
                q_concat += str(val_mod_dig)
                
            cipher_chunk = ""
            for i in range(0, len(q_concat), 3):
                triplet = q_concat[i:i+3]
                if len(triplet) < 3:
                     triplet = triplet.ljust(3, '0')
                     
                if triplet in self.lookup_table:
                    cipher_chunk += self.lookup_table[triplet]
                else:
                    cipher_chunk += "!!" 
                    
            if is_negative:
                cipher_chunk = "-" + cipher_chunk
            
            full_ciphertext += cipher_chunk + "|" 
            
        result = full_ciphertext.rstrip('|')
        
        if include_timestamp:
            ts = int(time.time())
            ts_str = str(ts)
            enc_ts = self._encrypt_digit_string(ts_str, q_table)
            result += "|||" + enc_ts
            
        return result

    def decrypt(self, encrypted_bundle, sender_ip='127.0.0.1', receiver_ip='127.0.0.1', timestamp_window=None):
        """
        Decrypts the bundle string back to 128-d float vector.
        timestamp_window: If set (seconds), verifies timestamp. Raises ValueError if expired/missing.
        """
        if not encrypted_bundle:
            return None
            
        fnl_itr = self._calculate_fnl_itr(sender_ip, receiver_ip)
        q_table = self._generate_substitution_table(fnl_itr)
        reverse_q = {v: k for k, v in q_table.items()}

        # Check for Timestamp
        timestamp_part = None
        if "|||" in encrypted_bundle:
            parts = encrypted_bundle.split("|||")
            encrypted_bundle = parts[0]
            if len(parts) > 1:
                timestamp_part = parts[1]
        
        if timestamp_window is not None:
            if not timestamp_part:
                raise ValueError("Timestamp required but missing in ciphertext.")
            
            dec_ts_str = self._decrypt_digit_string(timestamp_part, reverse_q)
            try:
                ts_val = int(dec_ts_str)
                current_time = int(time.time())
                diff = abs(current_time - ts_val)
                if diff > timestamp_window:
                     raise ValueError(f"Timestamp expired or invalid. Diff: {diff}s")
            except ValueError:
                 raise ValueError("Invalid timestamp format.")

        decrypted_vector = []
        encrypted_chunks = encrypted_bundle.split('|')
        
        for enc_str in encrypted_chunks:
            if not enc_str: continue
            
            is_negative = False
            if enc_str.startswith('-'):
                is_negative = True
                enc_str = enc_str[1:]
                
            dig_str = ""
            for i in range(0, len(enc_str), 2):
                pair = enc_str[i:i+2]
                if pair in self.reverse_lookup_table:
                    dig_str += self.reverse_lookup_table[pair]
                else:
                    dig_str += "000"
            
            group_size = 6
            num_groups = len(dig_str) // group_size
            
            modified_encoding_digits = ""
            for p in range(num_groups):
                chunk = dig_str[p*group_size : (p+1)*group_size]
                if not chunk: continue
                
                N_mod = int(chunk)
                N_base = N_mod - p
                
                if N_base in reverse_q:
                    digit = reverse_q[N_base]
                    modified_encoding_digits += str(digit)
                else:
                    modified_encoding_digits += "0" 
            
            try:
                if not modified_encoding_digits:
                    val = 0.0
                else:
                    val = float(modified_encoding_digits) / 1000000.0
                    
                if is_negative:
                    val = -val
                decrypted_vector.append(val)
            except:
                decrypted_vector.append(0.0)
                
        return np.array(decrypted_vector)
