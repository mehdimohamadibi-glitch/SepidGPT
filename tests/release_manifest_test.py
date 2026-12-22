import json
import contextlib
import os
from pathlib import Path
import runpy
import tempfile
import unittest

SCRIPT = Path(__file__).resolve().parents[1] / 'scripts' / 'release-manifest.py'

class ReleaseManifestTests(unittest.TestCase):
    def test_exact_installer_signature_apk_and_checksums(self):
        previous = Path.cwd()
        old_tag = os.environ.get('GITHUB_REF_NAME')
        old_repo = os.environ.get('GITHUB_REPOSITORY')
        try:
            with tempfile.TemporaryDirectory() as directory, contextlib.chdir(directory):
                Path('package.json').write_text('{"version":"2.2.0"}')
                Path('artifacts/windows/nsis').mkdir(parents=True)
                Path('artifacts/android').mkdir()
                exe = Path('artifacts/windows/nsis/SepidGPT_2.2.0_x64-setup.exe')
                exe.write_bytes(b'installer')
                Path(str(exe) + '.sig').write_text('signed-test-payload')
                Path('artifacts/android/SepidGPT-Android.apk').write_bytes(b'apk')
                Path('artifacts/SepidGPT-Web.zip').write_bytes(b'web')
                os.environ['GITHUB_REF_NAME'] = 'v2.2.0'
                os.environ['GITHUB_REPOSITORY'] = 'mehdimohamadibi-glitch/SepidGPT'
                runpy.run_path(str(SCRIPT))
                manifest = json.loads(Path('artifacts/latest.json').read_text())
                windows = manifest['platforms']['windows-x86_64']
                self.assertEqual(windows['signature'], 'signed-test-payload')
                self.assertTrue(windows['url'].endswith('/v2.2.0/' + exe.name))
                self.assertEqual(len(Path('artifacts/SHA256SUMS.txt').read_text().splitlines()), 5)
                Path(str(exe) + '.sig').unlink()
                with self.assertRaises(SystemExit): runpy.run_path(str(SCRIPT))
        finally:
            os.chdir(previous)
            for name, value in [('GITHUB_REF_NAME', old_tag), ('GITHUB_REPOSITORY', old_repo)]:
                if value is None: os.environ.pop(name, None)
                else: os.environ[name] = value

if __name__ == '__main__': unittest.main()
