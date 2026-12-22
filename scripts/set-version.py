"""Keep native, web and package-lock versions aligned without changing signing identities."""
import json
from pathlib import Path
import re
import sys

version = sys.argv[1] if len(sys.argv) == 2 else ''
if not re.fullmatch(r'\d+\.\d+\.\d+', version):
    raise SystemExit('Usage: python scripts/set-version.py MAJOR.MINOR.PATCH')
current = json.loads(Path('package.json').read_text(encoding='utf-8'))['version']
if tuple(map(int, version.split('.'))) <= tuple(map(int, current.split('.'))):
    raise SystemExit('New version must be greater than the current version')
for filename in ['package.json', 'src-tauri/tauri.conf.json', 'package-lock.json']:
    path = Path(filename)
    value = json.loads(path.read_text(encoding='utf-8'))
    value['version'] = version
    if filename == 'package-lock.json': value['packages']['']['version'] = version
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
path = Path('src-tauri/Cargo.toml')
path.write_text(re.sub(r'^version = "[^"]+"', f'version = "{version}"', path.read_text(encoding='utf-8'), count=1, flags=re.M), encoding='utf-8')
path = Path('android/app/build.gradle')
text = path.read_text(encoding='utf-8')
text = re.sub(r'versionCode (\d+)', lambda m: 'versionCode ' + str(int(m[1]) + 1), text, count=1)
text = re.sub(r'versionName "[^"]+"', f'versionName "{version}"', text, count=1)
path.write_text(text, encoding='utf-8')
print('Version set to', version, '; Android versionCode incremented. Signing keys unchanged.')
