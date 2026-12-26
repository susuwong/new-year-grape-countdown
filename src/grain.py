import numpy as np,sys
from scipy.ndimage import gaussian_filter as G
from PIL import Image
N=640; r=np.random.default_rng(11); nz=lambda a:(a-a.mean())/a.std()
n=lambda s:nz(G(r.standard_normal((N,N)).astype('f4'),s,mode='wrap'))
ss=lambda x,a,b:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
h=nz(n(.8)+.9*n(1.5)+.45*n(3)); c=nz(.6*h+.8*nz(h-np.roll(h,(2,2),(0,1))))
l,d=.30*ss(c,.35,2.4),.20*ss(-c,.35,2.4); a=np.clip(l+d*(1-l),0,1); k=np.where(a>1e-4,l/np.maximum(a,1e-4),0)
o=np.zeros((N,N,4),'uint8')
for i,v in enumerate((255,252,245)): o[...,i]=v*k
o[...,3]=a*255; Image.fromarray(o).save(sys.argv[1],quality=78,alpha_quality=75,method=6)
