const features=['Code lab','Algorithm visualizer','Study plan','Applications','Résumé match','Flashcards','Project tour']
const descriptions=['Write JavaScript and run test cases','Step through sorting algorithms','Build a seven-day practice schedule','Track roles and interview dates','Compare your skills with a job description','Review concepts with spaced repetition','Explore the design and try a demo']
const $=id=>document.getElementById(id)
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
for(const key of ['code','passed','due','plan'])state[key]??={}
state.jobs??=[]
function shortcuts(){return '<div class="row"><h2>Interview toolkit</h2><button class=link onclick="render(4)">All tools</button></div><div class=bar>'+[0,1,2,3,4,5,6].map(i=>`<button onclick="tool(${i})">${features[i]}</button>`).join('')+'</div>'}
function hub(){
 main.innerHTML='<h1>Interview toolkit</h1><p>Plan, practice and track your next interview.</p><div class=grid>'+features.map((f,i)=>`<button class=card onclick="tool(${i})"><span class=icon style="color:${colors[i%6]}">${icon([1,3,11,9,7,8,2][i])}</span><h3>${f}</h3><small>${descriptions[i]}</small></button>`).join('')+'</div>'
 window.scrollTo(0,0)
}
function tool(i){
 render(4)
 main.innerHTML=`<button class=link onclick="render(4)">All tools</button><h1>${features[i]}</h1><p>${descriptions[i]}</p><div id=workspace></div>`
 ;[lab,visual,plan,jobs,resume,flash,tour][i]()
}
const problems=[
 ['First unique character','Return the first character that occurs once, or an empty string. Input contains lowercase English letters.',[['level','v'],['aabb',''],['',''],['s','s'],['abbaq','q']],'Count each letter, then scan in the original order.'],
 ['Best trade','Return the highest profit from buying once and selling later. Return 0 if no profit is possible.',[[[7,1,5,3,6,4],5],[[9,3,1],0],[[],0],[[2,2],0],[[3,8,1,4],5]],'Track the lowest price seen so far.'],
 ['Balanced brackets','Return true if every bracket closes in the correct order. Input only contains (), [] and {}.',[['([])',true],['([)]',false],['',true],[']',false],['{',false],['[]{}',true]],'Push expected closing brackets onto a stack.'],
 ['Longest streak','Return the length of the longest run of consecutive integers in any order. Ignore duplicates.',[[[3,1,2,9],3],[[],0],[[1,1],1],[[-2,0,-1,6],3],[[9,7,8,10,1],4]],'Use a set and only start counting at numbers with no predecessor.']
]
function lab(i=0){
 const [name,task,tests,hint]=problems[i]
 $('workspace').innerHTML='<div class=bar>'+problems.map(([t],n)=>`<button class="${i===n?'selected':''}" onclick="lab(${n})">${state.passed[n]?'✓ ':''}${t}</button>`).join('')+`</div><div class=split><section class=panel><span class=tag>JAVASCRIPT</span><h3>${name}</h3><p>${task}</p><pre>Input  ${JSON.stringify(tests[0][0])}\nOutput ${JSON.stringify(tests[0][1])}</pre><details><summary>Show hint</summary>${hint}</details><small>Drafts save locally. Only run code you trust.</small></section><section class=panel><textarea aria-label="JavaScript editor" class=editor spellcheck=false rows=10 id=editor></textarea><div class=row><button class=primary id=run>Run tests</button><small>Ctrl + Enter</small></div><div id=results aria-live=polite></div></section></div>`
 const editor=$('editor')
 editor.value=state.code[i]??'function solve(input) {\n  // Write your solution here\n  return undefined\n}'
 editor.oninput=()=>{state.code[i]=editor.value;save();$('results').textContent=''}
 editor.onkeydown=e=>{if(e.ctrlKey&&e.key==='Enter')$('run').click()}
 $('run').onclick=()=>runTests(i,editor.value)
}
function runTests(i,code){
 const out=$('results'),btn=$('run'),tests=problems[i][2]
 btn.disabled=true;out.textContent='Running…'
 const frame=document.createElement('iframe')
 frame.hidden=true;frame.sandbox='allow-scripts'
 frame.srcdoc=`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob:; worker-src blob:"><script>
 onmessage=e=>{
 const w=new Worker(URL.createObjectURL(new Blob(["onmessage=e=>{try{const solve=Function(e.data.code+'\\\\nreturn solve')();postMessage(e.data.inputs.map(v=>String(JSON.stringify(solve(v))).slice(0,120)))}catch(err){postMessage(String(err).slice(0,200))}}"],{type:'text/javascript'})))
 w.onmessage=m=>{parent.postMessage(m.data,'*');w.terminate()}
 w.onerror=()=>parent.postMessage('Execution error','*')
 w.postMessage(e.data)
 }
 <\/script>`
 function finish(msg){
 clearTimeout(timer);window.removeEventListener('message',receive);frame.remove();btn.disabled=false
 if(!out.isConnected||$('editor').value!==code)return
 if(!Array.isArray(msg)||msg.length!==tests.length||!msg.every(x=>typeof x==='string')){out.textContent=typeof msg==='string'?msg:'Invalid output';return}
 let passed=0
 out.innerHTML=tests.map(([v,expected],n)=>{
 const ok=msg[n]===JSON.stringify(expected);if(ok)passed++
 return `<p class="${ok?'good':'bad'}">${ok?'✓':'×'} ${esc(JSON.stringify(v))} · expected ${esc(JSON.stringify(expected))} · got ${esc(msg[n])}</p>`
 }).join('')
 out.insertAdjacentHTML('afterbegin','<h3>'+passed+' / '+tests.length+' passed</h3>')
 if(passed===tests.length){state.passed[i]=true;save();document.querySelector('.selected').textContent='✓ '+problems[i][0]}
 }
 function receive(e){if(e.source===frame.contentWindow)finish(e.data)}
 const timer=setTimeout(()=>finish('Time limit exceeded or worker unavailable.'),3000)
 window.addEventListener('message',receive)
 frame.onload=()=>frame.contentWindow.postMessage({code,inputs:tests.map(t=>t[0])},'*')
 document.body.append(frame)
}
function frames(a,selection){
 const steps=[];let swaps=0,checks=0
 function add(x,y,label){steps.push({a:[...a],x,y,label,swaps,checks})}
 function swap(x,y){[a[x],a[y]]=[a[y],a[x]];swaps++;add(x,y,'Swap positions '+(x+1)+' and '+(y+1))}
 add(-1,-1,'Ready to sort')
 for(let i=0;i<a.length-1;i++){
 if(selection){
 let m=i
 for(let j=i+1;j<a.length;j++){checks++;add(m,j,'Find the smallest remaining value');if(a[j]<a[m])m=j}
 if(m!==i)swap(m,i)
 }else{
 let changed=false
 for(let j=0;j<a.length-i-1;j++){checks++;add(j,j+1,'Compare adjacent values');if(a[j]>a[j+1]){swap(j,j+1);changed=true}}
 if(!changed)break
 }}
 add(-1,-1,'Sorted');return steps
}
function visual(method=0,a=[43,81,22,67,95,36,52,73,29,58]){
 const steps=frames([...a],method)
 let n=0,playing=false
 $('workspace').innerHTML=`<div class=bar><button id=bubble>Bubble sort</button><button id=selection>Selection sort</button><button onclick="visual(${method},shuffle([43,81,22,67,95,36,52,73,29,58]))">Shuffle</button></div><section class=panel><div class=row><h2 id=label></h2><small id=stats></small></div><div class=chart id=chart></div><input aria-label="Step" type=range min=0 max=${steps.length-1} id=seek><div class=bar><button id=play>Play</button><button id=prev>Previous</button><button id=next>Step</button><button id=reset>Restart</button></div><p>${method?'Selection sort places the smallest remaining item at the front of each unsorted section. It makes at most n − 1 swaps.':'Bubble sort moves the largest remaining item to the end of each pass. It stops when a pass makes no swaps.'} Both use O(n²) worst-case time and O(1) auxiliary space without the animation history.</p></section>`
 const chart=$('chart')
 $('bubble').onclick=()=>visual(0,a);$('selection').onclick=()=>visual(1,a)
 $(method?'selection':'bubble').className='selected'
 function draw(){
 const s=steps[n]
 chart.innerHTML=s.a.map((v,j)=>`<div style="height:${v}%;${j===s.x||j===s.y?'background:#ffc274':''}">${v}</div>`).join('')
 $('seek').value=n;$('stats').textContent=s.checks+' comparisons · '+s.swaps+' swaps';$('label').textContent=s.label
 if(n===steps.length-1)playing=false
 $('play').textContent=playing?'Pause':'Play'
 }
 $('play').onclick=()=>{if(n===steps.length-1)n=0;playing=!playing;draw()}
 $('prev').onclick=()=>{playing=false;n=Math.max(0,n-1);draw()}
 $('next').onclick=()=>{playing=false;n=Math.min(n+1,steps.length-1);draw()}
 $('reset').onclick=()=>{playing=false;n=0;draw()}
 $('seek').oninput=e=>{playing=false;n=+e.target.value;draw()}
 draw();const timer=setInterval(()=>{if(!chart.isConnected)return clearInterval(timer);if(playing){n++;draw()}},350)
}
function plan(){
 const priorities=topics.map((_,i)=>i).sort((a,b)=>group(a).filter(correct).length-group(b).filter(correct).length)
 const tasks=[...priorities.map(i=>[topics[i],'quiz('+i+')']),['Timed mock','brief()']]
 $('workspace').innerHTML='<p>Topics with fewer correct answers come first. Your checklist follows each topic as scores change.</p>'+tasks.map(([t,act],i)=>`<div class="block row"><label><input type=checkbox ${state.plan[t]?'checked':''} onchange="state.plan['${t}']=this.checked;save()">Day ${i+1} · ${t}</label><button class=link onclick="${act}">Practice</button></div>`).join('')
}
const stages=['Saved','Applied','Interview','Offer','Closed']
function jobs(filter='All'){
 $('workspace').innerHTML='<button class=primary onclick="editJob()">Add application</button><div class=bar>'+['All',...stages].map(s=>`<button class="${filter===s?'selected':''}" onclick="jobs('${s}')">${s} · ${state.jobs.filter(j=>s==='All'||j.stage===s).length}</button>`).join('')+'</div>'+ (state.jobs.map((j,i)=>filter!=='All'&&filter!==j.stage?'':`<article class="panel row"><div><small>${j.stage} · ${j.date||'No date set'}</small><h3>${esc(j.company)}</h3>${esc(j.role)}<p>${esc(j.notes)}</p></div><button class=link onclick="editJob(${i})">Edit</button></article>`).join('')||'<p>No applications here yet. Add a role to track your next step.</p>')
}
function editJob(i=state.jobs.length){
 const job=state.jobs[i]||{}
 modal('Application',`<form id=job><label>Company<input name=company required maxlength=80></label><label>Role<input name=role required maxlength=80></label><label>Stage<select name=stage>${stages.map(s=>'<option>'+s+'</option>').join('')}</select></label><label>Next date<input type=date name=date></label><label>Notes<textarea name=notes maxlength=800></textarea></label><button class=primary>Save application</button></form>${job.company?'<button id=remove>Delete application</button>':''}`)
 const form=$('job')
 for(const k in job)form.elements[k].value=job[k]
 function done(){save();d.close();jobs()}
 form.onsubmit=e=>{e.preventDefault();state.jobs[i]=Object.fromEntries(new FormData(form));done()}
 if(job.company)$('remove').onclick=()=>{if(confirm('Delete this application?')){state.jobs.splice(i,1);done()}}
}
const skills='JavaScript|TypeScript|Java|Python|Go|C++|C#|React|Angular|Vue|Node.js|SQL|PostgreSQL|MongoDB|Redis|Docker|Git|AWS|GCP|Azure|Kubernetes|REST|GraphQL|Linux|HTML|CSS|CI/CD|Spring|Django|Flask|Rust|Swift|Kotlin|Excel|TensorFlow|Pandas'.split('|')
function terms(text){return skills.filter(skill=>new RegExp('(^|[^a-z0-9])'+skill.replaceAll('+','\\+').replaceAll('.','\\.')+'($|[^a-z0-9])','i').test(text))}
function resume(){
 $('workspace').innerHTML='<div class=split><label>Job description<textarea rows=9 id=jd></textarea></label><label>Résumé text<textarea rows=9 id=cv></textarea></label></div><button class=primary id=compare>Compare skills</button><p>Local keyword check using a fixed skills list. Text is discarded when you leave this tool.</p><div id=match></div>'
 $('compare').onclick=()=>{
 const required=terms($('jd').value),found=terms($('cv').value),yes=required.filter(x=>found.includes(x)),no=required.filter(x=>!found.includes(x))
 $('match').innerHTML=required.length?`<section class=panel><h2>${yes.length} of ${required.length} listed skills matched</h2><div class=track><div style="width:${100*yes.length/required.length}%"></div></div><h3 class=good>Matched</h3>${yes.join(', ')||'None'}<h3>Missing keywords</h3>${no.join(', ')||'None'}<p>For skills you have used, add a project example and its outcome. Treat unfamiliar skills as study goals.</p></section>`:'No supported skills found in the job description.'
 }
}
function flash(){
 const now=Date.now(),due=ids.filter(i=>!(state.due[i]>now)).sort((a,b)=>(state.answers[b]>1)-(state.answers[a]>1)),i=due[0]
 $('workspace').innerHTML=due.length?`<section class=panel><span class=tag>${due.length} DUE</span><h3>${bank[i][0]}</h3><details><summary>Reveal answer</summary><h2>${bank[i][1]}</h2><p>${bank[i][4]}</p><div class=bar><button onclick="grade(${i},1)">Again · 1 min</button><button onclick="grade(${i},1440)">Good · 1 day</button><button onclick="grade(${i},4320)">Easy · 3 days</button></div></details></section>`:`<p>All caught up. Next review on ${new Date(Math.min(...Object.values(state.due))).toLocaleString()}</p><button onclick="flash()">Check again</button>`
}
function grade(i,min){state.due[i]=Date.now()+min*60000;save();flash()}
function tour(){
 $('workspace').innerHTML=`<section class=panel><h2>From assessment to practice</h2><p>PrepPath helps candidates decide what to study next. A quiz updates topic scores, moves weaker topics up the study plan and prioritizes missed questions in flashcards.</p><button class=primary onclick="quiz(0)">Try a three-question quiz</button></section><div class=split><section class=panel><h2>Algorithm playback</h2><p>Each comparison and swap creates a snapshot. Scrub through the history to compare two sorting strategies on the same input. The small dataset keeps playback responsive.</p><button class=link onclick="tool(1)">Explore playback</button></section><section class=panel><h2>Code execution</h2><p>A Web Worker runs JavaScript inside a sandboxed frame. A three-second limit helps keep the interface responsive. Test cases check examples and edge cases.</p><button class=link onclick="tool(0)">Open code lab</button></section></div><section class=panel><h2>Data and privacy</h2><p>Plain JavaScript and browser storage keep quiz history, code drafts and applications on this device. Clearing site data removes them. Résumé comparisons use local keyword matching. There is no cross-device sync.</p></section>`
}
render()
