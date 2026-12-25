import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const code=readFileSync(new URL('../extension/content.js',import.meta.url),'utf8');
const now=Date.now(), t=new Date(new Date().getFullYear(),0,1).getTime();
function context(path, orders) {
 const requests=[];
 const el=()=>({style:{},setAttribute(){},append(){},attachShadow(){return el()},remove(){}});
 const ctx={location:{protocol:'https:',hostname:'www.sportybet.com',pathname:path},document:{createElement:el,documentElement:{append(){}}},fetch:async(url,opts)=>{requests.push({url,opts});return {ok:true,json:async()=>({bizCode:10000,data:{entityList:orders,totalNum:orders.length}})}},setTimeout,Date};
 return {ctx,requests};
}
test('import is GET-only, drops strategy fields and identifiers; excludes unsupported rows',async()=>{
 const {ctx,requests}=context('/ng/my_account/bet_history',[
 {orderId:'a',createTime:t,totalStake:100,totalWinnings:0,winningStatus:30,currency:'NGN',selections:[{odds:5,home:'x'}]},
 {orderId:'a',createTime:t,totalStake:100,totalWinnings:0,winningStatus:30,currency:'NGN'},
 {orderId:'b',createTime:now,totalStake:200,totalWinnings:40,winningStatus:20,currency:'NGN'},
 {orderId:'c',createTime:t,totalStake:40,totalWinnings:0,winningStatus:10,currency:'NGN'}]);
 const result=await vm.runInNewContext(code,ctx);
 assert.equal(result.ok,true);assert.equal(result.data.records.length,2);assert.equal(result.data.omitted,1);
 assert.deepEqual(Object.keys(result.data.records[0]).sort(),['returned','stake','t']);
 assert.equal(requests.length,1);assert.equal(requests[0].opts.method,'GET');assert.match(requests[0].url,/realbetlist/);
 assert.equal(result.data.partial,false);
});
test('off-history route cannot initiate an import',async()=>{
 const {ctx,requests}=context('/ng/sports',[]);
 const result=await vm.runInNewContext(code,ctx);assert.equal(result.ok,false);assert.equal(requests.length,0);
});
test('ISO dates import and only aggregate match labels are retained',async()=>{
 const {ctx}=context('/ng/my_account/bet_history',[{orderId:'private',createTime:new Date(t).toISOString(),totalStake:100,totalWinnings:200,winningStatus:20,currency:'NGN',selections:[{sportId:'sr:sport:1',tournamentName:'Example League',home:'North City',away:'East United',odds:99,outcomeDesc:'secret pick'}]}]);
 const result=await vm.runInNewContext(code,ctx);
 assert.equal(result.ok,true);assert.equal(result.data.records.length,1);assert.equal(result.data.appearances.entries,1);
 assert.equal(result.data.appearances.teams.length,2);assert.equal(result.data.appearances.leagues[0][1],1);
 const json=JSON.stringify(result.data);assert.equal(json.includes('secret pick'),false);assert.equal(json.includes('private'),false);assert.equal(json.includes('odds'),false);
});
