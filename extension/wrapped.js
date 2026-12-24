import { normalizeData, computeStats } from './stats.js';
import { demoData } from './demo.js';
const app = document.getElementById('app'), dots = document.getElementById('dots');
const esc = v => String(v ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const number = n => Math.round(n).toLocaleString('en');
const date = d => d.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
let current = null, demo = false, observer;
const card = (label,value,sub='') => `<div class="card reveal"><div class="t">${esc(label)}</div><div class="n">${esc(value)}</div><div class="d">${esc(sub)}</div></div>`;
const slide = (k,title,body) => `<section class="slide"><div class="kicker reveal">${esc(k)}</div><h2 class="reveal">${esc(title)}</h2>${body}</section>`;
function bars(rows) {
  const max = Math.max(1,...rows.map(r=>r.value));
  return `<div class="bars">${rows.map(r=>`<div class="hrow reveal"><div class="lbl">${esc(r.label)}</div><div class="track"><div class="fill" style="--w:${Math.max(0,r.value/max*100)}%;--fc:var(--cyan)"></div></div><div class="val">${esc(r.text)}</div></div>`).join('')}</div>`;
}
function moneyChart(months,m) {
  return `<div class="cards monthly">${months.map(x=>card(x.label,m(x.staked), number(x.n)+' records · '+m(x.returned)+' returned · '+m(x.net)+' net')).join('')}</div>`;
}
function fitNumbers() {
  app.querySelectorAll('.card .n,.big').forEach(el=>{
    el.style.fontSize='';
    let size=parseFloat(getComputedStyle(el).fontSize);
    while(el.scrollWidth>el.clientWidth+1 && size>12) el.style.fontSize=(--size)+'px';
  });
}
function wireSlides(){
  observer?.disconnect();
  const els=[...app.querySelectorAll('.slide')];
  els.forEach((el,i)=>{el.id='s'+(i+1);el.classList.add(i===els.length-1?'tr':'t'+(i%11));});
  dots.innerHTML=els.map((_,i)=>`<a href="#s${i+1}" aria-label="Section ${i+1}"></a>`).join('');
  observer=new IntersectionObserver(entries=>entries.forEach(e=>{
    if(!e.isIntersecting)return;
    e.target.classList.add('in');
    [...dots.children].forEach((d,i)=>d.classList.toggle('on',els[i]===e.target));
  }),{threshold:0.15});
  els.forEach(e=>observer.observe(e));
  dots.onclick=e=>{const a=e.target.closest('a'); if(a){e.preventDefault(); document.querySelector(a.getAttribute('href'))?.scrollIntoView({behavior:'smooth'});}};
  fitNumbers(); document.fonts?.ready.then(fitNumbers);
  scrollTo(0,0);
}
function render(raw, isDemo=false) {
  let data;
  try{data=normalizeData(raw);}catch(e){return start(e.message);}
  const s=computeStats(data);
  if(!s)return start('No supported settled records found.');
  current=data; demo=isDemo;
  const m=n=>new Intl.NumberFormat('en',{style:'currency',currency:data.currency,maximumFractionDigits:2}).format(n);
  const scope=`${date(s.first)} – ${date(s.last)}`;
  const note=(s.partial?' This report may be incomplete (import limits or legacy file).':'')+(s.omitted?' '+s.omitted+' unsupported, invalid or mixed-currency records were excluded.':'');
  const intro=`<section class="slide"><div class="kicker reveal">${demo?'Fictional demo · no real activity':'Your personal year in review'}</div><h1 class="reveal">Betting<br>Activity<br><span class="accent">Wrapped</span></h1><p class="sub reveal">${esc(scope)}. A look back at your spending and activity. Not advice for future bets.</p><div class="hint">scroll ↓</div></section>`;
  const money=slide('The money','Your total stakes',`<div class="big reveal">${esc(m(s.staked))}</div><p class="sub reveal">Across ${number(s.n)} recorded settled bets.</p><div class="cards">${card('Returned',m(s.returned),'Recorded returns')}${card('Net result',m(s.net),'Returns minus stakes')}</div><p class="sub reveal">Stakes and returns are not the same as deposits and withdrawals.</p>`);
  const months=slide('Month by month','Where your spending went',moneyChart(s.months,m)+`<p class="sub reveal">Months with no returned records are not proof of no activity.</p>`);
  const frequency=slide('Activity','Days with recorded activity',`<div class="big reveal">${number(s.activeDays)}</div><p class="sub reveal">Days with recorded betting activity.</p><div class="cards">${card('Recorded bets',number(s.n))}${card('Average stake',m(s.averageStake))}${card('Average per active day',m(s.averageActiveDay))}</div>`);
  const day=slide('Your calendar','Activity by day of week',bars(s.weekdays.map(d=>({label:d.label,value:d.n,text:number(d.n)+' records'})))+`<p class="sub reveal">Counts only; this does not compare success or profitability by day.</p>`);
  const spending=slide('Spending awareness','The bigger amounts',`<div class="cards">${card('Largest individual stake',m(s.maxStake))}${card('Largest daily total',m(s.peakSpend))}${card('Total staked',m(s.staked))}</div><p class="sub reveal">Reflect on whether the amounts were consistent with your own spending limits. Past outcomes do not predict future ones.</p>`);
  const report=slide('Reflection','Your activity, in perspective',`<div class="cards">${card('Total stakes',m(s.staked))}${card('Total returns',m(s.returned))}${card('Net result',m(s.net))}${card('Active days',number(s.activeDays))}</div><p class="sub reveal">This is a record of past activity, not guidance about how, when or what to bet on. If betting is causing financial stress or feels difficult to control, consider taking a break and speaking with someone you trust.</p><p class="foot reveal">${esc(scope+note)} Report excludes fees and bonuses and does not represent your full account balance. Independent and unofficial; not affiliated with SportyBet.</p><div class="actions reveal"><button class="act" id="save">Save report data (JSON)</button><label class="act ghost" for="file">Load a file</label><input type="file" id="file" accept=".json,application/json"><button class="act ghost" id="clear">Clear session data</button></div><p class="foot">Exported files remain on your device until you delete them.</p>`);
  app.innerHTML=intro+money+months+frequency+day+spending+report;
  document.getElementById('save').onclick=()=>{
    const url=URL.createObjectURL(new Blob([JSON.stringify(current,null,2)],{type:'application/json'}));
    const a=document.createElement('a'); a.href=url; a.download=demo?'activity-demo.json':'betting-activity-report.json'; a.click(); setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  document.getElementById('clear').onclick=async()=>{try{await chrome.storage.session.remove('wrapped');current=null;start('Session data cleared. Any saved files must be deleted separately.');}catch{start('Could not clear session data.');}};
  document.getElementById('file').onchange=e=>load(e.target.files[0]);
  wireSlides();
}
async function load(file){
  if(!file)return;
  try{if(file.size>15*1024*1024)throw Error('File is too large.');render(JSON.parse(await file.text()));}catch(e){start(e.message||'Could not read file.');}
}
function start(message=''){
  observer?.disconnect(); current=null; dots.innerHTML='';
  app.innerHTML=`<section class="slide t0 in"><div class="kicker">Personal activity report</div><h1>Betting<br>Activity<br><span class="accent">Wrapped</span></h1><p class="sub">Review your historical activity and financial expenditure. Import a saved JSON file or, from an already signed-in supported bet-history page, click the extension toolbar icon to read your records.</p><div class="drop" id="drop"><label class="act" for="file">Choose a data file</label><input id="file" type="file" accept=".json,application/json"><p class="sub">Or drop it here.</p><button class="act ghost" id="demo">View fictional demo</button></div><p class="err" role="status">${esc(message)}</p><p class="foot">No gambling functionality. Data stays on your device unless you choose to save a file.</p></section>`;
  const drop=document.getElementById('drop');
  drop.ondragover=e=>{e.preventDefault();drop.classList.add('over');};
  drop.ondragleave=()=>drop.classList.remove('over');
  drop.ondrop=e=>{e.preventDefault();drop.classList.remove('over');load(e.dataTransfer.files[0]);};
  document.getElementById('file').onchange=e=>load(e.target.files[0]);
  document.getElementById('demo').onclick=()=>render(demoData(),true);
  scrollTo(0,0);
}
addEventListener('resize',fitNumbers);
(async()=>{if(location.hash==='#demo'){render(demoData(),true);return;}
if(location.hash==='#import-error'){start('Could not read history. Check that you are signed in and on the supported history page, or import a file.');return;}
try{const {wrapped}=await chrome.storage.session.get('wrapped');if(wrapped){render(wrapped);return;}}catch{}
start();})();
