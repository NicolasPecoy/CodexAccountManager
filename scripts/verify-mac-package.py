"""Inspect cross-built flat packages without executing macOS code."""
import gzip
import io
import json
import plistlib
import struct
import sys
import xml.etree.ElementTree as ET
import zlib
from pathlib import Path

def cpio(data):
    stream = io.BytesIO(gzip.decompress(data))
    result = {}
    while True:
        header = stream.read(76)
        assert header[:6] == b'070707', 'Expected portable ASCII cpio'
        name_size = int(header[59:65], 8)
        size = int(header[65:76], 8)
        name = stream.read(name_size)[:-1].decode()
        if name == 'TRAILER!!!':
            break
        result[name] = (int(header[18:24], 8), stream.read(size))
    return result

reports = []
for filename in sys.argv[1:]:
    package = Path(filename).read_bytes()
    magic, header_size, _, toc_size, _, _ = struct.unpack('>IHHQQI', package[:28])
    assert magic == 0x78617221
    toc = ET.fromstring(zlib.decompress(package[header_size:header_size+toc_size]))
    entries = {}
    for entry in toc.findall('./toc/file'):
        offset = int(entry.findtext('data/offset')) + header_size + toc_size
        size = int(entry.findtext('data/length'))
        entries[entry.findtext('name')] = package[offset:offset+size]
    assert set(entries) == {'Bom','PackageInfo','Payload','Scripts'}
    info = ET.fromstring(entries['PackageInfo'])
    assert info.attrib['version'] == json.loads(Path('package.json').read_text())['version'] and info.attrib['install-location'] == '/'
    files = cpio(entries['Payload'])
    base = 'Applications/Codex Account Manager.app/Contents/'
    plist = plistlib.loads(files[base+'Info.plist'][1])
    assert plist['LSUIElement'] is True
    assert plist['CFBundleShortVersionString'] == json.loads(Path('package.json').read_text())['version']
    executable = files[base+'MacOS/CodexAccountManager']
    assert executable[0] & 0o111
    expected_cpu = 0x0100000c if 'arm64' in filename else 0x01000007
    assert struct.unpack('<I', executable[1][4:8])[0] == expected_cpu
    assert any((mode & 0o170000) == 0o120000 for mode, _ in files.values()), 'Framework symlinks missing'
    assert base+'Resources/app.asar' in files
    assert base+'Resources/entitlements.mac.plist' in files
    scripts = cpio(entries['Scripts'])
    assert scripts['postinstall'][0] & 0o111
    postinstall = scripts['postinstall'][1].decode()
    assert '--background' in postinstall and 'codesign --verify' in postinstall
    assert '\r' not in postinstall
    assert entries['Bom'][:8] == b'BOMStore'
    assert not any(name.endswith(('.pdf', '.lnk', 'auth.json')) for name in files)
    reports.append({'file':Path(filename).name,'result':'PASS','files':len(files),'architecture':'arm64' if 'arm64' in filename else 'x64','dockHidden':True,'minimumMacOS':plist.get('LSMinimumSystemVersion'),'runtimeExecutionTested':False})
print(json.dumps(reports, indent=2))
