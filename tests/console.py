"""Additional integration paths. Fake pad events and idle time are confined to Chromium."""
from pathlib import Path
import argparse, threading, functools, http.server, os
from playwright.sync_api import sync_playwright
args=argparse.ArgumentParser()
args.add_argument('--url')
args.add_argument('--out',type=Path,default=Path(os.environ.get('TMPDIR','qa-out'))/'astra-qa')
opts=args.parse_args()
opts.out.mkdir(exist_ok=True,parents=True)
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
if not opts.url:
 server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(Path(__file__).resolve().parents[1]/'docs')))
 threading.Thread(target=server.serve_forever,daemon=True).start()
 opts.url='http://127.0.0.1:%d/'%server.server_port
with sync_playwright() as pw:
 b=pw.chromium.launch(args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page(viewport={'width':1280,'height':720})
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda m:errors.append(m.text[:200]) if m.type=='error' and 'favicon' not in m.text else None)
 p.add_init_script("""window.simPads=[0,1].map(()=>({axes:[0,0],buttons:Array.from({length:17},()=>({pressed:false}))}))
 navigator.getGamepads=()=>simPads
 let shift=0
 const raf=requestAnimationFrame.bind(window)
 const clock=performance.now.bind(performance);performance.now=()=>clock()+shift
 window.advanceIdle=()=>{shift+=51000}
 window.requestAnimationFrame=callback=>raf(time=>callback(time+shift))""")
 p.set_default_timeout(14000)
 p.goto(opts.url)
 def snap(tag):p.screenshot(path=opts.out/(tag+'.jpg'),quality=87)
 def pulse(i,k,held=False):
  p.evaluate("([i,k])=>simPads[i].buttons[k].pressed=true",[i,k])
  p.evaluate("new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))")
  if not held:
   p.evaluate("([i,k])=>simPads[i].buttons[k].pressed=false",[i,k])
   p.evaluate("new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))")
 p.wait_for_selector('nav button')
 p.wait_for_function("document.querySelector('#pads').textContent.includes('2')")
 pulse(0,15);assert p.locator('h1').inner_text().startswith('IRON')
 pulse(1,13);assert '2P' in p.locator('#mode').inner_text()
 pulse(0,0);pulse(0,9);p.wait_for_selector('#screen')
 p.wait_for_timeout(1700)
 pulse(0,15,True);pulse(1,15,True);p.wait_for_timeout(350);pulse(0,9)
 p.wait_for_selector('article .go')
 v=p.evaluate("JSON.parse(localStorage.getItem('astra.1.continue.1.1.0.1'))")
 assert v['heroes'][0]['x']>170 and v['heroes'][1]['x']>290
 pulse(0,15);pulse(1,15)
 pulse(0,14);pulse(0,0);p.wait_for_selector('#lobby')
 pulse(0,3);p.locator('.keys button').nth(4).click();pulse(0,6)
 assert p.evaluate("JSON.parse(localStorage.getItem('astra.1.pad'))[0][0]")==6
 p.locator('.keys button').nth(12).click();p.keyboard.press('q')
 p.locator('article .go').click();p.reload()
 assert p.evaluate("JSON.parse(localStorage.getItem('astra.1.keys'))[1][4]")=='KeyQ'
 print('Two virtual pads, menu, 2P movement, pause, keyboard and pad remapping OK',flush=True)
 p.evaluate('advanceIdle()')
 p.wait_for_selector('#demo')
 p.keyboard.press('Space');p.wait_for_selector('#lobby')
 print('Idle demo and return OK',flush=True)
 p.locator('nav button').nth(3).click();p.locator('#start').click()
 p.locator('.opts button').nth(1).click();p.locator('article .go').click()
 p.wait_for_selector('#screen');p.wait_for_timeout(650);snap('station')
 p.locator('#pause').click();p.locator('article button').last.click()
 p.locator('nav button').nth(4).click();p.locator('#mode').click();p.locator('#mode').click()
 p.locator('#start').click();p.locator('article .go').click();p.wait_for_selector('#screen')
 def observe():
  p.locator('#pause').click()
  s=p.evaluate("JSON.parse(localStorage.getItem('astra.1.continue.4.2.0.1'))")
  assert s and s['v']==1
  p.locator('article .go').click()
  return s
 seen=False
 for i in range(65):
  p.wait_for_timeout(510)
  state=observe()
  if not seen and 5.1<state['intro']<8.35:
   p.wait_for_timeout(170);snap('signal');seen=True
  if state['t']>1.5:break
 assert state['t']>1.5 and seen
 p.keyboard.press('d');p.wait_for_timeout(170);p.keyboard.press('f');p.wait_for_timeout(450)
 snap('fleet')
 state=observe()
 assert state['sides'][0]['cursor']!=0 and (state['units'] or state['total'])
 print('Station, RTS 2P duel, unskipped cinematic to field, command OK',flush=True)
 assert not errors,errors
 b.close()
