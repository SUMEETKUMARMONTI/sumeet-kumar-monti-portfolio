"""Export human-readable batches for editorial review, never served by the API."""
import csv
import re
from collections import defaultdict
from seed import questions, root

batches = defaultdict(list)
for skill, topic, level, kind, prompt, choices, answer, explanation, *_ in questions:
    label = kind + ('-' + skill if kind == 'MCQ' else '')
    batches[label].append([skill, topic, level, prompt, ' | '.join(choices), answer, explanation])
folder = root.parent / 'docs' / 'review'
folder.mkdir(exist_ok=True)
for label, rows in batches.items():
    filename = re.sub('[^a-zA-Z0-9]+', '-', label)
    with (folder / (filename + '.csv')).open('w', newline='') as handle:
        writer = csv.writer(handle,lineterminator='\n')
        writer.writerow(['Skill','Topic','Level','Prompt','Options','Answer','Explanation'])
        for row in rows:
            writer.writerow(["'" + x if x.startswith(('=', '+', '-', '@')) else x for x in row])
print('Editorial batches', len(batches))
