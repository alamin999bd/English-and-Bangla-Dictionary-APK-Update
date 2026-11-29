import sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
S=sys.argv[1]; N=S+'/pkgs/node_modules/@fontsource/'
def glyph(fp,ch,size,x,y):
    f=TTFont(fp); gs=f.getGlyphSet(); cm=f.getBestCmap(); g=cm[ord(ch)]
    upm=f['head'].unitsPerEm; sc=size/upm
    pen=SVGPathPen(gs); tp=TransformPen(pen,(sc,0,0,-sc,x,y)); gs[g].draw(tp)
    return pen.getCommands(), gs[g].width*sc
A,aw=glyph(N+'inter/files/inter-latin-700-normal.woff','A',250,0,0)
B,bw=glyph(N+'noto-sans-bengali/files/noto-sans-bengali-bengali-700-normal.woff','অ',230,0,0)
# layout in 512 box: A left-top, অ right-bottom
def svg(bg=True,pad=0):
    r='<rect width="512" height="512" rx="112" fill="url(#g)"/>' if bg else ''
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2b3a8f"/><stop offset="1" stop-color="#0f1b4d"/></linearGradient><linearGradient id="o" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd980"/><stop offset="1" stop-color="#f0a92e"/></linearGradient></defs>{r}
<g transform="translate(70,300)"><path d="{A}" fill="#fff"/></g>
<g transform="translate({512-70-bw},430)"><path d="{B}" fill="url(#o)"/></g>
<path d="M120 120 Q256 60 392 120" stroke="#ffffff55" stroke-width="10" fill="none" stroke-linecap="round"/></svg>'''
open(S+'/assets/logo.svg','w').write(svg())
open(S+'/assets/fg.svg','w').write(svg(False))
print(aw,bw)
