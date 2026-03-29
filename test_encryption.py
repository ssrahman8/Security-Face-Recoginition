
import unittest
import numpy as np
import time
from security import SecureFaceEncrypter

class TestEncryption(unittest.TestCase):
    def setUp(self):
        self.encrypter = SecureFaceEncrypter()

    def test_encryption_decryption_loop(self):
        # 128-d random vector
        original_encoding = np.random.uniform(-1, 1, 128)
        sender_ip = "192.168.1.10"
        receiver_ip = "10.0.0.5"

        # Encrypt
        ciphertext = self.encrypter.encrypt(original_encoding, sender_ip, receiver_ip)
        self.assertTrue(len(ciphertext) > 0)
        
        # Output debug info if needed
        # print(f"Ciphertext snippet: {ciphertext[:50]}...")

        # Decrypt
        decrypted_encoding = self.encrypter.decrypt(ciphertext, sender_ip, receiver_ip)
        
        # Check consistency
        for i in range(128):
            # Checking to roughly 5-6 decimal places due to 10^6 scaling
            self.assertAlmostEqual(original_encoding[i], decrypted_encoding[i], places=5)

    def test_ip_sensitivity(self):
        original_encoding = np.random.uniform(-1, 1, 128)
        
        # Encrypt with IP set A
        c1 = self.encrypter.encrypt(original_encoding, "1.1.1.1", "2.2.2.2")
        
        # Encrypt with IP set B
        c2 = self.encrypter.encrypt(original_encoding, "1.1.1.2", "2.2.2.2")
        
        self.assertNotEqual(c1, c2)
        
        # Attempt decrypt c1 with IPs B - should fail or produce garbage
        # It won't error out, but will produce wrong numbers
        wrong_dec = self.encrypter.decrypt(c1, "1.1.1.2", "2.2.2.2")
        
        # Assert large difference
        diff = np.mean(np.abs(original_encoding - wrong_dec))
        self.assertTrue(diff > 0.1)

    def test_consistency(self):
        # Deterministic check
        e = SecureFaceEncrypter()
        vec = np.array([0.123456, -0.654321])
        c = e.encrypt(vec, "127.0.0.1", "127.0.0.1")
        d = e.decrypt(c, "127.0.0.1", "127.0.0.1")
        self.assertAlmostEqual(vec[0], d[0], places=6)
        self.assertAlmostEqual(vec[1], d[1], places=6)

    def test_timestamp_feature(self):
        """Test the timestamp replay protection described in paper."""
        vec = np.array([0.5])
        
        # 1. Encrypt WITH timestamp
        cipher_ts = self.encrypter.encrypt(vec, include_timestamp=True)
        self.assertIn("|||", cipher_ts)
        
        # 2. Decrypt with valid window
        try:
            dec = self.encrypter.decrypt(cipher_ts, timestamp_window=5)
            self.assertAlmostEqual(vec[0], dec[0], places=5)
        except ValueError:
            self.fail("Decryption failed with valid timestamp.")
            
        # 3. Decrypt with expired window? (Hard to simulate without mocking time or wait)
        # We can simulate by sleeping? or simpler: verify it fails if message is 'modified'.
        pass 
        
    def test_replay_prevention(self):
        """Manually construct an expired timestamp message."""
        vec = np.array([0.5])
        # Generate cipher
        base_cipher = self.encrypter.encrypt(vec, include_timestamp=False)
        
        # Append OLD timestamp (100 seconds ago)
        import time
        old_ts = int(time.time()) - 100
        
        # Need to encrypt the timestamp string manualy to simulate correctly
        # Access internal helper for test
        fnl = self.encrypter._calculate_fnl_itr("127.0.0.1", "127.0.0.1")
        q = self.encrypter._generate_substitution_table(fnl)
        enc_old_ts = self.encrypter._encrypt_digit_string(str(old_ts), q)
        
        expired_payload = base_cipher + "|||" + enc_old_ts
        
        # Should raise ValueError due to expiry
        with self.assertRaises(ValueError):
            self.encrypter.decrypt(expired_payload, timestamp_window=10)

if __name__ == '__main__':
    unittest.main()
