"""把第四版设计稿的图形生成到 dist/"""
import os,re,sys,shutil,json
HERE=os.path.dirname(os.path.abspath(__file__)); D=os.path.join(HERE,'..','dist'); A=D+'/assets'
exec(open(os.path.join(HERE,'art','drawing.py')).read())
F=TTFont(os.path.join(HERE,'art','ChironGoRoundTC-subset.ttf')); GS=F.getGlyphSet(); CM=F.getBestCmap(); UPM=F['head'].unitsPerEm
exec(open(os.path.join(HERE,'sc_fix.py')).read())
rnd=lambda s:re.sub(r'(\d+\.\d)\d+',r'\1',s)
sp=lambda box,inner,id='',cls='',p='',extra='':f'<svg {f"id={chr(34)}{id}{chr(34)} " if id else ""}class="s{" "+cls if cls else ""}" viewBox="{box}"{f" data-p={chr(34)}{p}{chr(34)}" if p else ""} aria-hidden="true"{extra}>{inner}</svg>\n'
def G_(s,inner): return f'<g transform="scale({s})">{inner}</g>'
def fruit(kind,tilt,top,seed,look=(3,2),fk=1.0,rx=50,ry=45):
    t={'leaf':f'<path d="M0 -40 Q-1 -52 5 -60 M-10 -58 Q4 -64 20 -57" {S(K,5.5)}/>','hat':HAT}[top]
    b=body(seed,rx,ry); return (t+b if top=='hat' else b+t)+face(kind,tilt,look,fk,0,2)
P=[(-98,-84,60,55),(10,-92,58,53),(112,-76,56,51),(-134,16,50,47),(-34,8,58,53),(68,14,54,49),(146,24,42,41),(-88,108,54,49),(18,106,56,50),(106,108,46,43),(-34,198,50,46),(56,194,45,43)]
def bunch_(live):
    a=lambda i,x,y,dy:f' data-g="{i}" data-x="{x}" data-y="{y+dy}"' if live else ''
    o=''.join(f'<g{a(i,x,y,0)} transform="translate({x} {y})">{body(i+3,rx,ry)}</g>' for i,(x,y,rx,ry) in enumerate(P))
    o+=''.join(f'<g{a(i,x,y,3)} transform="translate({x} {y+3})">{face(KINDS[i],TILT[i],((3,2),(-3,2),(3,-2))[i%3],rx/58)}</g>' for i,(x,y,rx,ry) in enumerate(P))
    lv=f'<path d="M24 -146 Q22 -186 50 -206 M24 -146 Q-10 -150 -34 -138" {S(K,8)}/>'+leaf(22,-152,140,178,1,6.5)+leaf(30,-156,130,-6,4,6.5)
    return o+(f'<g data-leaves="1">{lv}</g>' if live else lv)
def piece(i,k,c):
    return {'o':f'<path d="{blobd(7.5,7,i+11,.05,12)}" fill="{c}"/>','-':f'<path d="M-4.5 -13 L4 -14 L5 13 L-3.5 14 Z" fill="{c}" stroke="{c}" stroke-width="2" stroke-linejoin="round"/>','s':f'<path d="M8 -15 Q-9 -15 -5 -5 Q-1 2 5 5 Q8 14 -8 14" fill="none" stroke="{c}" stroke-width="6.5" stroke-linecap="round"/>'}[k]
def confs(L,cls): return ''.join(sp('-20 -20 40 40',piece(i,k,c),cls=cls,p=f'{x} {y} {r}') for i,(x,y,k,c,r) in enumerate(L))
def textart(t,fs,seed=3,gap=.09,w=300):
    m=re.search(r'(<g transform="translate)\([^)]*\) scale\(([^)]*)\)" fill="[^"]*" stroke="[^"]*"(.*)</svg>',word(t,0,0,fs,W,seed,gap,4,3),re.S)
    return f'{m[1]}(0 0) scale({m[2]})" fill="currentColor" stroke="currentColor"{m[3]}'
# 英文手剪字：和中文同一套抖动，按基线对齐
LF_=TTFont(os.path.join(HERE,'art','Latin-subset.ttf'))
def lglyph(ch,seed):
    global GS,CM,UPM
    o=(GS,CM,UPM); GS,CM,UPM=LF_.getGlyphSet(),LF_.getBestCmap(),LF_['head'].unitsPerEm
    try: return glyph(ch,seed)
    finally: GS,CM,UPM=o
def ltext(t,fs,seed=3,gap=.09,fat=7):
    q=random.Random(seed); G=[None if c==' ' else lglyph(c,seed+i%4) for i,c in enumerate(t)]
    w=[24 if g is None else g[2]-g[1] for g in G]; x=-(sum(w)+gap*100*(len(t)-1))/2; o=''
    for g,v in zip(G,w):
        if g: o+=f'<g transform="translate({x+v/2:.1f} 0) rotate({q.choice([-1,1])*q.uniform(1,3):.1f}) translate({-(g[1]+g[2])/2:.1f} 35)"><path d="{g[0]}"/></g>'
        x+=v+gap*100
    return f'<g transform="scale({fs/100})" fill="currentColor" stroke="currentColor" stroke-width="{fat}" stroke-linejoin="round">{o}</g>'
# 表盘
eye=''.join(f'<ellipse cx="{x}" cy="{y}" rx="11" ry="9.5" fill="{W}" transform="rotate({r} {x} {y})"/>' for x,y,r in ((-13,-17,-12),(13,-16,10)))
pup=''.join(f'<ellipse cx="{x}" cy="{y}" rx="5.2" ry="4.9" fill="{K}"/>' for x,y in ((-13,-17),(13,-16)))
grin=f'<path d="M-25 7 Q-21 29 1 29 Q22 28 25 8 M-31 9 Q-25 9 -20 4 M20 5 Q26 10 31 9" {S(K,4.6)}/>'
tick=''.join(f'<path d="{blobd(3.4,3.4,i,.06,10)}" fill="{W}" transform="translate({85*math.sin(math.radians(i*30)):.1f} {-85*math.cos(math.radians(i*30)):.1f})"/>' for i in range(12))
clk=G_(1.4,f'{tick}<path id="hour" d="M0 0 L0 -50" {S(W,10)}/><path id="minute" d="M0 0 L0 -72" {S(W,8)}/>{eye}<g id="pupils">{pup}</g>{grin}<path d="{blobd(9,8.2,5,.05,14)}" fill="{R}"/>')
WK=['wish','dream','smile','happy','wow','side','smile','dream','happy','side','wish','happy']
WT=[-5,8,-10,6,-4,9,12,-9,-7,-14,7,-7]; WR=[-3,3,-5,4,-2,4,5,-4,3,-5,4,-4]; WS=[3,4,9,5,12,6,8,10,7,11,13,14]
WX=[(50,45),(50,45),(48,47),(52,44),(47,48),(50,45),(51,46),(49,43),(52,46),(47,46),(50,47),(50,45)]
A1=[(52,92,'o',W,0),(330,84,'s',W,20),(130,64,'-',B,-35),(350,540,'o',W,0),(46,196,'-',W,20)]
C1=[(34,54,'o',B,0),(84,38,'-',W,-35),(334,40,'s',B,10),(366,104,'-',W,24),(28,150,'s',W,10),(28,420,'-',B,25),(362,410,'o',W,0),(30,610,'o',W,0),(364,648,'-',W,20)]
o=confs(A1,'conf-a')+confs(many,'conf-b')+confs(C1,'conf-c')
o+=''.join(sp('-12 -22 24 44',f'<path d="M-4 -13 L4 -14 L3 13 L-3 13 Z" fill="{W}" stroke="{W}" stroke-width="2" stroke-linejoin="round"/>',cls='burst',p=f'{x} {y} {r}') for x,y,r in ((26,542,-36),(56,510,-26),(334,510,26),(364,542,36)))
o+=sp('-240 -240 480 480',f'<path d="{blobd(226,226,9,.012)}" fill="{B}"/>','disc')
o+=sp('-150 -150 300 300',clk,'clock')
o+=''.join(sp('-170 -345 340 500',G_(3,fruit(WK[i],WT[i],'hat',WS[i],(0,0) if WK[i]=='wow' else ((3,2),(-3,2),(3,-1))[i%3],1,*WX[i])),cls='wish',p=f'0 0 {WR[i]}') for i in range(12))
o+=sp('-24 -28 48 50',G_(.37,fruit('side',0,'leaf',3,(3,-3),1.3)),'mini')
o+=sp('-90 -115 180 200',G_(1.66,fruit('smile',-6,'leaf',3)),'hero')
o+=sp('-160 -160 320 340',G_(.72,bunch_(False)),'bunch')
o+=sp('-215 -205 430 440',G_(.93,bunch_(True)),'finale')
o+=sp('-445 -445 890 720',f'<path d="{blobd(430,430,21,.005,40)}" fill="{B}"/>','dome')
o+=sp('-95 -118 190 205',G_(1.72,fruit('wow',4,'leaf',3,(0,0))),'wow')
o+=''.join(sp('-32 -16 64 32',ltext(u,20,s),cls='unit',extra=f' color="{K}"') for u,s in zip(('DAYS','HRS','MIN','SEC'),(2,3,4,5)))
o+=sp('-7 -18 14 36',f'<path d="{blobd(4.6,4.6,0,.05)}" fill="{W}" transform="translate(0 -10.5)"/><path d="{blobd(4.6,4.6,1,.05)}" fill="{W}" transform="translate(0 10.5)"/>',cls='colon')*3
h=''.join(sp('-160 -24 320 48',ltext(b,30,6),i) for i,b in (('hint-play','Tap for a preview'),('hint-sound','Tap for sound'),('hint-skip','Tap to skip ahead')))
back=f'<svg viewBox="-64 -14 128 28" aria-hidden="true"><g transform="translate(-25 0)">{ltext("Preview",18)}</g><circle cx="15" cy="0" r="2.6" fill="currentColor"/><g transform="translate(43 0)">{ltext("Back",18,5)}</g></svg>'
html=f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover">
<title>12 Grapes Countdown</title>
<link rel="stylesheet" href="./assets/style.css">
</head>
<body>
<p id="loading">The grapes are on their way</p>
<div id="stage">
{o}<div id="text"></div>
{h}</div>
<div id="grain"></div>
<button id="back" type="button" aria-label="Leave the preview and go back to the countdown">{back}</button>
<p id="timer" role="timer"></p>
<div id="safe"></div>
<script src="./assets/glyphs.js"></script>
<script src="./assets/app.js"></script>
</body>
</html>
'''
html=rnd(html); open(D+'/index.html','w').write(html)
gl={}
for i,ch in enumerate('0123456789'):
    d,l,r,t,b=glyph(ch,3+i%4); gl[ch]=[rnd(d)]+[round(v,1) for v in (l,r,t,b)]
for i,ch in enumerate(sorted(set('GrabyourgrapesGetreadyIwishfor…HappyNewYearJanuaryFebruaryMarchAprilMayJuneJulyAugustSeptemberOctoberNovemberDecember'))):
    d,l,r,t,b=lglyph(ch,3+i%4); gl[ch]=[rnd(d)]+[round(v,1) for v in (l,r,t,b)]
open(A+'/glyphs.js','w').write('/* 手写字形，由设计稿生成 */\nwindow.GRAPE_GLYPHS = '+json.dumps(gl,ensure_ascii=False,separators=(',',':'))+';\n')
for f in ('app.js','style.css'): shutil.copy(HERE+'/'+f,A+'/'+f)
