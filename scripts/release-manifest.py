"""Build updater metadata from the exact artifacts shipped in this GitHub Release."""
import hashlib
import json
import os
from pathlib import Path

root = Path('artifacts')
version = json.loads(Path('package.json').read_text(encoding='utf-8'))['version']
tag = os.environ.get('GITHUB_REF_NAME', 'v' + version)
if tag != 'v' + version:
    raise SystemExit('Release tag and package version do not match')
repo = os.environ.get('GITHUB_REPOSITORY', 'mehdimohamadibi-glitch/SepidGPT')
installers = list((root / 'windows').rglob('*-setup.exe'))
if len(installers) != 1:
    raise SystemExit('Expected one Windows installer')
installer = installers[0]
signature = Path(str(installer) + '.sig')
if not signature.is_file():
    raise SystemExit('Windows updater signature missing')
apk = root / 'android' / 'SepidGPT-Android.apk'
if not apk.is_file():
    raise SystemExit('Signed Android release APK missing')
url = f'https://github.com/{repo}/releases/download/{tag}/'
manifest = {
    'version': version,
    'notes': f'SepidGPT {version}. See the release page for changes.',
    'platforms': {'windows-x86_64': {'signature': signature.read_text().strip(), 'url': url + installer.name}},
    'android': {'url': url + apk.name, 'sha256': hashlib.sha256(apk.read_bytes()).hexdigest()}
}
(root / 'latest.json').write_text(json.dumps(manifest, indent=2) + '\n')
files = [installer, signature, apk, root / 'SepidGPT-Web.zip', root / 'latest.json']
(root / 'SHA256SUMS.txt').write_text(''.join(hashlib.sha256(p.read_bytes()).hexdigest() + '  ' + p.name + '\n' for p in files))
print('Updater metadata and checksums generated for', version)
