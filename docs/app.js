'use strict';
const $=s=>document.querySelector(s);
const STORE='tt-saa-c03-v1', ACTIVE=STORE+'-active', HISTORY=STORE+'-history';
const sets=[{id:1,start:1,end:50},{id:2,start:51,end:100},{id:3,start:101,end:150},{id:4,start:151,end:209}];
let bank=[],byId=new Map(),active=null,history=[],view='dashboard',review=null,reviewPos=0,filter='all',storageOK=true,confirmAction=null;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
function read(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback}catch{storageOK=false;return fallback}}
function save(key,value){try{if(value===null)localStorage.removeItem(key);else localStorage.setItem(key,JSON.stringify(value))}catch{storageOK=false}}
function persist(){save(ACTIVE,active);save(HISTORY,history)}
const sorted=a=>[...a].sort();
function correct(q,selected){return Array.isArray(selected)&&selected.length===q.answers.length&&sorted(selected).join(',')===sorted(q.answers).join(',')}
const pct=(n,d)=>d?Math.round(n/d*10000)/100:0;
function stats(ids,answers){let right=0,wrong=0,blank=0;for(const id of ids){const a=answers[id]||[];if(!a.length)blank++;else if(correct(byId.get(id),a))right++;else wrong++}return{right,wrong,blank,total:ids.length,score:pct(right,ids.length)}}
const fmtTime=s=>{s=Math.max(0,Math.ceil(s));return Math.floor(s/60).toString().padStart(2,'0')+':'+(s%60).toString().padStart(2,'0')};
const dateLabel=t=>new Date(t).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'});
const titleOf=a=>a.set===0?'Full question bank':'Practice Test '+a.set;
const labelMode=m=>m==='exam'?'Exam':'Practice';
function ensure(){if(!active)return false;if(active.deadline&&Date.now()>=active.deadline){finish(true);return false}return true}
function qSet(id){return bank.filter(q=>id===0||q.id>=sets[id-1].start&&q.id<=sets[id-1].end)}
function route(next){view=next;$('#exam-nav').hidden=!active;render();window.scrollTo(0,0)}
function render(){if(view==='exam'&&active)renderExam();else if(view==='review'&&review)renderReview();else renderDashboard()}
function renderDashboard(){
 const n=history.length, avg=n?pct(history.reduce((s,a)=>s+a.stats.score,0),n*100):null;
 const best=n?Math.max(...history.map(a=>a.stats.score)):null;
 const recent=history.slice(0,8).reverse();
 const rows=history.map(a=>`<tr><td><strong>${esc(titleOf(a))}</strong><br><span class="sub">${esc(labelMode(a.mode))}</span></td><td>${esc(dateLabel(a.finished))}</td><td>${a.stats.right}/${a.stats.total} (${a.stats.score}%)</td><td>${fmtTime(a.elapsed)}</td><td><button class="secondary" data-action="review" data-id="${esc(a.id)}">Review</button></td><td><button class="secondary" data-action="export" data-id="${esc(a.id)}">CSV</button></td></tr>`).join('');
 $('#app').innerHTML=`<div class="hero"><div><p class="eyebrow">SAA-C03 · self-paced learning</p><h1>Practice dashboard</h1><p class="sub">Build your knowledge, track attempts and review your answers.</p></div></div>
 ${!storageOK?'<p class="warning">Browser storage is unavailable. Attempts may not survive a reload; export your results.</p>':''}
 <div class="grid metrics"><div class="card"><div class="metric-label">Question bank</div><div class="metric">209</div><div class="sub">4 practice sets</div></div><div class="card"><div class="metric-label">Attempts completed</div><div class="metric">${n}</div><div class="sub">Saved on this device</div></div><div class="card"><div class="metric-label">Average marked-key score</div><div class="metric">${avg===null?'—':avg+'%'}</div><div class="sub">All completed attempts</div></div><div class="card"><div class="metric-label">Best marked-key score</div><div class="metric">${best===null?'—':best+'%'}</div><div class="sub">Personal target: 85%</div></div></div>
 ${active?`<div class="card resume"><h2>Unfinished attempt</h2><p>${esc(titleOf(active))} · ${labelMode(active.mode)} · ${Object.values(active.answers).filter(a=>a.length).length}/${active.ids.length} answered</p><div class="actions"><button class="primary" data-action="resume">Resume attempt</button><button class="danger" data-action="discard">Discard attempt</button></div></div>`:''}
 <div class="grid two section"><div class="card"><h2>Start a new attempt</h2><form id="setup"><div class="field"><label for="test-set">Question set</label><select id="test-set" name="set"><option value="1">Practice Test 1 · 50 questions</option><option value="2">Practice Test 2 · 50 questions</option><option value="3">Practice Test 3 · 50 questions</option><option value="4">Practice Test 4 · 59 questions</option><option value="0">Full question bank · 209 questions</option></select></div>
 <div class="field"><label>Study mode</label><div class="modes"><label><input type="radio" name="mode" value="exam" checked> Exam</label><label><input type="radio" name="mode" value="practice"> Practice</label></div><p class="sub">Exam hides answers until submission. Practice lets you check each answer as you go.</p></div>
 <div class="field"><label for="minutes">Time limit (minutes, 0 = untimed)</label><input type="number" name="minutes" id="minutes" min="0" max="720" step="1" value="75" required></div>
 <button class="primary full" type="submit" ${active?'disabled':''}>Start attempt</button></form></div>
 <div class="card"><h2>Performance trend</h2><p class="sub">Recent marked-key scores, oldest to newest.</p>${recent.length?`<div class="chart" aria-label="Recent attempt scores">${recent.map(a=>`<div class="bar-wrap"><strong>${a.stats.score}%</strong><div class="bar" style="height:${a.stats.score}%"></div><span>${esc(new Date(a.finished).toLocaleDateString(undefined,{month:'short',day:'numeric'}))}</span></div>`).join('')}</div>`:'<div class="empty">Complete your first attempt to see your progress.</div>'}<div class="section"><h3>Study guidance</h3><p class="sub">Scores are practice feedback based on the unverified PDF key. Independently review uncertain options before using a score as a readiness measure.</p><a href="https://docs.aws.amazon.com/">AWS documentation ↗</a></div></div></div>
 <section class="card section"><div class="question-top"><h2>Attempt history</h2><div class="actions"><button class="secondary" data-action="export-all" ${n?'':'disabled'}>Export summary CSV</button><button class="danger" data-action="clear" ${n?'':'disabled'}>Clear history</button></div></div>${n?`<div class="table-wrap"><table><thead><tr><th>Test</th><th>Date</th><th>Marked-key score</th><th>Time</th><th>Review</th><th>Export</th></tr></thead><tbody>${rows}</tbody></table></div>`:'<div class="empty">No attempts saved yet.</div>'}</section>`;
 $('#setup').addEventListener('submit',e=>{e.preventDefault();if(active)return;let f=new FormData(e.target),set=Number(f.get('set')),mode=f.get('mode'),minutes=Number(f.get('minutes'));if(!Number.isInteger(minutes)||minutes<0||minutes>720)return;let now=Date.now();active={id:crypto.randomUUID?crypto.randomUUID():String(now),set,mode,ids:qSet(set).map(q=>q.id),pos:0,answers:{},flags:[],checked:[],started:now,deadline:minutes?now+minutes*60000:null};persist();route('exam')});
 $('#test-set').addEventListener('change',e=>{$('#minutes').value=Math.ceil(qSet(Number(e.target.value)).length*1.5)});
}
function optionsHTML(q,selected,show,locked){
 const multi=q.answers.length>1;
 return q.options.map(o=>{
 const chosen=selected.includes(o.id),key=q.answers.includes(o.id);
 const cls=show?(key?' correct':chosen?' incorrect':''):chosen?' selected':'';
 return `<label class="option${cls}"><input aria-label="Option ${o.id}" type="${multi?'checkbox':'radio'}" name="option" value="${o.id}" ${chosen?'checked':''} ${locked?'disabled':''}><span><strong>${o.id}.</strong> ${esc(o.text)}${show&&key?' <strong>✓ PDF key</strong>':''}</span></label>`}).join('');
}
function renderExam(){
 const a=active,q=byId.get(a.ids[a.pos]),selected=a.answers[q.id]||[],checked=a.checked.includes(q.id),show=a.mode==='practice'&&checked;
 const answered=Object.values(a.answers).filter(v=>v.length).length;
 const count=q.answers.length;
 $('#app').innerHTML=`<div class="exam-head"><div><p class="eyebrow">${esc(labelMode(a.mode))} mode</p><h1>${esc(titleOf(a))}</h1><span class="sub">Question ${a.pos+1} of ${a.ids.length} · Source question ${q.id}</span></div><div><div class="metric-label">${a.deadline?'Time remaining':'Time elapsed'}</div><div id="timer" class="timer"></div></div></div>
 <div class="progress" aria-label="${answered} of ${a.ids.length} answered"><span style="width:${pct(answered,a.ids.length)}%"></span></div>
 <div class="exam-layout"><article class="card"><div class="question-top"><span class="badge">${count>1?'Select '+count+' answers':'Select one answer'}</span><button class="secondary" data-action="flag">${a.flags.includes(q.id)?'★ Flagged':'☆ Mark for review'}</button></div><div class="question-text">${esc(q.stem)}</div><div class="options">${optionsHTML(q,selected,show,show)}</div>
 ${show?`<div class="feedback"><strong>${correct(q,selected)?'✓ Matches PDF key':'Does not match PDF key'}</strong>PDF-marked answer: ${q.answers.join(', ')}. This key is not independently verified.</div>`:a.mode==='practice'?`<div class="actions section"><button class="primary" data-action="check" ${selected.length!==count?'disabled':''}>Check against PDF key</button></div>`:''}
 <div class="actions controls"><button class="secondary" data-action="prev" ${a.pos===0?'disabled':''}>← Previous</button><button class="secondary" data-action="clear-answer" ${!selected.length||show?'disabled':''}>Clear answer</button><button class="primary" data-action="next" ${a.pos===a.ids.length-1?'disabled':''}>Next →</button></div></article>
 <aside class="card"><h2>Question navigator</h2><p class="sub">${answered} answered · ${a.ids.length-answered} unanswered · ${a.flags.length} flagged</p><div class="navigator">${a.ids.map((id,i)=>`<button class="num ${a.answers[id]?.length?'answered':''} ${a.flags.includes(id)?'flagged':''} ${i===a.pos?'current':''}" data-action="jump" data-pos="${i}" aria-label="Question ${i+1}${a.answers[id]?.length?', answered':''}${a.flags.includes(id)?', flagged':''}">${i+1}</button>`).join('')}</div><div class="legend"><span><i class="dot"></i>Answered</span><span><i class="dot flag"></i>Flagged</span></div><button class="primary full" data-action="finish">Submit attempt</button><button class="secondary full" style="margin-top:10px" data-action="dashboard">Save and return</button><p class="sub" style="margin-top:10px">Time continues if you return to the dashboard or close this tab.</p></aside></div>`;
 $('#app').querySelectorAll('input[name="option"]').forEach(i=>i.addEventListener('change',e=>{
 if(!ensure())return;
 if(a.mode==='practice'&&a.checked.includes(q.id))return;
 let v=e.target.value, current=a.answers[q.id]||[];
 if(count===1)a.answers[q.id]=[v];else if(e.target.checked){if(current.length>=count){e.target.checked=false;return}a.answers[q.id]=[...current,v]}else a.answers[q.id]=current.filter(x=>x!==v);
 persist();renderExam();const input=[...document.querySelectorAll('input[name="option"]')].find(x=>x.value===v);input?.focus({preventScroll:true});
 }));updateTimer();
}
function finish(timeout=false){
 if(!active)return;
 if($('#confirm-dialog').open)$('#confirm-dialog').close();confirmAction=null;
 const now=Date.now(), a=active,ended=a.deadline?Math.min(now,a.deadline):now;
 const record={...a,finished:ended,elapsed:Math.max(0,Math.round((ended-a.started)/1000)),stats:stats(a.ids,a.answers),timedOut:timeout};
 history.unshift(record);active=null;persist();review=record;reviewPos=0;filter='all';route('review');
}
function reviewIds(){return review.ids.filter(id=>{let a=review.answers[id]||[],ok=correct(byId.get(id),a);return filter==='all'||filter==='correct'&&ok||filter==='incorrect'&&a.length&&!ok||filter==='unanswered'&&!a.length||filter==='flagged'&&review.flags.includes(id)})}
function renderReview(){
 const a=review,s=a.stats,ids=reviewIds();reviewPos=Math.max(0,Math.min(reviewPos,ids.length-1));let q=byId.get(ids[reviewPos]),selected=q?(a.answers[q.id]||[]):[];
 $('#app').innerHTML=`<div class="hero"><div><p class="eyebrow">Attempt review · ${labelMode(a.mode)}</p><h1>${esc(titleOf(a))}</h1><p class="sub">${esc(dateLabel(a.finished))} · ${fmtTime(a.elapsed)}${a.timedOut?' · Time expired':''}</p></div><div class="actions"><button class="secondary" data-action="dashboard">Dashboard</button><button class="primary" data-action="export-review">Export detailed CSV</button></div></div>
 <div class="grid metrics"><div class="card"><div class="metric-label">Marked-key score</div><div class="metric">${s.score}%</div><div class="sub">Unverified practice score</div></div><div class="card"><div class="metric-label">Matches key</div><div class="metric">${s.right}</div></div><div class="card"><div class="metric-label">Does not match</div><div class="metric">${s.wrong}</div></div><div class="card"><div class="metric-label">Unanswered</div><div class="metric">${s.blank}</div></div></div>
 <div class="exam-layout"><article class="card"><h2>Review questions</h2><div class="field"><label for="review-filter">Filter results</label><select id="review-filter">${[['all','All questions'],['incorrect','Does not match key'],['correct','Matches key'],['unanswered','Unanswered'],['flagged','Flagged']].map(([v,t])=>`<option value="${v}" ${filter===v?'selected':''}>${t}</option>`).join('')}</select></div>
 ${q?`<div class="question-top"><span class="badge ${correct(q,selected)?'good':selected.length?'bad':''}">${correct(q,selected)?'Matches key':selected.length?'Does not match key':'Unanswered'}</span><span class="sub">Source question ${q.id}</span></div><div class="question-text">${esc(q.stem)}</div><div class="options">${optionsHTML(q,selected,true,true)}</div><div class="feedback"><strong>Your selection: ${selected.join(', ')||'None'}</strong>PDF-marked answer: ${q.answers.join(', ')} · Unverified</div><div class="actions controls"><button class="secondary" data-action="review-prev" ${reviewPos===0?'disabled':''}>← Previous</button><span>${reviewPos+1}/${ids.length}</span><button class="primary" data-action="review-next" ${reviewPos===ids.length-1?'disabled':''}>Next →</button></div>`:'<div class="empty">No questions match this filter.</div>'}</article>
 <aside class="card"><h2>Question navigator</h2><div class="navigator">${ids.map((id,i)=>`<button class="num ${correct(byId.get(id),a.answers[id]||[])?'right':a.answers[id]?.length?'wrong':''} ${i===reviewPos?'current':''}" data-action="review-jump" data-pos="${i}">${id}</button>`).join('')}</div><p class="sub section">Green: matches PDF key. Red: does not match. Neither establishes the official AWS answer.</p></aside></div>`;
 $('#review-filter').addEventListener('change',e=>{filter=e.target.value;reviewPos=0;renderReview()});
}
function updateTimer(){if(!active)return;let seconds=active.deadline?(active.deadline-Date.now())/1000:(Date.now()-active.started)/1000;if(active.deadline&&seconds<=0){finish(true);return}const el=$('#timer');if(el){el.textContent=fmtTime(seconds);el.classList.toggle('low',!!active.deadline&&seconds<60)}}
function ask(title,msg,fn){confirmAction=fn;$('#dialog-title').textContent=title;$('#dialog-message').textContent=msg;$('#confirm-dialog').showModal()}
$('#dialog-cancel').addEventListener('click',()=>{$('#confirm-dialog').close();confirmAction=null});
$('#dialog-ok').addEventListener('click',()=>{const fn=confirmAction;confirmAction=null;$('#confirm-dialog').close();fn?.()});
function csvCell(v){let t=String(v??'');if(/^[=+@-]/.test(t))t="'"+t;return '"'+t.replace(/"/g,'""')+'"'}
function download(name,rows){let blob=new Blob([rows.map(r=>r.map(csvCell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),500)}
function exportRecord(a){download('saa-c03-attempt-'+a.id+'.csv',[['Attempt date','Test','Mode','Question','Selected options','PDF-marked options (UNVERIFIED)','Result','Flagged','Elapsed seconds'],...a.ids.map(id=>{let sel=a.answers[id]||[],q=byId.get(id);return[new Date(a.finished).toISOString(),titleOf(a),labelMode(a.mode),id,sel.join(' '),q.answers.join(' '),!sel.length?'Unanswered':correct(q,sel)?'Matches key':'Does not match key',a.flags.includes(id),a.elapsed]})])}
function exportAll(){download('saa-c03-attempt-summary.csv',[['Date','Test','Mode','Total','Matches PDF key','Does not match','Unanswered','Marked-key score % (UNVERIFIED)','Elapsed seconds'],...history.map(a=>[new Date(a.finished).toISOString(),titleOf(a),labelMode(a.mode),a.stats.total,a.stats.right,a.stats.wrong,a.stats.blank,a.stats.score,a.elapsed])])}
$('#dashboard-nav').addEventListener('click',()=>route('dashboard'));$('#exam-nav').addEventListener('click',()=>{if(ensure())route('exam')});
$('#app').addEventListener('click',e=>{const b=e.target.closest('[data-action]');if(!b||b.disabled)return;const action=b.dataset.action;
 switch(action){
 case 'dashboard':route('dashboard');break;
 case 'resume':if(ensure())route('exam');break;
 case 'clear':ask('Clear attempt history?','This removes saved results from this browser. Export first if you want to retain them.',()=>{history=[];persist();route('dashboard')});break;
 case 'discard':ask('Discard unfinished attempt?','Your current answers will be removed.',()=>{active=null;persist();route('dashboard')});break;
 case 'review':review=history.find(a=>a.id===b.dataset.id);reviewPos=0;filter='all';if(review)route('review');break;
 case 'export':{let a=history.find(a=>a.id===b.dataset.id);if(a)exportRecord(a);break}
 case 'export-review':if(review)exportRecord(review);break;
 case 'export-all':exportAll();break;
 case 'review-prev':reviewPos--;renderReview();break;
 case 'review-next':reviewPos++;renderReview();break;
 case 'review-jump':reviewPos=Number(b.dataset.pos);renderReview();break;
 default:if(!ensure())return;let a=active,id=a.ids[a.pos],q=byId.get(id);
 if(action==='prev')a.pos=Math.max(0,a.pos-1);
 if(action==='next')a.pos=Math.min(a.ids.length-1,a.pos+1);
 if(action==='jump')a.pos=Number(b.dataset.pos);
 if(action==='flag')a.flags=a.flags.includes(id)?a.flags.filter(x=>x!==id):[...a.flags,id];
 if(action==='clear-answer'&&!a.checked.includes(id))delete a.answers[id];
 if(action==='check'&&a.mode==='practice'&&(a.answers[id]||[]).length===q.answers.length&&!a.checked.includes(id))a.checked.push(id);
 if(action==='finish'){let blank=a.ids.filter(x=>!a.answers[x]?.length).length;ask('Submit your attempt?',blank?`${blank} questions unanswered. They will count as not matching the key.`:'All questions answered. Ready to see your results?',()=>{if(active)finish()});return}
 persist();renderExam();
 }
});
async function init(){try{
 const parts=await Promise.all(sets.map(async s=>{const response=await fetch('data/set-'+s.id+'.json');if(!response.ok)throw Error('Could not load question set '+s.id);return response.json()}));bank=parts.flat();if(bank.length!==209||new Set(bank.map(q=>q.id)).size!==209)throw Error('Question bank failed validation');byId=new Map(bank.map(q=>[q.id,q]));history=read(HISTORY,[]);if(!Array.isArray(history))history=[];history=history.filter(a=>Array.isArray(a.ids)&&a.ids.every(id=>byId.has(id))&&a.stats);active=read(ACTIVE,null);if(active&&(!Array.isArray(active.ids)||!active.ids.every(id=>byId.has(id))||!active.answers||!Array.isArray(active.flags)||!Array.isArray(active.checked)))active=null;
 if(active&&active.deadline&&Date.now()>=active.deadline)finish(true);else route('dashboard');setInterval(updateTimer,1000);
 }catch(e){$('#app').innerHTML='<div class="card"><h2>Unable to load question bank</h2><p>'+esc(e.message)+'</p><p>Open the site using GitHub Pages or an HTTP server rather than a local file URL.</p><button class="primary" onclick="location.reload()">Try again</button></div>'}}
init();
