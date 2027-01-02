"""Validate review-only content. No database writes or execution of submitted code."""
from pathlib import Path
import csv,json,sqlite3,collections
root=Path(__file__).resolve().parents[1]
norm=lambda x:' '.join(x.lower().split())
seen={norm(r['Prompt']) for p in (root/'docs/review').glob('*.csv') for r in csv.DictReader(p.open()) if 'Prompt' in r}
db=sqlite3.connect(':memory:')
db.executescript("CREATE TABLE attempts(id INTEGER PRIMARY KEY,team TEXT,score INTEGER);INSERT INTO attempts VALUES(1,'A',60),(2,'A',60),(3,'B',90),(4,'B',NULL);PRAGMA query_only=ON;")
references=iter([[9,8,7,6][1::2],-7//3,-7%3,len(set('career')),sorted(['sql','go','js'],key=len),'placement'.find('men'),sum(range(2,10,3)),list(zip([1,2],['a'])),bool('False'),0 or 12,{'x':None}.get('x',7),list(dict.fromkeys('loop')),'aaaa'.count('aa'),round(8.5),[x*x for x in range(5) if x%2],divmod(29,6),all([]),'-'.join('API'),-2**2,[1,2,3][::-1]])
out=[]
for line in (root/'docs/drafts/batch-001.txt').read_text().splitlines():
 if line.startswith('# '):
  skill=line[2:]
  continue
 tag,q,a,why=line.split('|')
 if skill=='Python':
  assert str(next(references))==a,q
  q='What does Python 3 print for print('+q+')?'
 if skill=='SQL':
  assert q.startswith('SELECT ') and str(db.execute(q).fetchall()[0][0]) in [a,a+'.0'],q
  q="For attempts(id, team, score) with (1,A,60), (2,A,60), (3,B,90), (4,B,NULL), what does this query return? "+q
 assert norm(q) not in seen and all((q,tag,a,why)),q
 seen.add(norm(q))
 out.append(dict(status='DRAFT',source='AI draft',skill=skill,tags=[skill,tag],difficulty='Medium' if tag in {'window','duplicates','joins','logic','subquery','transaction','complexity','deadlock','polymorphism','paging','sets','copies','precedence','time','probability','exceptions','streams'} else 'Easy',prompt=q,answer=a,explanation=why))
assert len(out)==100
(root/'docs/drafts/batch-001.json').write_text(json.dumps(out,ensure_ascii=False,indent=2))
print(collections.Counter(r['skill'] for r in out))
