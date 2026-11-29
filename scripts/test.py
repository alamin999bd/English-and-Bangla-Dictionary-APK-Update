import sys,subprocess,time
from playwright.sync_api import sync_playwright
S=sys.argv[1]
srv=subprocess.Popen(['python3','-m','http.server','8765','-d',S+'/www'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
errs=[]
try:
 with sync_playwright() as p:
  b=p.chromium.launch();pg=b.new_page(viewport={'width':390,'height':800},device_scale_factor=1)
  pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:m.type=='error' and errs.append(m.text))
  pg.goto('http://localhost:8765/index.html');pg.wait_for_timeout(1500)
  def s(q,name):
   pg.fill('#q',q);pg.press('#q','Enter');pg.wait_for_timeout(900)
   print('##',q,'|',pg.inner_text('#main')[:350].replace('\n',' / '))
   pg.screenshot(path=f'{S}/shot_{name}.png')
  pg.screenshot(path=S+'/shot_home.png')
  s('serendipity','en');s('apple','apple');s('পানি','bn1');s('বইগুলো','bn2');s('আমি ভাত খাচ্ছি','bn3');s('I am going to school','en2');s('যাচ্ছি','bn4');s('good morning','ph');s('running','run')
  pg.click('.cb[data-go=games]');pg.wait_for_timeout(300);pg.click('[data-game=en2bn]');pg.wait_for_timeout(500);print(pg.inner_text('#main')[:150])
  pg.click('#bMenu');pg.wait_for_timeout(400);pg.screenshot(path=S+'/shot_drawer.png');pg.mouse.click(380,400)
  pg.click('.cb[data-go=home]');pg.evaluate("document.querySelector('[data-go=grammar]').click()");pg.wait_for_timeout(500);print(pg.inner_text('#main')[:200])
  b.close()
finally: srv.terminate()
print('ERRORS',errs)
