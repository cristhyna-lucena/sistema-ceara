from pathlib import Path
from pypdf import PdfReader
import hashlib
import json
import shutil
import fitz

root = Path(__file__).resolve().parents[1]
target = root / 'docs' / 'fontes'
temporary = root / 'tmp' / 'pdfs'
target.mkdir(parents=True, exist_ok=True)
temporary.mkdir(parents=True, exist_ok=True)
manifest = []
for prefix, label in [('02_EDITAL - PE 019-2026', 'edital'), ('03_TERMO DE REFERENCIA', 'tr'), ('04_ETP_SISTEMA', 'etp')]:
    matches = list((Path.home() / 'Downloads').glob(prefix + '*.pdf'))
    if len(matches) != 1:
        raise RuntimeError(f'Expected one source for {label}, found {len(matches)}')
    source = matches[0]
    reader = PdfReader(source)
    pages = [page.extract_text() or '' for page in reader.pages]
    shutil.copy2(source, target / source.name)
    (temporary / f'{label}.txt').write_text('\n\n'.join(f'=== PAGINA {i+1} ===\n{text}' for i, text in enumerate(pages)), encoding='utf-8')
    document = fitz.open(source)
    for i in [0]:
        document[i].get_pixmap(matrix=fitz.Matrix(1.3, 1.3)).save(str(temporary / f'{label}-{i+1}.png'))
    manifest.append({'label': label, 'filename': source.name, 'pages': len(pages), 'characters': sum(map(len, pages)), 'sha256': hashlib.sha256(source.read_bytes()).hexdigest(), 'page_characters': [len(p) for p in pages]})
(target / 'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding='utf-8')
print(json.dumps(manifest, ensure_ascii=False, indent=2))
