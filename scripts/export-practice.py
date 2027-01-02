"""Export only the public diagnostic for a standalone practice build."""
import json, urllib.request, pathlib, sys
base=(sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8088')+'/api/v1/quick/score'
bank={}
sets={}
drills={}
for company in ['Mass hiring','Service-based','Startup']:
    for role in ['SDE','Java Developer','Full Stack Developer','Python Developer']:
        def score(answers):
            body=json.dumps(dict(company=company,role=role,answers=answers)).encode()
            with urllib.request.urlopen(urllib.request.Request(base,body,{'Content-Type':'application/json','X-PrepPath':'1'}),timeout=10) as res:
                return json.load(res)
        items=score([0]*10)['review']
        sets[company+'/'+role]=[x['question']['id'] for x in items]
        for x in items:
            bank[x['question']['id']]={k:v for k,v in x.items() if k!='selected'}
        for offset in [0,6]:
            result=score([(x['correct']+int(offset<=i<offset+6))%3 for i,x in enumerate(items)])
            for gap in result['gaps']:
                drills[gap['topic']]=gap
assert len(bank)==24 and all(x['question']['topic'] in drills for x in bank.values())
path=pathlib.Path(__file__).resolve().parents[1]/'frontend/src/practice.json'
path.write_text(json.dumps(dict(bank=bank,sets=sets,drills=drills),ensure_ascii=False,indent=2)+'\n')
