"""Check certificate identity after apksigner has successfully verified an APK."""
from pathlib import Path
import re
import sys

def verify(report: str, expected: str) -> None:
    expected = expected.replace(':', '').strip().lower()
    if not re.fullmatch(r'[a-f0-9]{64}', expected):
        raise ValueError('Expected certificate fingerprint is invalid')
    # SDK versions label signers differently: "Signer #1" or "V2 Signer:".
    actual = {value.lower() for value in re.findall(r'certificate SHA-256 digest:\s*([a-fA-F0-9]{64})\b', report)}
    if actual != {expected}:
        raise ValueError('APK signing certificate does not match the fixed release key')

if __name__ == '__main__':
    verify(Path(sys.argv[1]).read_text(), Path(sys.argv[2]).read_text())
    print('Verified fixed Android signing certificate.')
