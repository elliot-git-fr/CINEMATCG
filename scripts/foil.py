"""Generate reusable, neutral hard-light plates. Optional: numpy, Pillow."""
import numpy as np
from PIL import Image
rng=np.random.default_rng(42)
def save(a,name):
 Image.fromarray(np.uint8(np.clip(a,0,255))).save('public/'+name+'.webp',quality=90)
save(rng.normal(128,46,(384,384)),'grain')
y,x=np.mgrid[0:1440,0:900].astype('f')
e=np.minimum(y,1439-y)
s=np.minimum(x,899-x)
def g(u):return np.exp(-u*u)
for i in range(6):
 # Side rolls, buckling near crimp, and directional creases
 h=10*np.log1p(x/8)+10*np.log1p((899-x)/8)+2*np.sin(x/39+y/320+i)+1.2*np.sin(x/105-y/122)
 for j in range(40):
  u=x if j%2 else 900-x
  v=y if j%4<2 else 1440-y
  a=rng.uniform(-.7,1)
  w=rng.uniform(3,18)
  h+=rng.uniform(-8,8)*g((u-rng.uniform(0,900)-a*(v-80))/(w+.04*v))*g((v-75)/rng.uniform(43,185))
 for j in range(30):
  u=x if j%2 else 900-x
  h+=rng.uniform(-3,3)*g((u-rng.uniform(2,55)-7*np.sin(y/90+j))/rng.uniform(2,10))*g((y-rng.uniform(0,1440))/290)
 dy,dx=np.gradient(h)
 slope=dx+.47*dy
 a=111+24*g((slope-.09)/.085)+78*g((slope-.34)/.1)+35*g((slope+.62)/.12)-42*g((slope+.23)/.17)
 a+=7*np.cos(x/53+y/440)+20*g((s-4)/2)
 # Ribbing across the heat seal, two thin pressure lines
 ridge=np.sin(x*.71+.31*np.sin(x/19)+.07*np.sin(e/4))
 band=123+ridge*37+34*ridge**6+11*np.sin(x/13)+7*np.cos(e/3)
 a=np.where(e<83,band,a)
 for p in (8,78,85,91):
  a+=42*g((e-p)/1.6)-48*g((e-p-2)/2)
 save(a+rng.normal(0,5,a.shape),'foil'+str(i))
