from playwright.sync_api import sync_playwright
from pathlib import Path
import json,threading,http.server,socketserver,os,datetime
ROOT=Path(__file__).resolve().parent;os.chdir(ROOT)
class S(socketserver.TCPServer):allow_reuse_address=True
class H(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=S(('127.0.0.1',0),H);threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_address[1]}';out=ROOT/'QA';out.mkdir(exist_ok=True)
checks=[];errors=[]
def check(name,value):
 assert value,name
 checks.append(name);print('PASS',name,flush=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or None,headless=True,args=['--no-sandbox'])
 c=b.new_context(viewport={'width':1440,'height':900},has_touch=True,reduced_motion='reduce')
 page=c.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
 page.clock.install(time=datetime.datetime(2026,12,27,18,0,0,tzinfo=datetime.timezone.utc));page.clock.pause_at(datetime.datetime(2026,12,27,18,0,1,tzinfo=datetime.timezone.utc))
 page.goto(base);page.evaluate("document.querySelector('#start-ranked').click()")
 def get_choice():
  return page.evaluate("""() => {const t=document.getElementById('target-name').textContent,b=[...document.querySelectorAll('.pad-btn')];const i=b.findIndex(x=>x.getAttribute('aria-label').endsWith(t));return [i,b.length,b[i]?.getAttribute('aria-label').split('.')[0]]}""")
 def no_overflow():
  return page.evaluate("""() => document.documentElement.scrollWidth<=innerWidth && [...document.querySelectorAll('.pad-btn')].every(x=>{let r=x.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&r.width>=44&&r.height>=44})""")
 def layout_screens(stage):
  for w,h in [(1440,900),(390,844),(768,1024),(320,700)]:
   page.set_viewport_size({'width':w,'height':h});page.clock.run_for(1)
   check(f'phase {stage} readable bounds {w}x{h}',no_overflow())
   page.screenshot(path=str(out/f'phase{stage}-{w}.png'))
  page.set_viewport_size({'width':1440,'height':900})
 high_key=False
 for i in range(24):
  idx,count,key=get_choice();assert idx>=0,(i,idx)
  if i in (0,8,16):
   stage=i//8+1;check(f'phase {stage} count',count==[9,12,16][stage-1]);layout_screens(stage)
  if i==16:
   page.clock.run_for(470)
   check('target visible immediately before 500ms',not page.locator('#target-preview').evaluate("n=>n.classList.contains('hidden')"))
   page.clock.run_for(80)
   check('target concealed by 550ms',page.locator('#target-preview').evaluate("n=>n.classList.contains('hidden')"))
   check('hidden glyph has no lingering visibility',page.locator('#target-preview .glyph').evaluate("n=>getComputedStyle(n).visibility==='hidden'"))
   page.screenshot(path=str(out/'memory-hidden.png'))
  else:page.clock.run_for(180)
  if i==3:
   page.evaluate("i=>document.querySelectorAll('.pad-btn')[i].click()",(idx+1)%count)
   check('wrong answer feedback',page.locator('.pad-btn.wrong').count()==1 and page.locator('.pad-btn.reveal').count()==1)
   page.clock.run_for(450)
  elif i in (8,16):
   page.set_viewport_size({'width':390,'height':844})
   page.locator('.pad-btn').nth(idx).tap()
   check(f'touch works phase {i//8+1}',page.locator('.pad-btn.correct').count()==1)
   page.clock.run_for(250);page.set_viewport_size({'width':1440,'height':900})
  elif idx>=9 and not high_key:
   page.keyboard.press(key);check('letter key works above 9',page.locator('.pad-btn.correct').count()==1);high_key=True;page.clock.run_for(250)
  else:
   page.evaluate("i=>document.querySelectorAll('.pad-btn')[i].click()",idx);page.clock.run_for(250)
 check('letter-key case exercised',high_key)
 check('full 24-round final',page.locator('#finish').is_visible() and page.locator('#accuracy').inner_text()=='96%')
 page.screenshot(path=str(out/'finish-desktop.png'))
 page.locator('#initials').fill('V3');page.evaluate("document.querySelector('#score-form button').click()")
 check('save score',page.locator('#score-notice').inner_text()=='Score saved on this device.')
 check('new leaderboard version isolated',page.evaluate("!!localStorage.getItem('prism-relay:scores:v3')&&!localStorage.getItem('prism-relay:scores:v1')"))
 board=c.new_page();board.goto(base+'/display.html');check('second display',board.get_by_text('V3',exact=True).is_visible());board.close()
 page.evaluate("document.getElementById('replay').click()");check('replay resets score and 9 choices',page.locator('#score').inner_text()=='0000' and page.locator('.pad-btn').count()==9)
 page.evaluate("document.getElementById('exit').click()");page.evaluate("document.getElementById('start-relaxed').click()")
 for i in range(16):
  idx,count,key=get_choice();page.evaluate("i=>document.querySelectorAll('.pad-btn')[i].click()",idx);page.clock.run_for(250)
 page.clock.run_for(900)
 check('practice final target stays visible',not page.locator('#target-preview').evaluate("n=>n.classList.contains('hidden')"))
 check('practice labels all 16 choices',page.locator('.pad-label:visible').count()==16)
 page.set_viewport_size({'width':390,'height':844});page.screenshot(path=str(out/'practice-mobile.png'))
 check('practice mobile readable touch bounds',no_overflow())
 check('no JavaScript errors',not errors);b.close()
server.shutdown()
(out/'browser-report.json').write_text(json.dumps({'passed':len(checks),'checks':checks,'errors':errors},indent=2))
print('PASSED',len(checks),'browser checks',flush=True)

