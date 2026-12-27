import math,json,random,re
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
R,B,W,K,G='#E74924','#95CFFF','#FFFFFF','#000000','#B9DC3A'
def smooth(p):
    m=lambda a,b:((a[0]+b[0])/2,(a[1]+b[1])/2); s=m(p[-1],p[0]); o=f'M{s[0]:.1f} {s[1]:.1f}'
    for i,q in enumerate(p):
        e=m(q,p[(i+1)%len(p)]); o+=f'Q{q[0]:.1f} {q[1]:.1f} {e[0]:.1f} {e[1]:.1f}'
    return o+'Z'
def contours(ch):
    pen=DecomposingRecordingPen(GS); GS[CM[ord(ch)]].draw(pen); out=[];cur=[]
    for op,a in pen.value:
        if op=='moveTo': cur=[a[0]]
        elif op=='lineTo':
            p=cur[-1]; n=max(1,int(math.dist(p,a[0])/12)); cur+=[(p[0]+(a[0][0]-p[0])*i/n,p[1]+(a[0][1]-p[1])*i/n) for i in range(1,n+1)]
        elif op=='qCurveTo':
            pts=list(a); p=cur[-1]
            for i in range(len(pts)-1):
                c=pts[i]; e=pts[i+1] if i==len(pts)-2 else ((pts[i][0]+pts[i+1][0])/2,(pts[i][1]+pts[i+1][1])/2)
                for t in [j/8 for j in range(1,9)]: cur.append(((1-t)**2*p[0]+2*t*(1-t)*c[0]+t*t*e[0],(1-t)**2*p[1]+2*t*(1-t)*c[1]+t*t*e[1]))
                p=e
        elif op=='curveTo':
            p=cur[-1];c1,c2,e=a
            for t in [j/10 for j in range(1,11)]: cur.append(tuple((1-t)**3*p[k]+3*t*(1-t)**2*c1[k]+3*t*t*(1-t)*c2[k]+t**3*e[k] for k in(0,1)))
        elif op in('closePath','endPath'): out.append(cur)
    return out
def resample(c,step):
    c=c+[c[0]]; L=[0]
    for a,b in zip(c,c[1:]): L.append(L[-1]+math.dist(a,b))
    n=max(6,round(L[-1]/step)); o=[];j=0
    for i in range(n):
        d=L[-1]*i/n
        while L[j+1]<d: j+=1
        t=(d-L[j])/((L[j+1]-L[j]) or 1); o.append((c[j][0]+(c[j+1][0]-c[j][0])*t,c[j][1]+(c[j+1][1]-c[j][1])*t))
    return o
def glyph(ch,seed):
    g=random.Random(seed*97+ord(ch)); ph=[g.uniform(0,6.28) for _ in range(6)]; dig=ch.isdigit(); A=.013 if dig else .0065
    cs=contours(ch); xs=[p[0] for c in cs for p in c]; ys=[p[1] for c in cs for p in c]
    d=''
    for c in cs:
        q=[]
        for x,y in resample(c,UPM*(.045 if dig else .028)):
            u,v=x/UPM*6.28,y/UPM*6.28
            dx=A*(math.sin(v*1.3+ph[0])+.35*math.sin(u*1.1+v*1.9+ph[1])); dy=A*(math.sin(u*1.5+ph[2])+.35*math.sin(v*1.2+u*1.8+ph[3]))
            q.append(((x/UPM+dx)*100,-(y/UPM+dy)*100))
        d+=smooth(q)
    return d,min(xs)/UPM*100,max(xs)/UPM*100,-max(ys)/UPM*100,-min(ys)/UPM*100
def word(t,cx,cy,fs,c=W,seed=1,gap=.09,fat=5,jit=4,pose=None):
    """手绘字：每个字单独歪一点。pose 可给每个字 (x,y,rot)"""
    g=random.Random(seed); P=[glyph(ch,seed+i) for i,ch in enumerate(t)]; k=fs/100
    ws=[(p[2]-p[1]) if ch.isdigit() else 92 for p,ch in zip(P,t)]; tot=sum(ws)+gap*100*(len(t)-1); x=-tot/2; o=''
    for i,(p,w) in enumerate(zip(P,ws)):
        mx,my=(p[1]+p[2])/2,(p[3]+p[4])/2
        if pose: px,py,r=pose[i]; X,Y=(px-195)/k,(py-cy)/k
        else: X,Y,r=x+w/2,g.uniform(-2.5,2.5),g.choice([-1,1])*g.uniform(jit*.35,jit)
        x+=w+gap*100; ft=fat if t[i].isdigit() else fat*.35
        o+=f'<g transform="translate({X:.1f} {Y:.1f}) rotate({r:.1f}) translate({-mx:.1f} {-my:.1f})"><path d="{p[0]}" stroke-width="{ft:.1f}"/></g>'
    ox=195 if pose else cx
    return f'<svg role="img" aria-label="{t}" viewBox="0 0 390 844" style="position:absolute;left:0;top:0;width:390px;height:844px;overflow:visible"><g transform="translate({ox} {cy}) scale({k:.3f})" fill="{c}" stroke="{c}" stroke-linejoin="round" fill-rule="nonzero">{o}</g></svg>\n'
def blobd(rx,ry,seed,a=.03,n=26,sq=.0):
    g=random.Random(seed); ph=[g.uniform(0,6.28) for _ in range(4)]; p=[]
    for i in range(n):
        t=i/n*2*math.pi; k=1+a*(math.sin(2*t+ph[0])+.7*math.sin(3*t+ph[1])+.45*math.sin(5*t+ph[2]))+sq*abs(math.sin(2*t))
        p.append((rx*k*math.cos(t),ry*k*math.sin(t)))
    return smooth(p)
def svg(inner,x,y,s=1,rot=0): return f'<svg aria-hidden="true" viewBox="0 0 10 10" style="position:absolute;left:{x:.1f}px;top:{y:.1f}px;width:{10*s:.1f}px;height:{10*s:.1f}px;overflow:visible;transform:rotate({rot}deg);transform-origin:0 0">{inner}</svg>\n'
def blob(cx,cy,r,c,seed,a=.018): return svg(f'<path d="{blobd(r,r,seed,a)}" fill="{c}"/>',cx,cy)
ARM={'down':'M{s}38 10 Q{s}58 16 {s}63 36','up':'M{s}38 2 Q{s}60 -6 {s}64 -36','out':'M{s}38 6 Q{s}58 8 {s}74 -4','hold':'M{s}38 -4 Q{s}58 -30 {s}30 -72'}
def grape(cx,cy,s,face='smile',arms=('down','down'),hat=False,rot=0,seed=3,legs='stand',look=0):
    """cx,cy 是身体中心，s 是身体宽度，脚底约在 cy+.82*s"""
    st=lambda c,w:f'fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"'
    L={'stand':[('M-15 38 L-17 70','-23 74 -6'),('M15 38 L17 70','23 74 6')],'run':[('M-14 38 Q-24 54 -36 62','-42 66 20'),('M14 38 Q22 56 18 72','25 75 -4')],'jump':[('M-16 38 Q-30 50 -28 66','-34 70 18'),('M16 38 Q32 48 36 62','42 65 -24')]}[legs]
    o=''
    for d,sh in L:
        x,y,r=sh.split(); o+=f'<path d="{d}" {st(G,15)}/><path d="{blobd(14,8.5,seed+int(x),.03,14)}" fill="{K}" transform="translate({x} {y}) rotate({r})"/>'
    for a,sg in zip(arms,('-','')): o+=f'<path d="{ARM[a].replace("{s}",sg)}" {st(G,15)}/>'
    if hat: o+=f'<g transform="translate(5 -41) rotate(9)"><path d="M-29 4 Q-14 -28 -3 -58 Q1 -65 6 -57 Q17 -28 30 2 Q0 -9 -29 4 Z" fill="{B}" stroke="{B}" stroke-width="3" stroke-linejoin="round"/><circle cx="-9" cy="-12" r="4.6" fill="{W}"/><circle cx="12" cy="-14" r="4.6" fill="{W}"/><circle cx="2" cy="-33" r="4.4" fill="{W}"/><path d="{blobd(10,9.5,seed+7,.05,14)}" fill="{W}" transform="translate(2 -64)"/></g>'
    else: o+=f'<path d="M1 -44 Q0 -56 6 -63 M-7 -61 Q4 -66 17 -61" {st(K,6)}/>'
    o+=f'<path d="{blobd(47,49,seed,.022,24,.035)}" fill="{G}"/>'
    x=look
    e=f'<circle cx="{x-16}" cy="-9" r="4.8" fill="{K}"/><circle cx="{x+16}" cy="-10" r="4.8" fill="{K}"/>'
    m=f'<path d="M{x-12} 11 Q{x} 27 {x+13} 10" {st(K,5.5)}/>'
    if face=='wow': m=f'<ellipse cx="{x}" cy="19" rx="7" ry="9" fill="{K}"/>'
    if face=='wish': e=f'<path d="M{x-23} -10 Q{x-16} -2 {x-9} -10 M{x+9} -11 Q{x+16} -3 {x+23} -11" {st(K,5)}/>'
    if face=='happy': e=f'<path d="M{x-23} -6 Q{x-16} -17 {x-9} -6 M{x+9} -7 Q{x+16} -18 {x+23} -7" {st(K,5)}/>'; m=f'<path d="M{x-15} 11 Q{x} 14 {x+15} 10 Q{x+13} 30 {x} 30 Q{x-13} 30 {x-15} 11 Z" fill="{K}" stroke="{K}" stroke-width="3" stroke-linejoin="round"/>'
    o+=e+m+f'<path d="{blobd(6.2,5.8,seed+2,.05,12)}" fill="{R}" transform="translate({x} 1)"/>'
    return svg(o,cx,cy,s/100,rot)
def conf(P):
    o=''
    for i,(x,y,k,c,r) in enumerate(P):
        q={'o':f'<path d="{blobd(7.5,7,i+11,.05,12)}" fill="{c}"/>','-':f'<path d="M-4.5 -13 L4 -14 L5 13 L-3.5 14 Z" fill="{c}" stroke="{c}" stroke-width="2" stroke-linejoin="round"/>',
           's':f'<path d="M8 -15 Q-9 -15 -5 -5 Q-1 2 5 5 Q8 14 -8 14" fill="none" stroke="{c}" stroke-width="6.5" stroke-linecap="round"/>'}[k]
        o+=svg(q,x,y,1,r)
    return o
few=[(50,96,'o',W,0),(336,86,'s',B,20),(128,52,'-',W,-35),(356,262,'o',W,0),(34,262,'s',G,-10)]
many=few+[(226,50,'o',G,0),(300,40,'-',W,50),(84,170,'-',B,40),(28,40,'s',B,30),(360,158,'-',G,-25),(364,400,'s',W,10),(24,452,'-',W,20),(180,34,'s',W,70),(364,30,'o',B,0),(362,474,'o',G,0)]

LF='#4E9B1E'
S=lambda c,w:f'fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"'
def face(kind='smile',tilt=0,look=(3,2),k=1.0,dx=0,dy=0):
    lx,ly=look
    def eyes(rx=11,ry=9.5,p=5.2):
        return ''.join(f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="{W}" transform="rotate({r} {x} {y})"/><ellipse cx="{x+lx}" cy="{y+ly}" rx="{p}" ry="{p*.95:.1f}" fill="{K}"/>' for x,y,r in ((-13,-17,-12),(13,-16,10)))
    shut=f'<path d="M-24 -17 Q-16 -5 -7 -17 M7 -17 Q16 -5 24 -17" {S(K,4.4)}/>'
    grin=f'<path d="M-25 7 Q-21 29 1 29 Q22 28 25 8 M-31 9 Q-25 9 -20 4 M20 5 Q26 10 31 9" {S(K,4.6)}/>'
    side=f'<path d="M-20 7 Q-21 26 -2 28 Q14 29 22 18 M17 13 Q23 17 25 23" {S(K,4.6)}/>'
    e,m={'smile':(eyes(),grin),'side':(eyes(),side),'wish':(shut,grin),'dream':(shut,side),
      'wow':(eyes(13,14,5),f'<ellipse cx="1" cy="24" rx="8" ry="9.5" fill="{K}"/>'),
      'happy':(eyes(),f'<path d="M-24 10 Q0 17 25 9 Q23 35 1 35 Q-21 35 -24 10 Z" fill="{K}" {S(K,4)[11:]}/><path d="M-31 11 Q-26 11 -22 7 M22 6 Q27 11 32 10" {S(K,4.6)}/>')}[kind]
    return f'<g transform="translate({dx} {dy}) rotate({tilt}) scale({k})">{e}{m}<path d="{blobd(9,8.2,5,.05,14)}" fill="{R}"/></g>'
def leafd(L=100,w=30,seed=1):
    g=random.Random(seed); up=[];n=34
    for i in range(n+1):
        t=i/n; up.append((L*t,w*math.sin(math.pi*min(1,t*1.02+.0))**.55*(.74+.34*abs(math.sin(3.5*math.pi*t+.25)))))
    p=[(x,-y) for x,y in up]+[(x,y*.92) for x,y in reversed(up[1:-1])]
    return smooth(p)
def leaf(x,y,L,rot,seed=1,sw=4.5):
    v=''.join(f'M{t} 0 Q{t+7} {s*9} {t+15} {s*17} ' for t in (20,42,64) for s in (-1,1))
    return f'<g transform="translate({x} {y}) rotate({rot}) scale({L/100})"><path d="{leafd(seed=seed)}" fill="{LF}"/><path d="M-6 0 Q40 -4 86 1 {v}" {S(K,sw*100/L if L>70 else 5)}/></g>'
HAT=f'<g transform="translate(4 -37) rotate(7)"><path d="M-27 4 Q-13 -26 -3 -54 Q1 -61 6 -54 Q16 -26 28 2 Q0 -8 -27 4 Z" fill="{B}" stroke="{B}" stroke-width="3" stroke-linejoin="round"/><circle cx="-9" cy="-11" r="4.4" fill="{W}"/><circle cx="11" cy="-13" r="4.4" fill="{W}"/><circle cx="2" cy="-31" r="4.2" fill="{W}"/><path d="{blobd(9.5,9,10,.05,14)}" fill="{W}" transform="translate(2 -60)"/></g>'
def body(seed,rx=50,ry=45): return f'<path d="{blobd(rx,ry,seed,.02,24,.02)}" fill="{G}"/>'
def grape(cx,cy,s,kind='smile',tilt=-6,top='leaf',rot=0,seed=3,look=(3,2),fk=1.0):
    t={'leaf':f'<path d="M0 -40 Q-1 -52 5 -60 M-10 -58 Q4 -64 20 -57" {S(K,5.5)}/>','hat':HAT,'':''}[top]
    return svg((t if top=='hat' else '')+body(seed)+(t if top=='leaf' else '')+face(kind,tilt,look,fk,0,2),cx,cy,s/100,rot)
KINDS=['smile','side','dream','wish','happy','side','smile','dream','side','happy','wish','smile']
TILT=[-8,14,18,-6,8,-14,10,12,-18,-8,6,-10]
def bunch(cx,cy,k,leaves=True):
    """12 颗，参考图那样挤成一串"""
    P=[(-98,-84,60,55),(10,-92,58,53),(112,-76,56,51),(-134,16,50,47),(-34,8,58,53),(68,14,54,49),(146,24,42,41),(-88,108,54,49),(18,106,56,50),(106,108,46,43),(-34,198,50,46),(56,194,45,43)]
    o=''.join(f'<g transform="translate({x} {y})">{body(i+3,rx,ry)}</g>' for i,(x,y,rx,ry) in enumerate(P))
    o+=''.join(f'<g transform="translate({x} {y+3})">{face(KINDS[i],TILT[i],((3,2),(-3,2),(3,-2))[i%3],rx/58)}</g>' for i,(x,y,rx,ry) in enumerate(P))
    if leaves: o+=f'<path d="M24 -146 Q22 -186 50 -206 M24 -146 Q-10 -150 -34 -138" {S(K,8)}/>'+leaf(22,-152,140,178,1,6.5)+leaf(30,-156,130,-6,4,6.5)
    return svg(o,cx,cy,k)
