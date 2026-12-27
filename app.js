/* PRISM RELAY UI. All state is local; no network requests. */
(()=>{
'use strict';
const P=Prism,$=id=>document.getElementById(id),KEY='prism-relay:scores:v3',DAILY_KEY='prism-relay:daily-scores:v1';
let game,round,startAt=0,frame=0,nextTimer=0,locked=true,screen='intro',saved=false,boardMode='ranked',boardChallengeDate=null,results;
const stages=[['LOCK IN','Match the signal','Find the pad with the same symbol and color.'],['FILTER','Ignore the decoys','12 choices. Look past lookalikes; only one is exact.'],['MEMORY','Trust your focus','16 choices. The signal fades in 0.5 seconds — remember both features.']];
const glyphPaths=[
 '<circle cx="40" cy="40" r="23" fill="none" stroke="currentColor" stroke-width="7"/><circle cx="40" cy="40" r="7" fill="currentColor"/>',
 '<path d="M40 10 68 40 40 70 12 40Z" fill="none" stroke="currentColor" stroke-width="7" stroke-linejoin="round"/><path d="m40 28 12 12-12 12-12-12Z" fill="currentColor"/>',
 '<path d="M40 10 69 65H11Z" fill="none" stroke="currentColor" stroke-width="7" stroke-linejoin="round"/><circle cx="40" cy="46" r="6" fill="currentColor"/>',
 '<path d="M31 10H49V31H70V49H49V70H31V49H10V31H31Z" fill="currentColor" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>',
 '<path d="M24 12H56L73 40 56 68H24L7 40Z" fill="none" stroke="currentColor" stroke-width="7" stroke-linejoin="round"/><circle cx="40" cy="40" r="7" fill="currentColor"/>',
 '<path d="M16 12H64L45 40 64 68H16L35 40Z" fill="none" stroke="currentColor" stroke-width="7" stroke-linejoin="round"/>'
];
function label(x){return P.COLORS[x.color].name+' '+P.SHAPES[x.shape];}
function glyph(x){return '<svg class="glyph" viewBox="0 0 80 80" style="color:'+P.COLORS[x.color].hex+'" aria-hidden="true">'+glyphPaths[x.shape]+'</svg>';}
function cancel(){cancelAnimationFrame(frame);clearTimeout(nextTimer);locked=true;}
function view(id){screen=id;document.querySelectorAll('.view').forEach(n=>{const active=n.id===id;n.classList.toggle('active',active);n.setAttribute('aria-hidden',String(!active));});window.scrollTo(0,0);}
function drone(state,message){$('guide-drone').className='mini-drone '+state;$('feedback').textContent=message;}
function paintMetrics(){
 $('score').textContent=String(game.score).padStart(4,'0');
 $('streak').textContent=String(game.streak).padStart(2,'0');
 $('round-no').textContent=String(Math.min(game.index+1,P.TOTAL)).padStart(2,'0')+'/'+P.TOTAL;
 $('stage-progress').replaceChildren(...Array.from({length:P.TOTAL},(_,i)=>{const el=document.createElement('span');el.className=game.history[i]?.outcome|| (i===game.index?'current':'');el.title='Round '+(i+1)+': '+(game.history[i]?.outcome||'pending');return el;}));
}
function begin(mode,challengeDate){
 cancel();game=P.newGame(mode,undefined,challengeDate);document.body.dataset.mode=mode;saved=false;results=null;
 view('play');showRound();
}
function showRound(){
 cancel();if(game.index>=P.TOTAL){finish();return;}
 round=P.createRound(game.index,game.seed,game.mode);
 const stage=stages[round.stage];
 $('stage-caption').textContent='PHASE 0'+(round.stage+1)+' / '+stage[0]+(game.mode==='relaxed'?' / PRACTICE':'')+(game.mode==='daily'?' / '+game.challengeId+' · '+game.challengeDate+' UTC':'');
 $('stage-name').textContent=stage[1];
 $('instruction').textContent=round.hideAt===Infinity&&round.stage===2?'Practice: target stays visible.':stage[2];
 $('target-preview').innerHTML=glyph(round.target);
 $('target-preview').classList.remove('hidden');
 $('target-name').textContent=label(round.target);
 $('pad-grid').dataset.count=String(round.choices.length);
 $('choice-count').textContent='SELECT 1 OF '+round.choices.length;
 $('key-hint').textContent=round.choices.length>9?'Keys 1–9, A–'+P.KEYS[round.choices.length-1]:'Keys 1–9 supported';
 $('pad-grid').replaceChildren(...round.choices.map((x,i)=>{
 const el=document.createElement('button');el.className='pad-btn active';el.dataset.index=String(i);el.type='button';el.style.color=P.COLORS[x.color].hex;el.setAttribute('aria-label',P.KEYS[i]+'. '+label(x));el.innerHTML='<small>'+P.KEYS[i]+'</small>'+glyph(x)+'<span class="pad-label">'+label(x)+'</span>';el.addEventListener('click',()=>select(i));return el;
 }));
 drone('',round.stage===2&&game.mode!=='relaxed'?'Only 0.5s to memorize!':game.streak>=3?'Keep that streak alive.':'You have this, pilot.');
 paintMetrics();
 $('timer-fill').style.width='100%';$('remaining').textContent=(round.limit/1000).toFixed(1)+'s';
 startAt=performance.now();locked=false;frame=requestAnimationFrame(tick);
}
function tick(now){
 if(screen!=='play'||locked)return;
 const elapsed=now-startAt,left=Math.max(0,round.limit-elapsed);
 if(elapsed>=round.hideAt&&!$('target-preview').classList.contains('hidden')){
 $('target-preview').classList.add('hidden');$('target-name').textContent='Recall the signal';
 }
 $('timer-fill').style.width=100*left/round.limit+'%';$('remaining').textContent=(left/1000).toFixed(1)+'s';
 if(elapsed>=round.limit){select(null);return;}
 frame=requestAnimationFrame(tick);
}
function select(i){
 if(locked||screen!=='play')return;
 const elapsed=performance.now()-startAt;locked=true;cancelAnimationFrame(frame);
 const {game:updated,correct,timedOut,delta}=P.answer(game,round,i,elapsed);game=updated;
 const buttons=[...$('pad-grid').querySelectorAll('button')];
 buttons.forEach((el,j)=>{el.disabled=true;el.classList.remove('active');if(P.same(round.target,round.choices[j]))el.classList.add(correct?'correct':'reveal');if(!correct&&!timedOut&&i===j)el.classList.add('wrong');});
 $('target-preview').classList.remove('hidden');$('target-name').textContent=label(round.target);
 drone(correct?'happy':'sad',correct?'Perfect match! +'+delta+(game.streak>2?' · '+game.streak+' streak':''):timedOut?'Signal faded. Reset your focus.':'Near match! Check both features.');
 paintMetrics();nextTimer=setTimeout(showRound,correct?230:430);
}
function scores(){
 try{
  const x=JSON.parse(localStorage.getItem(KEY)||'[]');
  return Array.isArray(x)?x.filter(s=>s&&typeof s.name==='string'&&Number.isFinite(s.score)&&P.MODES[s.mode]):[];
 }catch{return [];}
}
function dailyScores(){
 try{const x=JSON.parse(localStorage.getItem(DAILY_KEY)||'[]');return Array.isArray(x)?x:[];}catch{return [];}
}
function refreshDailyLabel(){
 if(!$('daily-label'))return;
 const challenge=P.dailyChallenge();$('daily-label').textContent=challenge.id+' · '+challenge.date+' UTC';
}
function paintBoard(target,mode){
 const date=mode==='daily'?(boardChallengeDate||P.dailyChallenge().date):null;
 const arr=(mode==='daily'?P.dailyScoresForDate(dailyScores(),date):scores().filter(x=>x.mode===mode)).slice(0,10),list=$(target);list.replaceChildren();
 const context=$('board-date');if(context){context.hidden=mode!=='daily';context.textContent=mode==='daily'?'UTC CHALLENGE · '+P.dailyChallenge(date).id+' · '+date:'';}
 if(!arr.length){const li=document.createElement('li');li.className='empty';li.textContent='The first place is yours to claim.';list.append(li);return;}
 arr.forEach((s,i)=>{
 const li=document.createElement('li'),place=document.createElement('span'),name=document.createElement('span'),points=document.createElement('span');
 place.className='place';name.className='player';points.className='points';
 place.textContent=String(i+1).padStart(2,'0');name.textContent=s.name;points.textContent=s.score.toLocaleString('en-US');
 li.append(place,name,points);list.append(li);
 });
}
function finish(){
 cancel();results=P.result(game);boardMode=game.mode;
 boardChallengeDate=game.mode==='daily'?game.challengeDate:P.dailyChallenge().date;
 $('rank').textContent=results.rank;$('final-score').textContent=results.score.toLocaleString('en-US');$('result-caption').textContent=results.mode==='daily'?'Daily challenge · '+results.challengeId+' · '+results.challengeDate+' UTC':results.mode==='ranked'?'Ranked relay score':'Practice relay score';
 $('accuracy').textContent=results.accuracy+'%';$('avg').textContent=results.mean?results.mean+'ms':'—';$('best-streak').textContent=results.bestStreak;
 $('history').replaceChildren(...game.history.map(r=>{const sp=document.createElement('span');sp.className=r.outcome;sp.title='Round '+r.round+': '+r.outcome+' · '+r.ms+'ms';return sp;}));
 $('initials').value='';$('score-form').querySelector('button').disabled=false;$('score-notice').textContent=game.mode==='daily'?'Daily score is local; repeat attempts may be memorized.':'Saved only on this device.';
 $('replay').textContent=game.mode==='daily'?'Replay same daily challenge ↗':'Play again ↗';
 chooseBoard(boardMode,boardChallengeDate);view('finish');$('replay').focus({preventScroll:true});
}
function chooseBoard(m,date){boardMode=m;if(m==='daily')boardChallengeDate=date||P.dailyChallenge().date;document.querySelectorAll('.mode').forEach(b=>{b.classList.toggle('selected',b.dataset.mode===m);b.setAttribute('aria-pressed',String(b.dataset.mode===m));});paintBoard('leaderboard',boardMode);}
if($('intro')){
 $('start-ranked').addEventListener('click',()=>begin('ranked'));$('start-relaxed').addEventListener('click',()=>begin('relaxed'));
 $('start-daily').addEventListener('click',()=>{refreshDailyLabel();begin('daily');});refreshDailyLabel();setInterval(refreshDailyLabel,60000);
 $('exit').addEventListener('click',()=>{cancel();game=null;view('intro');$('start-ranked').focus();});
 $('replay').addEventListener('click',()=>begin(game.mode,game.mode==='daily'?game.challengeDate:undefined));$('lobby').addEventListener('click',()=>{cancel();view('intro');$('start-ranked').focus();});
 $('score-form').addEventListener('submit',e=>{
  e.preventDefault();if(saved||!results||screen!=='finish')return;
  try{const entry={...results,name:$('initials').value,at:Date.now()};
  if(results.mode==='daily')localStorage.setItem(DAILY_KEY,JSON.stringify(P.addDailyScore(dailyScores(),entry)));
  else localStorage.setItem(KEY,JSON.stringify(P.addScore(scores(),entry)));
  saved=true;$('score-form').querySelector('button').disabled=true;$('score-notice').textContent=results.mode==='daily'?'Daily score saved on this device.':'Score saved on this device.';chooseBoard(results.mode,results.challengeDate);
  }catch{$('score-notice').textContent='Local storage unavailable. Your score was not saved.';}
 });
 document.addEventListener('keydown',e=>{const i=P.KEYS.indexOf(e.key.toUpperCase());if(screen==='play'&&!e.repeat&&e.key.length===1&&i>=0&&i<round.choices.length&&!e.ctrlKey&&!e.altKey&&!e.metaKey){e.preventDefault();select(i);}});
 $('motion').addEventListener('click',()=>{const reduced=document.body.classList.toggle('reduce-motion');$('motion').setAttribute('aria-pressed',String(reduced));$('motion').textContent='◌ Motion: '+(reduced?'reduced':'auto');});
}
if($('leaderboard'))document.querySelectorAll('.mode').forEach(btn=>btn.addEventListener('click',()=>chooseBoard(btn.dataset.mode,screen==='finish'&&results?.mode==='daily'?results.challengeDate:undefined)));
if($('display-view')){chooseBoard('ranked');document.addEventListener('visibilitychange',()=>{if(boardMode==='daily')boardChallengeDate=P.dailyChallenge().date;paintBoard('leaderboard',boardMode);});setInterval(()=>{if(boardMode==='daily')boardChallengeDate=P.dailyChallenge().date;paintBoard('leaderboard',boardMode);},3000);}
window.addEventListener('storage',e=>{if($('leaderboard')&&((e.key===KEY&&boardMode!=='daily')||(e.key===DAILY_KEY&&boardMode==='daily')))paintBoard('leaderboard',boardMode);});
})();

