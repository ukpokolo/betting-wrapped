import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeData,computeStats} from '../extension/stats.js';
const t = new Date(2025,0,1).getTime();
test('historical totals, no odds or identifiers persisted',()=>{
 const d=normalizeData({currency:'NGN',records:[{t,stake:100,returned:20,id:'secret',odds:4},{t:t+86400000,stake:200,returned:300}]});
 assert.deepEqual(Object.keys(d.records[0]),['t','stake','returned']);
 const s=computeStats(d);assert.equal(s.staked,300);assert.equal(s.returned,320);assert.equal(s.net,20);assert.equal(s.activeDays,2);assert.equal(s.averageStake,150);
});
test('legacy file conversion filters open bets, duplicates and mixed currency',()=>{
 const d=normalizeData({currency:'NGN',bets:[{id:'a',t,stake:100,win:0,status:30,cur:'NGN'},{id:'a',t,stake:100,win:0,status:30},{id:'b',t,stake:25,win:0,status:10},{id:'c',t,stake:50,win:1,status:20,cur:'GHS'}]});
 assert.equal(d.records.length,1);assert.equal(d.omitted,2);assert.equal(d.partial,true);
});
test('invalid currency and empty records',()=>{
 assert.throws(()=>normalizeData({records:[]}));assert.equal(computeStats(normalizeData({currency:'NGN',records:[]})),null);
});
test('invalid amounts and future dates are excluded',()=>{
 const d=normalizeData({currency:'NGN',records:[{t,stake:-1,returned:1},{t:Date.now()+86400000,stake:2,returned:2},{t,stake:20,returned:0}]});
 assert.equal(d.omitted,2);assert.equal(d.records.length,1);assert.equal(computeStats(d).net,-20);
});
test('historical counts are independent of outcome and extrema distinguish returns from net',()=>{
 const d=normalizeData({currency:'NGN',records:[{t,stake:100,returned:200},{t:t+1,stake:100,returned:0},{t:t+2,stake:50,returned:50},{t:t+3,stake:80,returned:0}],appearances:{labelled:4,entries:8,sports:[['Football',8]],leagues:[['Example',3]],teams:[['Team A',5],['Team B',2]],odds:9}});
 const s=computeStats(d);assert.deepEqual([s.positive,s.negative,s.even],[1,2,1]);assert.equal(s.longestNegative,1);assert.equal(s.largestLoss.stake,100);assert.equal(s.largestReturn.returned,200);assert.deepEqual(s.appearances.teams,[['Team A',5],['Team B',2]]);assert.equal('odds' in s.appearances,false);
});
