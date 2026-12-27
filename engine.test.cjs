const test=require('node:test'),assert=require('node:assert/strict'),P=require('./engine');
test('6,000 deterministic rounds, 9→12→16 unique choices and near-match density',()=>{
 for(let seed=1;seed<=250;seed++)for(let i=0;i<P.TOTAL;i++){
 const r=P.createRound(i,seed);assert.deepEqual(r,P.createRound(i,seed));
 assert.equal(r.choices.length,[9,12,16][r.stage]);
 assert.equal(new Set(r.choices.map(x=>x.color+':'+x.shape)).size,r.choices.length);
 assert.equal(r.choices.filter(x=>P.same(x,r.target)).length,1);
 assert.equal(r.choices.filter(x=>!P.same(x,r.target)&&(x.color===r.target.color||x.shape===r.target.shape)).length,[3,7,10][r.stage]);
 }
});
test('300 full simulated 24-trial games, perfect/wrong/expired and index above 9',()=>{
 let highIndex=0;
 for(const mode of ['ranked','relaxed'])for(let seed=1;seed<=50;seed++){
 let a=P.newGame(mode,seed),b=P.newGame(mode,seed),c=P.newGame(mode,seed);
 for(let i=0;i<P.TOTAL;i++){let r=P.createRound(i,seed,mode);const idx=r.choices.findIndex(x=>P.same(x,r.target));if(idx>=9)highIndex++;
 a=P.answer(a,r,idx,100).game;b=P.answer(b,r,(idx+1)%r.choices.length,100).game;c=P.answer(c,r,null,r.limit).game;}
 assert.equal(a.correct,24);assert.equal(a.bestStreak,24);assert.equal(P.result(a).rank,'Prism master');assert.equal(P.result(a).accuracy,100);assert.equal(b.wrong,24);assert.equal(c.missed,24);assert.equal(b.score,0);assert.equal(c.score,0);assert.ok(a.score<=6000);
 }
 assert.ok(highIndex>100);
});
test('500ms concealment, mode separation, stale and invalid choices handled',()=>{
 let game=P.newGame('ranked',123),r=P.createRound(0,123),idx=r.choices.findIndex(x=>P.same(x,r.target));
 assert.equal(P.answer(game,r,idx,r.limit).game.missed,1);assert.equal(P.answer(game,r,15,50).game.wrong,1);
 game=P.answer(game,r,idx,50).game;assert.throws(()=>P.answer(game,r,idx,50),/Stale/);
 assert.equal(P.createRound(16,1).hideAt,500);assert.equal(P.createRound(16,1,'relaxed').hideAt,Infinity);
 assert.equal(P.KEYS.length,16);assert.equal(new Set(P.KEYS).size,16);assert.equal(P.KEYS[15],'G');
 assert.ok(8*P.MODES.ranked.reduce((a,b)=>a+b,0)+24*430<=90000);
});
test('leaderboards stay independent, sanitized initials and score guard',()=>{
 let a=[];for(let i=0;i<30;i++)a=P.addScore(a,{name:'X',score:i,correct:1,mean:20,at:i,mode:'ranked'});
 a=P.addScore(a,{name:'<x>!',score:22,correct:1,mean:20,at:0,mode:'relaxed'});
 assert.equal(a.filter(x=>x.mode==='ranked').length,20);assert.equal(a.find(x=>x.mode==='relaxed').name,'X');assert.throws(()=>P.addScore(a,{name:'BAD',score:99999,mode:'ranked'}));
});
test('daily UTC challenge is deterministic for all 24 ranked-rule rounds',()=>{
 const first=P.dailyChallenge('2026-12-28'),sameDate=P.dailyChallenge('2026-12-28'),nextDate=P.dailyChallenge('2026-12-29');
 assert.deepEqual(first,sameDate);assert.notEqual(first.seed,nextDate.seed);assert.notEqual(first.id,nextDate.id);
 let daily=P.newGame('daily',123,'2026-12-28'),ranked=P.newGame('ranked',first.seed);
 assert.equal(daily.seed,first.seed);assert.equal(daily.challengeDate,first.date);assert.equal(daily.challengeId,first.id);
 const different=P.newGame('daily',123,'2026-12-29');
 assert.ok(Array.from({length:P.TOTAL},(_,i)=>P.createRound(i,daily.seed,'daily')).some((round,i)=>!P.same(round.target,P.createRound(i,different.seed,'daily').target)||round.choices.some((choice,j)=>!P.same(choice,P.createRound(i,different.seed,'daily').choices[j]))));
 for(let i=0;i<P.TOTAL;i++){
  const challengeRound=P.createRound(i,daily.seed,'daily'),rankedRound=P.createRound(i,ranked.seed,'ranked');
  assert.deepEqual(challengeRound,rankedRound);assert.equal(challengeRound.choices.length,[9,12,16][challengeRound.stage]);
  const choice=challengeRound.choices.findIndex(x=>P.same(x,challengeRound.target));
  const dailyResult=P.answer(daily,challengeRound,choice,100);daily=dailyResult.game;
  const rankedResult=P.answer(ranked,rankedRound,choice,100);ranked=rankedResult.game;
  assert.equal(daily.score,ranked.score);assert.deepEqual(daily.history,ranked.history);
 }
 assert.equal(daily.index,24);assert.equal(daily.correct,24);assert.equal(P.result(daily).challengeId,first.id);assert.equal(P.result(ranked).challengeId,undefined);
});
test('daily replay keeps its frozen challenge date and seed',()=>{
 const original=P.newGame('daily',1,'2026-12-28'),replay=P.newGame(original.mode,undefined,original.challengeDate);
 assert.equal(replay.challengeDate,original.challengeDate);assert.equal(replay.challengeId,original.challengeId);assert.equal(replay.seed,original.seed);
 assert.throws(()=>P.dailyChallenge('2026-02-29'),/Invalid challenge date/);
});
test('daily rankings isolate challenge dates and modes and stay bounded',()=>{
 let daily=[];
 daily=P.addDailyScore(daily,{mode:'daily',challengeDate:'2026-12-28',name:'low',score:100,correct:10,mean:500,at:1});
 daily=P.addDailyScore(daily,{mode:'daily',challengeDate:'2026-12-28',name:'top',score:200,correct:20,mean:400,at:2});
 daily=P.addDailyScore(daily,{mode:'daily',challengeDate:'2026-12-29',name:'other',score:150,correct:15,mean:450,at:3});
 assert.deepEqual(P.dailyScoresForDate(daily,'2026-12-28').map(x=>x.name),['TOP','LOW']);
 assert.deepEqual(P.dailyScoresForDate(daily,'2026-12-29').map(x=>x.name),['OTH']);
 assert.equal(P.addScore([],{mode:'ranked',name:'R',score:200,correct:20,mean:400,at:4}).length,1);
 assert.throws(()=>P.addScore([],{mode:'daily',challengeDate:'2026-12-28',score:100}));
 assert.throws(()=>P.addDailyScore(daily,{mode:'relaxed',challengeDate:'2026-12-28',score:100}));
 for(let i=0;i<25;i++)daily=P.addDailyScore(daily,{mode:'daily',challengeDate:'2026-12-28',name:'P'+i,score:300+i,correct:24,mean:100,at:10+i});
 assert.equal(P.dailyScoresForDate(daily,'2026-12-28').length,20);
 for(let i=0;i<35;i++){
  const date=new Date(Date.UTC(2026,0,1+i)).toISOString().slice(0,10);
  daily=P.addDailyScore(daily,{mode:'daily',challengeDate:date,name:'D',score:i,correct:1,mean:100,at:i});
 }
 assert.ok(daily.length<=31*20);assert.ok(new Set(daily.map(x=>x.challengeDate)).size<=31);
});
test('malformed daily dates cannot fall back to today or cross scoreboards',()=>{
 const today=P.dailyChallenge().date,malformed=[
  {mode:'daily',name:'MISS',score:400},
  {mode:'daily',name:'UNDEF',score:400,challengeDate:undefined},
  {mode:'daily',name:'NULL',score:400,challengeDate:null},
  {mode:'daily',name:'NUMBER',score:400,challengeDate:20261228},
  {mode:'daily',name:'BAD',score:400,challengeDate:'not-a-date'},
  {mode:'daily',name:'INVALID',score:400,challengeDate:'2026-02-29'}
 ];
 assert.deepEqual(P.dailyScoresForDate(malformed,today),[]);
 for(const entry of malformed)assert.throws(()=>P.addDailyScore([],entry));
 const ranked=P.addScore([],{mode:'ranked',name:'R',score:500,correct:10,mean:300,at:1});
 const rankedAndPractice=P.addScore(ranked,{mode:'relaxed',name:'P',score:500,correct:10,mean:300,at:2});
 assert.deepEqual(P.dailyScoresForDate([...malformed,...rankedAndPractice],today),[]);
 const valid=P.addDailyScore([], {mode:'daily',name:'SAFE',score:450,correct:12,mean:250,at:3,challengeDate:today});
 assert.deepEqual(P.dailyScoresForDate([...malformed,...rankedAndPractice,...valid],today).map(entry=>entry.name),['SAF']);
});
