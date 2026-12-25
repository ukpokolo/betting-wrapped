// Fixed fictional financial records, not simulated betting or prizes.
export function demoData(){
  const year = new Date().getFullYear();
  const records = Array.from({length:36},(_,i)=>({
    t:new Date(year, Math.min(i%9,new Date().getMonth()), 1, 0,0,0).getTime(),
    stake:[1000,2000,3500,5000][i%4], returned:[0,0,1500,4000,0,2000][i%6]
  })).filter(r=>r.t<=Date.now());
  return {version:3, appearances:{labelled:records.length,entries:records.length*3,sports:[['Football',records.length*2],['Basketball',records.length]],leagues:[['Example League',records.length*2],['Example Cup',records.length]],teams:[['North City',records.length],['East United',records.length-1],['West Athletic',records.length-2]]}, currency:'NGN', year, partial:false, omitted:0, records};
}
