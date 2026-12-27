"""把繁体字形的“起”“望”改成简体标准写法：起＝走＋己；望的右上是正写的月"""
from shapely.geometry import LineString
from shapely.geometry.polygon import orient
from shapely.ops import unary_union
_old=contours
def _curve(p,q,r,n=10): return [((1-t)**2*p[0]+2*t*(1-t)*q[0]+t*t*r[0],(1-t)**2*p[1]+2*t*(1-t)*q[1]+t*t*r[1]) for t in [i/n for i in range(n+1)]]
def _ink(strokes):
    g=unary_union([LineString(p).buffer(w/2,join_style=1,cap_style=1) for p,w in strokes]); out=[]
    for s in (g.geoms if hasattr(g,'geoms') else [g]):
        s=orient(s,-1); out.append(list(s.exterior.coords)[:-1]); out+=[list(h.coords)[:-1] for h in s.interiors]
    return out
JI=[([(583,750),(872,750),(872,468),(592,468),(592,270)]+_curve((592,270),(592,181),(690,181))+[(820,181)]+_curve((820,181),(898,181),(903,300)),124)]
YUE=[([(600,786),(862,786),(862,470)]+_curve((862,470),(862,412),(800,412))+[(770,412)],98),([(600,786),(600,580)]+_curve((600,580),(600,480),(545,408)),98),([(610,676),(850,676)],72),([(605,566),(850,566)],72)]
def contours(ch):
    c=_old(ch)
    if ch=='起': return c[1:]+_ink(JI)
    if ch=='望': return c[:7]+_ink(YUE)
    return c
