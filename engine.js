/* PRISM RELAY - original deterministic game engine. No external assets. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.Prism=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const COLORS=[{name:'Ice',hex:'#74f0ff'},{name:'Amber',hex:'#ffd47b'},{name:'Violet',hex:'#b99dff'},{name:'Rose',hex:'#ff85b6'},{name:'Mint',hex:'#79f6b6'},{name:'Azure',hex:'#7e9fff'}];
const SHAPES=['Orbit','Diamond','Triad','Cross','Hex','Hourglass'];
const TOTAL=24;
const CHOICE_COUNTS=[9,12,16], NEAR_COUNTS=[3,7,10], PALETTE_COUNTS=[4,5,6];
const KEYS="123456789ABCDEFG";
const MODES={ranked:[3800,3000,2700],relaxed:[5400,5000,4600]};
function rng(seed){let state=(seed>>>0)||1;return ()=>{state^=state<<13;state^=state>>>17;state^=state<<5;return (state>>>0)/4294967296;};}
function shuffle(xs,r){const out=xs.slice();for(let i=out.length-1;i>0;i--){let j=(r()*(i+1))|0;[out[i],out[j]]=[out[j],out[i]];}return out;}
function card(c,s){return {color:c,shape:s};}
function same(a,b){return a.color===b.color&&a.shape===b.shape;}
function dailyChallenge(date=new Date().toISOString().slice(0,10)){
 const challengeDate=String(date);
 if(!/^\d{4}-\d{2}-\d{2}$/.test(challengeDate))throw Error('Invalid challenge date');
 const parsed=new Date(challengeDate+'T00:00:00.000Z');
 if(Number.isNaN(parsed.getTime())||parsed.toISOString().slice(0,10)!==challengeDate)throw Error('Invalid challenge date');
 let seed=2166136261;
 for(let i=0;i<challengeDate.length;i++)seed=Math.imul(seed^challengeDate.charCodeAt(i),16777619)>>>0;
 return {date:challengeDate,id:'PRISM-'+challengeDate.replace(/-/g,''),seed:seed||1};
}
function createRound(index,seed,mode='ranked'){
 if(!Number.isInteger(index)||index<0||index>=TOTAL)throw Error('Round out of range');
 const rulesMode=mode==='daily'?'ranked':mode;
 const r=rng((seed+(index+1)*2654435761)>>>0),stage=Math.floor(index/8),palette=PALETTE_COUNTS[stage],target=card((r()*palette)|0,(r()*palette)|0);
 const all=[];for(let c=0;c<palette;c++)for(let s=0;s<palette;s++)all.push(card(c,s));
 const other=all.filter(x=>!same(x,target));
 const near=other.filter(x=>x.color===target.color||x.shape===target.shape);
 const far=other.filter(x=>x.color!==target.color&&x.shape!==target.shape);
 const numNear=NEAR_COUNTS[stage], numChoices=CHOICE_COUNTS[stage];
 const choices=shuffle([target,...shuffle(near,r).slice(0,numNear),...shuffle(far,r).slice(0,numChoices-1-numNear)],r);
 return {index,stage,target,choices,limit:(MODES[rulesMode]||MODES.ranked)[stage],hideAt:stage===2&&rulesMode==='ranked'?500:Infinity};
}
function newGame(mode='ranked',seed=Date.now(),challengeDate){
 const game={mode:mode==='daily'?'daily':MODES[mode]?mode:'ranked',seed:seed>>>0,index:0,score:0,streak:0,bestStreak:0,correct:0,wrong:0,missed:0,times:[],history:[]};
 if(game.mode==='daily'){
  const challenge=dailyChallenge(challengeDate);
  game.seed=challenge.seed;game.challengeDate=challenge.date;game.challengeId=challenge.id;
 }
 return game;
}
function answer(game,round,choice,elapsed){
 if(game.index>=TOTAL||round.index!==game.index)throw Error('Stale round');
 let dur=Number.isFinite(elapsed)?Math.max(0,elapsed):round.limit;
 const timedOut=choice==null||dur>=round.limit;
 const correct=!timedOut&&Number.isInteger(choice)&&choice>=0&&choice<round.choices.length&&same(round.choices[choice],round.target);
 const next={...game,index:game.index+1,times:game.times.slice(),history:game.history.slice()};
 let delta=0;
 if(correct){
  next.correct++;next.streak++;next.bestStreak=Math.max(next.bestStreak,next.streak);
  next.times.push(Math.round(dur));delta=100+Math.round(70*(1-dur/round.limit))+Math.min(60,(next.streak-1)*6);
 }else{
  next.streak=0;if(timedOut)next.missed++;else next.wrong++;
 }
 next.score+=delta;next.history.push({round:round.index+1,outcome:correct?'correct':timedOut?'missed':'wrong',ms:Math.round(Math.min(dur,round.limit)),points:delta});
 return {game:next,correct,timedOut,delta};
}
function average(xs){return xs.length?Math.round(xs.reduce((a,b)=>a+b,0)/xs.length):0;}
function medal(g){return g.correct>=22?'Prism master':g.correct>=18?'Diamond relay':g.correct>=12?'Aurora runner':'First spark';}
function result(g){return {score:g.score,correct:g.correct,total:TOTAL,accuracy:Math.round(g.correct/TOTAL*100),mean:average(g.times),bestStreak:g.bestStreak,wrong:g.wrong,missed:g.missed,rank:medal(g),mode:g.mode,...(g.mode==='daily'?{challengeDate:g.challengeDate,challengeId:g.challengeId}:{})};}
function normalizeInitials(v){return String(v||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,3)||'GUEST';}
function addScore(list,entry){if(!Number.isFinite(entry.score)||entry.score<0||entry.score>6000||!MODES[entry.mode])throw Error('Invalid score');const ordered=[...list,{...entry,name:normalizeInitials(entry.name)}].sort((a,b)=>b.score-a.score||b.correct-a.correct||(a.mean||99999)-(b.mean||99999)||a.at-b.at);return Object.keys(MODES).flatMap(m=>ordered.filter(e=>e.mode===m).slice(0,20));}
function dailyEntries(list){
 const entries=[];
 for(const entry of Array.isArray(list)?list:[]){
  if(!entry||entry.mode!=='daily'||typeof entry.challengeDate!=='string'||!Number.isFinite(entry.score)||entry.score<0||entry.score>6000)continue;
  try{
   const challenge=dailyChallenge(entry.challengeDate);
   entries.push({mode:'daily',name:normalizeInitials(entry.name),score:entry.score,correct:Number.isFinite(entry.correct)?entry.correct:0,mean:Number.isFinite(entry.mean)?entry.mean:0,at:Number.isFinite(entry.at)?entry.at:0,challengeDate:challenge.date,challengeId:challenge.id});
  }catch{}
 }
 const dates=[...new Set(entries.map(entry=>entry.challengeDate))].sort().reverse().slice(0,31);
 return dates.flatMap(date=>entries.filter(entry=>entry.challengeDate===date).sort((a,b)=>b.score-a.score||b.correct-a.correct||(a.mean||99999)-(b.mean||99999)||a.at-b.at).slice(0,20));
}
function addDailyScore(list,entry){
 if(!entry||entry.mode!=='daily'||typeof entry.challengeDate!=='string'||!Number.isFinite(entry.score)||entry.score<0||entry.score>6000)throw Error('Invalid daily score');
 const challenge=dailyChallenge(entry.challengeDate);
 return dailyEntries([...(Array.isArray(list)?list:[]),{...entry,challengeId:challenge.id}]);
}
function dailyScoresForDate(list,date){const challenge=dailyChallenge(date);return dailyEntries(list).filter(entry=>entry.challengeDate===challenge.date);}
return {COLORS,SHAPES,TOTAL,MODES,CHOICE_COUNTS,NEAR_COUNTS,KEYS,rng,createRound,newGame,answer,result,same,normalizeInitials,addScore,dailyChallenge,addDailyScore,dailyScoresForDate};
});

