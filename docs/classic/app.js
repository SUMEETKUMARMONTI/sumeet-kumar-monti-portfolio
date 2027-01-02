const topics=['Data Structures & Algorithms','Core CS','Aptitude','System Design','Web Development','Behavioral Interviews'],colors=['#72eac5','#b499ff','#ffc274','#7bbcff','#f395bd','#a2e08b']
const bank=`Which structure supports first-in, first-out processing?|Queue|Stack|Max heap|A queue removes the oldest item first. Trace three arrivals and two departures.
How many comparisons does binary search need in the worst case on a sorted array of n elements, asymptotically?|Θ(log n)|Θ(n)|Θ(1)|Each comparison roughly halves the remaining range. Trace a search on 16 values.
Which traversal finds shortest paths in an unweighted graph?|Breadth-first search|Depth-first search|Inorder traversal|BFS explores by distance. Draw the levels starting at the source.
Which SQL clause filters groups after aggregation?|HAVING|WHERE|ORDER BY|WHERE filters rows before grouping. Write a query finding teams with more than five members.
What do threads in one process normally share?|Heap|Stack|Program counter|Threads use separate stacks but share heap objects. Identify where a shared counter needs synchronization.
Which transport protocol provides reliable ordered byte delivery?|TCP|UDP|IP|TCP uses sequence numbers and retransmissions. Explain what happens when a packet is lost.
A value rises 20% and then falls 20%. What is the net change?|4% decrease|No change|4% increase|Start with 100. It becomes 120 and then 96 because the second percentage uses a larger base.
Two fair coins are tossed. What is the probability of exactly one head?|1/2|1/4|3/4|HT and TH are two of four equally likely outcomes. List all outcomes before counting.
Six people finish a job in 8 days. How long would four take at the same individual rate?|12 days|10 days|6 days|The job takes 48 person-days. Divide by four to get 12.
What distributes requests across healthy servers?|Load balancer|Database index|Message payload|A load balancer routes traffic to available instances. Sketch how health checks affect routing.
What is a common trade-off of caching reads?|Stale results|Guaranteed data loss|Slower every time|Cached values can outlive updates. Compare expiration with explicit invalidation.
What splits rows of a table across machines by key?|Sharding|Replication|Compression|Sharding partitions records. Try choosing a key that avoids concentrating writes on one machine.
Which HTTP status indicates a missing resource?|404|201|500|404 means the resource was not found. Compare it with 403 for forbidden access.
Which JavaScript operator checks equality without type coercion?|===|==|=|Strict equality keeps types distinct. Compare the number 1 with the string “1”.
Which CSS layout model aligns items along one main axis?|Flexbox|Grid only|Normal flow only|Flexbox uses a main and cross axis. Try switching flex-direction from row to column.
What best demonstrates your contribution to a team project?|Explain your decisions and measured impact|List all tools used|Describe only the team goal|Use situation, task, action and result. Rehearse a 90-second example with a specific outcome.
How should you discuss a failed release?|Explain your role, recovery and prevention|Blame another team|Skip the consequences|Show accountability. Prepare a concrete example of a safeguard you added afterward.
What makes a disagreement story persuasive?|Describe the options, evidence and resolution|Emphasize winning|Avoid mentioning competing ideas|Explain how you evaluated trade-offs together. Include what changed your mind.`.split('\n').map(x=>x.split('|'))
const main=document.querySelector('main'),d=document.querySelector('dialog'),nav=document.querySelector('nav'),paths=['M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z','M8 6l-6 6 6 6m8-12 6 6-6 6m-3-15-2 18','M3 9l9-5 9 5-9 5z M6 11v6q6 5 12 0v-6 M21 9v8','M4 20V10m7 10V4m7 16v-7','M5 5h14v14H5z M9 9h6v6H9z M9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3','M5 19L19 5M6 4a2 2 0 1 0 .1 0M18 16a2 2 0 1 0 .1 0','M9 3h6v4H9z M3 17h6v4H3z M15 17h6v4h-6z M12 7v5H6v5m6-5h6v5','M3 4h18v16H3z M3 9h18','M3 4h18v13H9l-6 4z','M5 22V3q4-3 8 0t8 0v11q-4 3-8 0t-8 0','M12 2a10 10 0 1 0 .01 0M12 6v6l4 2','M5 4h14v17H5zM9 9h6M9 14h6']
const icon=i=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="${paths[i]}"/></svg>`
let state=JSON.parse(localStorage.preppath||'{"name":"Alex","answers":{},"history":[]}'),page=0
function save(){localStorage.preppath=JSON.stringify(state)}
function profile(){modal('Your profile','<label>First name<input maxlength=22></label><button class=primary onclick="rename()">Save name</button>');d.querySelector('input').value=state.name}
function rename(){state.name=d.querySelector('input').value.trim()||'Alex';save();d.close();render(page)}
function modal(title,body){d.innerHTML=`<div class=row><h2>${title}</h2><button class=link aria-label="Close" onclick="d.close()">✕</button></div>${body}`;if(!d.open)d.showModal();d.scrollTop=0}
const ids=bank.map((_,i)=>i),group=i=>ids.slice(i*3,i*3+3),correct=i=>state.answers[i]===1
function render(p=0){
page=p;document.querySelector('.avatar').textContent=state.name[0].toUpperCase()
nav.innerHTML=['Dashboard','Practice','Mentor','Progress','Toolkit'].map((t,i)=>`<button class="${i===p?'active':''}" onclick="render(${i})">${icon(i)}${t}</button>`).join('')
let cards=`<div class=grid>${topics.slice(0,p?6:3).map((t,i)=>{let n=group(i).filter(correct).length;return `<button class=card onclick="quiz(${i})"><div class=row><span class=icon style="color:${colors[i]}">${icon([1,4,5,6,7,8][i])}</span><small>${n}/3 correct</small></div><h3>${t}</h3><small>${['Arrays, queues and graphs','Databases, OS and networks','Percentages, probability and work','Scaling, caching and storage','HTTP, JavaScript and CSS','Teamwork and communication'][i]}</small><div class=track><div style="width:${n*100/3}%;background:${colors[i]}"></div></div></button>`}).join('')}</div>`
if(p===4){hub();return}let missed=ids.filter(i=>state.answers[i]>1),count=Object.keys(state.answers).length
main.innerHTML=[
`<h1>Welcome, <span></span>!</h1><p>Here’s your placement prep for today.</p><section class=hero><canvas width=320 height=136></canvas><div class=tag>${icon(9)} SKILL ASSESSMENT</div><h2>Test your job readiness</h2><p>Check your software engineering skills and get a personalized study plan from your mentor.</p><div class=meta>${icon(11)} 12 questions &nbsp; · &nbsp; ${icon(10)} ~10 min</div><button class=primary onclick="quiz()">Start assessment</button></section>${shortcuts()}${extras()}<div class=row><h2>Practice by topic</h2><button class=link onclick="render(1)">View all topics</button></div>${cards}`,
'<h1>Practice by topic</h1><p>Choose a three-question quiz. Your latest answer counts toward progress.</p>'+extras()+cards,
`<h1>Your mentor</h1><p>${missed.length?'Review these missed questions, then retry each topic.':count===18?'All questions correct. Rehearse each explanation aloud, then try a fresh assessment.':count?'Keep going with an unfinished topic.':'Take the assessment to get a study plan based on your answers.'}</p><button class=primary onclick="quiz()">Take assessment</button>`+(missed.length?missed:ids.filter(i=>!correct(i)).slice(0,1)).map(i=>`<div class=block><small>${topics[Math.floor(i/3)]}</small><h3>${bank[i][0]}</h3>${state.answers[i]?'<p>You chose '+bank[i][state.answers[i]]+'</p><b>'+bank[i][1]+'</b><p>'+bank[i][4]+'</p>':''}<button class=link onclick="quiz(${Math.floor(i/3)})">Practice topic</button></div>`).join(''),
`<h1>Your progress</h1><p>${count} of 18 questions attempted · ${ids.filter(correct).length} correct on the latest attempt. Saved in this browser.</p>${extras()}${cards}<h3>Test history</h3>`+(state.history.map(x=>'<div class=block>'+x+'</div>').join('')||'<p>Complete a quiz to see your scores here.</p>')][p]
if(!p){main.querySelector('span').textContent=state.name;art()}window.scrollTo(0,0)}
function shuffle(a){for(let i=a.length-1;i;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
let list,answers,title
function quiz(t){list=t===undefined?shuffle(topics.flatMap((_,i)=>shuffle(group(i)).slice(0,2))):group(t);answers=[];title=topics[t]||'Skill assessment';ask()}
function ask(){let q=bank[list[answers.length]];modal(title,`<p><b id="clock"></b> Question ${answers.length+1} of ${list.length}</p><h3>${q[0]}</h3>`+shuffle([1,2,3]).map(i=>`<button onclick="answer(${i})">${q[i]}</button>`).join(''))}
function answer(a){if(deadline && Date.now()>=deadline)return finish();answers.push(a);if(answers.length<list.length){ask();if(deadline)tick();return}finish()}
function finish(){stopClock()
answers.forEach((a,j)=>state.answers[list[j]]=a);let score=answers.filter(a=>a===1).length+'/'+list.length
state.history.unshift(title+' · '+score+' · '+new Date().toLocaleDateString());save();render(page)
modal('Score '+score,'<button class=primary onclick="d.close();render(2)">View mentor plan</button>'+list.map((i,j)=>`<h3>${answers[j]===1?'✓ Correct':'Review'} · ${bank[i][0]}</h3><p>Your answer — ${bank[i][answers[j]]||"Unanswered"}</p><b>${bank[i][1]}</b><p>${bank[i][4]}</p>`).join(''))}
let deadline=0,ticker
function stopClock(){clearInterval(ticker);deadline=0}
d.addEventListener('close',()=>{if(!d.open)stopClock()})
function tick(){
 if(!d.open)return stopClock()
 let left=Math.ceil((deadline-Date.now())/1000)
 if(left<=0)return finish()
 d.querySelector('#clock').textContent=Math.floor(left/60)+':'+String(left%60).padStart(2,'0')+' left · '
}
function timed(){
 deadline=Date.now()+300000
 list=shuffle(topics.flatMap((_,i)=>shuffle(group(i)).slice(0,2)))
 title='Timed mock';answers=[];ask();tick();ticker=setInterval(tick,200)
}
state.solved??={}
state.notes??={}
state.ratings??={}
function extras(){
 return '<div class="grid modes">'+[
 ['Timed mock','12 questions · 5 minutes',10,'brief()'],
 ['Coding practice',Object.keys(state.solved).length+' of 4 puzzles solved',1,'choose(0)'],
 ['Mock interview',Object.keys(state.ratings).length+' of 4 answers reviewed',8,'choose(1)']
 ].map(([name,desc,i,action],k)=>`<button class=card onclick="${action}"><span class=icon style="color:${colors[k]}">${icon(i)}</span><span><b>${name}</b><small>${desc}</small></span></button>`).join('')+'</div>'
}
function brief(){modal('Timed mock','<p>Answer two questions per topic in five minutes. Your answers submit automatically when time runs out. Skipped questions earn no points and leave earlier topic progress intact. Closing early discards this attempt.</p><button class=primary onclick="timed()">Start timer</button>')}
const puzzles=[
['Find a duplicate','Return true if an integer occurs twice or more. For [4, 2, 4], return true.','def duplicate(nums):','seen = set()|for n in nums:|    if n in seen:|        return True|    seen.add(n)|return False','Check membership before adding the current number. The set holds only previous values. Expected O(n) time and O(n) space.'],
['Reverse a linked list','Return the new head after reversing a singly linked list in place.','def reverse(head):','prev = None|while head:|    nxt = head.next|    head.next = prev|    prev = head|    head = nxt|return prev','Save the original next node before changing the link. Each node is visited once with constant extra space.'],
['Binary search','Find the index of a target in a sorted ascending list, or return -1. Check equality first.','def search(nums, target):','lo, hi = 0, len(nums) - 1|while lo <= hi:|    mid = (lo + hi) // 2|    if nums[mid] == target:|        return mid|    if nums[mid] < target:|        lo = mid + 1|    else:|        hi = mid - 1|return -1','Discard the half that cannot contain the target. Moving past mid guarantees termination in O(log n) time.'],
['Maximum subarray','Find the largest contiguous sum in a nonempty array. For [-3, 5, -1, 2], return 6.','def max_sum(nums):','best = current = nums[0]|for i in range(1, len(nums)):|    current = max(nums[i], current + nums[i])|    best = max(best, current)|return best','At each position, start a fresh segment or extend the last one. Starting with the first element handles all-negative inputs. O(n) time and constant extra space.']]
const prompts=[
['Tell me about yourself','Introduce yourself to a hiring manager in under 90 seconds.','I’m a final-year CS student who enjoys backend engineering. For our campus event app, I built the registration API and added transaction checks to prevent double bookings. I’d like to work on reliable services at a larger scale.','Did you connect a specific contribution to the role you want?'],
['Debug a slow API','An endpoint became slow after a release. Walk through your response.','I’d compare p95 latency and error rates before and after deployment. If the impact is severe, I’d roll back first. Then I’d trace slow requests, check query counts and test the fix under the same load.','Did you explain mitigation, diagnosis and how to verify the fix?'],
['Handle disagreement','Describe a disagreement with a teammate and how you resolved it.','A teammate wanted to cache all catalog responses. I was worried about stale prices. We measured which fields changed most and agreed to cache descriptions only. Customers saw current prices and we reduced database reads.','Did you explain both viewpoints, your own action and the outcome?'],
['Design a URL shortener','Explain how you would create and resolve short links.','I’d assign a unique ID, encode it in base 62 and store the mapping to a validated destination. Reads look up the code and return a redirect. I’d cache popular mappings, expire deleted links and rate-limit creation.','Did you address uniqueness, the read path, scale and abuse?']]
function choose(k){modal(k?'Mock interview':'Coding practice',(k?prompts:puzzles).map(([name],i)=>`<button onclick="${k?'interview':'startPuzzle'}(${i})">${name} · ${k?state.ratings[i]||'Practice':state.solved[i]?'Solved':'Python'}</button>`).join(''))}
let order,pool
function startPuzzle(i){order=[];pool=shuffle(puzzles[i][3].split('|').map((_,j)=>j));puzzle(i)}
function escapeCode(s){return s.replaceAll('<','&lt;')}
function puzzle(i,check=false){
 const [name,task,head,raw,hint]=puzzles[i],lines=raw.split('|'),wrong=order.findIndex((n,j)=>j!==n),done=order.length===lines.length
 const win=check&&done&&wrong<0
 if(win){state.solved[i]=true;save();render(page)}
 modal(name,`<p>${task}</p><small>Tap Python lines in order to build the function.</small><pre>${head}${order.map(n=>'\n    '+escapeCode(lines[n])).join('')}</pre>`+(win?`<b>✓ Solved</b><p>${hint}</p><button class=primary onclick="choose(0)">More puzzles</button>`:
 (check?'<p>Check line '+(wrong+2)+'. Undo to that line and try again.</p>':'')+
 (order.length?'<button onclick="order.pop();puzzle('+i+')">Undo last line</button>':'')+
 pool.filter(n=>!order.includes(n)).map(n=>`<button class=code onclick="order.push(${n});puzzle(${i})">${escapeCode(lines[n])}</button>`).join('')+
 (done?'<button class=primary onclick="puzzle('+i+',true)">Check solution</button>':'')))
}
function interview(i,review=false){
 const [name,task,sample,criteria]=prompts[i]
 modal(name,`<p>${task}</p><textarea aria-label="Your answer" rows=5 maxlength=3000 placeholder="Write your answer here…"></textarea>`+(review?`<h3>Sample answer</h3><p>${sample}</p><b>${criteria}</b><button class=primary onclick="rate(${i},'Ready')">Ready</button><button onclick="rate(${i},'Retry')">Needs more practice</button>`:`<small>Draft saved in this browser</small><button class=primary onclick="interview(${i},true)">Review my answer</button>`))
 const box=d.querySelector('textarea')
 box.value=state.notes[i]||'';box.readOnly=review
 if(!review){const btn=d.querySelector('.primary');btn.disabled=!box.value.trim();box.oninput=()=>{state.notes[i]=box.value;btn.disabled=!box.value.trim();delete state.ratings[i];save();render(page)}}
}
function rate(i,r){state.ratings[i]=r;save();render(page);choose(1)}
