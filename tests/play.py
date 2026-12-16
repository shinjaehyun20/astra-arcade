"""Exercise the built page via its controls. Usage: python tests/play.py [--url https://.../]"""
from pathlib import Path
import argparse,sys,threading,functools,http.server,os,json
from playwright.sync_api import sync_playwright
args=argparse.ArgumentParser()
args.add_argument('--url')
args.add_argument('--out',type=Path,default=Path(os.environ.get('TMPDIR','qa-out'))/'astra-qa')
args.add_argument('--mobile',action='store_true')
args.add_argument('--only',default='0,1,2,3,4,5,6,7')
opt=args.parse_args()
opt.out.mkdir(parents=True,exist_ok=True)
root=Path(__file__).resolve().parents[1]
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
if not opt.url:
 server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(root/'docs')))
 threading.Thread(target=server.serve_forever,daemon=True).start()
 opt.url='http://127.0.0.1:%d/'%server.server_port
with sync_playwright() as pw:
 b=pw.chromium.launch(args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 context=b.new_context(viewport=dict(width=390,height=844) if opt.mobile else dict(width=1280,height=720),is_mobile=opt.mobile,has_touch=True)
 p=context.new_page()
 p.set_default_timeout(15000)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('response',lambda r:errors.append([r.status,r.url]) if r.status>=400 and 'favicon' not in r.url else None)
 p.on('console',lambda m:errors.append(m.text[:200]) if m.type=='error' and 'favicon' not in m.text else None)
 def snap(name):
  p.screenshot(path=opt.out/(('phone-' if opt.mobile else '')+name+'.jpg'),quality=86)
 def click(loc):
  if isinstance(loc,str):loc=p.locator(loc)
  if opt.mobile:loc.tap()
  else:loc.click()
 def wait(n=260):p.wait_for_timeout(n)
 def press(k,t=230):
  p.keyboard.down(k);wait(t);p.keyboard.up(k)
 def state():return p.evaluate("JSON.parse(localStorage.getItem('astra.1.continue.'+location.hash.slice(1))||'null')")
 p.goto(opt.url,wait_until='domcontentloaded')
 p.wait_for_selector('nav button')
 p.evaluate('document.fonts.ready')
 wait();snap('lobby')
 assert p.locator('nav button').count()==8
 p.wait_for_function("document.querySelector('#offline').textContent.includes('READY')",timeout=65000)
 for i in map(int,opt.only.split(',')):
  if opt.mobile:p.set_viewport_size(dict(width=390,height=844))
  click(p.locator('nav button').nth(i))
  if not opt.mobile and p.locator('#mode').inner_text().startswith('1P'):click('#mode')
  if not opt.mobile and i==4 and '협동' not in p.locator('#mode').inner_text():click('#mode')
  print('start',i,p.locator('#mode').inner_text(),flush=True)
  click('#start')
  if i==2 or i==4:snap('options'+str(i))
  click('article .go')
  if i==6:
   f=p.frame_locator('iframe');assert f.locator('#maps .track').nth(3).inner_text(timeout=10000).startswith('스위스')
   assert f.locator('#maps .track').count()==4
   f.locator('#maps .track').nth(3).click();wait();snap('garage')
   f.locator('#start').click()
   f.locator('#game').wait_for(state='visible')
   assert f.locator('.screen').count()==(1 if opt.mobile else 2)
   wait(4400);press('w',420);snap('6');click('#return')
   click('#start');click('article .go')
   click(f.get_by_text('이어 달리기',exact=True))
   f.locator('#game').wait_for(state='visible')
   click('#return');continue
  p.wait_for_selector('#screen',timeout=20000)
  if opt.mobile:p.set_viewport_size(dict(width=844,height=390))
  if i==4:
   wait(1800);snap('intro');press('f');wait(1600)
  if i in (1,2,5):wait(1500)
  if i==0:wait(850)
  if i==7:wait(880)
  if opt.mobile:
   click(p.locator('#touch button').nth(0 if i==0 else 4))
  else:
   if i in (1,2,5):
    p.keyboard.down('d');p.keyboard.down('ArrowLeft');wait(510);p.keyboard.up('d');p.keyboard.up('ArrowLeft')
   p.keyboard.down('f');p.keyboard.down('j');wait(170);p.keyboard.up('f');p.keyboard.up('j')
  wait(130);snap(str(i))
  click('#pause')
  assert p.locator('article h2').inner_text()=='PAUSE'
  click(p.locator('article button').last)
  click('#start')
  assert '이어하기' in p.locator('article').inner_text()
  click('article .go');p.wait_for_selector('#screen')
  wait(160);click('#pause');click(p.locator('article button').last)
  assert p.locator('#lobby').is_visible()
  print('return',i,errors,flush=True)
 print('offline reload',flush=True)
 context.set_offline(True)
 p.reload(wait_until='domcontentloaded')
 p.wait_for_selector('nav button')
 click('#start');click('article .go')
 p.wait_for_selector('#screen, #race')
 wait(650)
 if p.locator('#race').is_visible():p.frame_locator('iframe').locator('#start').wait_for()
 else:assert p.locator('#surface').is_visible()
 print('errors',errors,flush=True)
 assert not errors
 b.close()
