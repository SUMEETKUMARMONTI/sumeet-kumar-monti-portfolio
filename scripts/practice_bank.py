"""Export only existing editorial MCQ files. Never ingest generated drafts."""
from pathlib import Path
import csv, hashlib, json
root = Path(__file__).resolve().parents[1]
rows, seen, ids = [], set(), set()
for file in sorted((root / 'docs/review').glob('MCQ-*.csv')):
    for r in csv.DictReader(file.open(encoding='utf-8-sig')):
        r = {k:(v[1:] if v.startswith(("'@","'=","'+","'-")) else v) for k,v in r.items()}
        prompt = r['Prompt'].strip()
        norm = ' '.join(prompt.casefold().split())
        ident = int(hashlib.sha256(norm.encode()).hexdigest()[:12],16)+1000
        choices = r['Options'].split(' | ')
        assert norm not in seen and ident not in ids, prompt
        assert len(set(choices))==len(choices)==4 and r['Answer'] in choices and r['Explanation'], prompt
        seen.add(norm)
        ids.add(ident)
        rows.append(dict(question=dict(id=ident,topic=r['Skill'],prompt=prompt,options=choices,reviewed='',level=r['Level'],tag=r['Topic']),correct=choices.index(r['Answer']),explanation=r['Explanation']))
(root/'frontend/public/library.json').write_text(json.dumps(rows,ensure_ascii=False,separators=(',',':')))
print(len(rows),'distinct editorial MCQs')
