// Produce a self-contained browser preview using the exact extension renderer and stats.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';

const root = new URL('../', import.meta.url);
const read = name => readFileSync(new URL('extension/'+name,root),'utf8');
const stats = read('stats.js').replace(/^export /gm,'');
const demo = read('demo.js').replace(/^export /gm,'');
let report = read('wrapped.js').replace(/^import .*;\s*$/gm,'')
  .replace(/\(async\(\)=>\{if\(location\.hash[\s\S]*$/, '')
  .replace("current=data; demo=isDemo;", "current=data; demo=isDemo; document.getElementById('preview-status').textContent=demo?'Fictional demo — not your account':'Local imported report';")
  .replace("document.getElementById('clear').onclick=async()=>{try{await chrome.storage.session.remove('wrapped');current=null;start('Session data cleared. Any saved files must be deleted separately.');}catch{start('Could not clear session data.');}};", "document.getElementById('clear').onclick=()=>{current=null;start('Report cleared from this page. Saved files must be deleted separately.');document.getElementById('preview-status').textContent='No data loaded';};")
  .replace('Clear session data','Clear report data')
  .replace('Import a saved JSON file or, from an already signed-in supported bet-history page, click the extension toolbar icon to read your records.','Import a saved JSON file. This offline preview cannot retrieve account history.')
  .replace('function start(message=\'\'){','function start(message=\'\'){ document.getElementById(\'preview-status\').textContent=\'No data loaded\';');
const script = stats+'\n'+demo+'\n'+report+'\n'+
  "document.getElementById('preview-file').onchange=e=>load(e.target.files[0]);\n"+
  "document.getElementById('preview-demo').onclick=()=>render(demoData(),true);\n"+
  "render(demoData(),true);";
// Execute real renderer on a minimal DOM stub to produce actual initial demo content.
// A static fallback remains readable on file previewers that disable JS.
const nodes = new Map();
function node(id) {
  if (!nodes.has(id)) nodes.set(id,{innerHTML:'',textContent:'',children:[],querySelectorAll:()=>[],classList:{add(){},toggle(){}},style:{}});
  return nodes.get(id);
}
const context = {document:{getElementById:node},addEventListener(){},scrollTo(){},IntersectionObserver:class {observe(){} disconnect(){}}};
vm.runInNewContext(script,context);
const staticMarkup = node('app').innerHTML.replace(/<section class="slide">/g,(_,offset)=>'<section class="slide in">').replace(/<section class="slide in">/g,(()=>{let i=0;const n=(node('app').innerHTML.match(/<section class="slide">/g)||[]).length;return()=>'<section class="slide in '+(i===n-1?'tr':'t'+(i++%11))+'">';})());
if (!staticMarkup.includes('Fictional demo') || !staticMarkup.includes('Your total stakes')) throw Error('Preview generation failed');
const style=read('wrapped.css')+`
.preview-toolbar{position:sticky;top:0;z-index:20;display:flex;gap:8px;align-items:center;flex-wrap:wrap;background:#100a1d;color:white;padding:10px 16px;border-bottom:1px solid #ffffff2b;font:600 13px system-ui}
.preview-toolbar span{margin-right:auto}.preview-toolbar .act{padding:9px 12px;font-size:12px}
.preview-toolbar .act.ghost{background:#ffffff20;color:white}.preview-toolbar label.act{background:#38e8ff}
.slide{scroll-margin-top:64px}.preview-toolbar input{display:none}.preview-toolbar label{cursor:pointer}
@media(max-width:480px){.preview-toolbar span{width:100%}.preview-toolbar{padding:8px 12px}}
`;
const html='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><title>Betting Activity Wrapped — offline preview</title><style>'+style+'</style></head><body><header class="preview-toolbar"><span id="preview-status">Fictional demo — not your account</span><label class="act" for="preview-file">Import JSON</label><input id="preview-file" type="file" accept=".json,application/json"><button class="act ghost" id="preview-demo">Demo</button></header><nav class="dots" id="dots" aria-label="Report sections"></nav><main id="app">'+staticMarkup+'</main><noscript><p style="padding:16px;color:white">This device is displaying the static fictional report. Open the file in a browser with JavaScript enabled to import your own history.</p></noscript><script>'+script.replace(/<\/script/gi,'<\\/script')+'</script></body></html>';
mkdirSync(new URL('dist/',root),{recursive:true});
writeFileSync(new URL('dist/betting-wrapped-preview.html',root),html);
console.log('Generated standalone preview with inline CSS, code and pre-rendered fictional report.');
