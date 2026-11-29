import sys
from playwright.sync_api import sync_playwright
S=sys.argv[1]
svg=open(S+'/assets/logo.svg').read(); fg=open(S+'/assets/fg.svg').read()
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page()
    def shot(content,size,out,pad=0,bg='transparent'):
        pg.set_viewport_size({'width':size,'height':size})
        pg.set_content(f'<body style="margin:0;background:{bg}"><div style="width:{size}px;height:{size}px;padding:{pad}px;box-sizing:border-box">{content.replace("<svg ","<svg width=100% height=100% ",1)}</div>')
        pg.screenshot(path=out,omit_background=True)
    for d,s in (('mdpi',48),('hdpi',72),('xhdpi',96),('xxhdpi',144),('xxxhdpi',192)):
        import os; os.makedirs(f'{S}/assets/res/mipmap-{d}',exist_ok=True)
        shot(svg,s,f'{S}/assets/res/mipmap-{d}/ic_launcher.png')
        shot(fg,s*108//48,f'{S}/assets/res/mipmap-{d}/ic_launcher_fg.png',pad=s*108//48*20//108)
    shot(svg,512,S+'/assets/icon512.png')
    b.close()
