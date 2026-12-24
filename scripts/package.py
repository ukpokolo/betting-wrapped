from pathlib import Path
import zipfile
root = Path(__file__).resolve().parents[1]
out = root / 'dist' / 'betting-activity-wrapped-v0.2.0.zip'
out.parent.mkdir(exist_ok=True)
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
    for p in sorted((root / 'extension').rglob('*')):
        if p.is_file():
            z.write(p, p.relative_to(root / 'extension'))
with zipfile.ZipFile(out) as z:
    assert z.testzip() is None
    assert 'manifest.json' in z.namelist()
print(out)
