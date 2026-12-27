from playwright.sync_api import sync_playwright
from pathlib import Path
import os,threading,http.server,socketserver,datetime,json
ROOT=Path(__file__).resolve().parent
OUT=ROOT/'QA';OUT.mkdir(exist_ok=True)
os.chdir(ROOT)
class H(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
class S(socketserver.TCPServer):allow_reuse_address=True
server=S(('127.0.0.1',0),H);threading.Thread(target=server.serve_forever,daemon=True).start();base=f'http://127.0.0.1:{server.server_address[1]}'
checks=[];errors=[]
def check(name,v):
 assert v,name
 checks.append(name);print('PASS',name,flush=True)
DATE=datetime.datetime(2026,12,27,18,0,tzinfo=datetime.timezone.utc)
NEXT=datetime.datetime(2026,12,28,0,0,1,tzinfo=datetime.timezone.utc)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or None,headless=True,args=['--no-sandbox'])
 c=b.new_context(viewport={'width':1440,'height':900},has_touch=True,reduced_motion='reduce')
 page=c.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
 page.clock.install(time=DATE);page.clock.pause_at(DATE+datetime.timedelta(seconds=1));page.goto(base)
 def bounds():
  return page.evaluate("""() => document.documentElement.scrollWidth<=innerWidth && [...document.querySelectorAll('.pad-btn')].every(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&r.width>=44&&r.height>=44})""")
 check('daily lobby date visible','2026-12-27 UTC' in page.locator('#daily-label').inner_text())
 for w,h in [(320,700),(390,844),(768,1024),(1440,900)]:
  page.set_viewport_size({'width':w,'height':h})
  check(f'lobby no overflow {w}',bounds())
 page.screenshot(path=str(OUT/'daily-lobby.png'))
 page.evaluate("document.getElementById('start-daily').click()")
 def state():
  return page.evaluate("""() => {const target=document.querySelector('#target-name').textContent,buttons=[...document.querySelectorAll('.pad-btn')],labels=buttons.map(x=>x.getAttribute('aria-label'));return {target:target,labels:labels,index:labels.findIndex(x=>x.endsWith(target)),header:document.querySelector('#stage-caption').textContent}}""")
 first=state();check('daily ID frozen initially','PRISM-20261227' in first['header'])
 for i in range(24):
  st=state();idx=st['index'];assert idx>=0
  if i in [0,8,16]:
   check(f'daily phase {i//8+1} correct choice count',len(st['labels'])==[9,12,16][i//8])
   for w,h in [(320,700),(390,844),(768,1024),(1440,900)]:
    page.set_viewport_size({'width':w,'height':h});check(f'daily phase {i//8+1} no overflow {w}',bounds())
    if w==390 and i==16:page.screenshot(path=str(OUT/'daily-memory-mobile.png'))
  if i==16:
   page.clock.run_for(460);check('daily signal visible before 500ms',not page.locator('#target-preview').evaluate("n=>n.classList.contains('hidden')"))
   page.clock.run_for(90);check('daily signal hidden by 550ms',page.locator('#target-preview').evaluate("n=>n.classList.contains('hidden')"))
   page.set_viewport_size({'width':390,'height':844})
   page.locator('.pad-btn').nth(idx).tap();check('daily final mobile touch',page.locator('.pad-btn.correct').count()==1)
   page.set_viewport_size({'width':1440,'height':900})
  else:
   page.clock.run_for(150);page.evaluate("i=>document.querySelectorAll('.pad-btn')[i].click()",idx)
  page.clock.run_for(250)
 check('daily full 24 correct final',page.locator('#finish').is_visible() and page.locator('#accuracy').inner_text()=='100%')
 check('daily result date same','PRISM-20261227' in page.locator('#result-caption').inner_text())
 board=c.new_page();board.on('pageerror',lambda e:errors.append(str(e)));board.goto(base+'/display.html')
 board.locator('[data-mode="daily"]').click();check('monitor daily date today','PRISM-20261227' in board.locator('#board-date').inner_text())
 check('monitor initially empty',board.locator('.leaderboard .empty').count()==1)
 page.locator('#initials').fill('DLY');page.evaluate("document.querySelector('#score-form button').click()")
 check('daily save success','Daily score saved' in page.locator('#score-notice').inner_text())
 check('daily storage isolated from ranked/practice',page.evaluate("!!localStorage.getItem('prism-relay:daily-scores:v1')&&!localStorage.getItem('prism-relay:scores:v3')"))
 board.get_by_text('DLY',exact=True).wait_for();check('monitor receives daily live update',board.get_by_text('DLY',exact=True).is_visible())
 page.screenshot(path=str(OUT/'daily-finish.png'));board.screenshot(path=str(OUT/'daily-scoreboard.png'))
 board.close()
 page.clock.set_system_time(NEXT)
 page.evaluate("document.getElementById('replay').click()")
 replay=state();check('replay freezes prior date across midnight','PRISM-20261227' in replay['header'])
 check('replay same seeded target and choices',replay['target']==first['target'] and replay['labels']==first['labels'])
 page.evaluate("document.getElementById('exit').click()")
 page.evaluate("document.getElementById('start-daily').click()")
 next_state=state();check('new daily begins new UTC date','PRISM-20261228' in next_state['header'])
 check('new day different challenge sequence',next_state['target']!=first['target'] or next_state['labels']!=first['labels'])
 check('no JavaScript exceptions',not errors)
 b.close()
server.shutdown()
(OUT/'daily-browser-report.json').write_text(json.dumps({'passed':len(checks),'checks':checks,'errors':errors},indent=2));print('PASSED',len(checks),'daily browser checks')

