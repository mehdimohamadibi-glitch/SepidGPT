import importlib.util
from pathlib import Path
import unittest

spec = importlib.util.spec_from_file_location('apk_fingerprint', Path(__file__).resolve().parents[1] / 'scripts' / 'verify-apk-fingerprint.py')
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)

class ApkFingerprintTests(unittest.TestCase):
    def test_supported_apksigner_output_labels(self):
        fingerprint = 'ab' * 32
        for label in ['Signer #1', 'V2 Signer:', 'V3 Signer:']:
            module.verify(f'{label} certificate SHA-256 digest: {fingerprint}', fingerprint.upper())

    def test_rejects_missing_wrong_or_additional_signers(self):
        fingerprint = 'ab' * 32
        for output in ['', 'public key SHA-256 digest: ' + fingerprint,
                       'Signer #1 certificate SHA-256 digest: ' + 'cd' * 32,
                       'Signer #1 certificate SHA-256 digest: ' + fingerprint + '\nSigner #2 certificate SHA-256 digest: ' + 'cd' * 32]:
            with self.assertRaises(ValueError): module.verify(output, fingerprint)

if __name__ == '__main__': unittest.main()
