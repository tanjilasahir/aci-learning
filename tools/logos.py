# Cuts the supplied logos out of their flattened backgrounds. Artwork and colours are untouched.
import sys,glob,numpy as np
from PIL import Image,ImageDraw
D=sys.argv[1]
def pick(k): return glob.glob(f"{D}/image-{k}*")[0]
def circ(size,cx,cy,r,ss=4):
    m=Image.new('L',(size[0]*ss,size[1]*ss));ImageDraw.Draw(m).ellipse([(cx-r)*ss,(cy-r)*ss,(cx+r)*ss,(cy+r)*ss],fill=255)
    return m.resize(size,Image.LANCZOS)
im=Image.open(pick('3d7cf')).convert('RGBA');im.putalpha(circ(im.size,600,600,359));im.crop((240,240,960,960)).save('public/brand/aci.png')
for k,n in [('b31d','logistics'),('acaa','consumer-brands'),('cd18','agribusiness'),('e80c','pharmaceuticals')]:
    a=np.asarray(Image.open(pick(k)).convert('RGB')).astype(float)
    h,w,_=a.shape
    g=(a[...,1]>120)&(a[...,0]<80); ys,xs=np.where(g); x0,x1,y0,y1=xs.min(),xs.max(),ys.min(),ys.max()
    cx,cy,r=(x0+x1)/2+.5,(y0+y1)/2+.5,(x1-x0+1)/2
    c=np.asarray(circ((w,h),cx,cy,r-1)).astype(float)/255
    lum=a.max(2); grey=np.percentile(lum[:,int(x1+20):][lum[:,int(x1+20):]>90],50)
    t=np.clip((lum-14)/(grey-14),0,1); t[:,:int(x1+12)]=0
    al=np.maximum(c,t); rgb=a.copy(); rgb[(t>0)&(c==0)]=[109,110,113]
    o=Image.fromarray(np.dstack([rgb,al*255]).astype('uint8'),'RGBA'); b=o.getchannel('A').point(lambda v:255 if v>20 else 0).getbbox(); o.crop(b).save(f'public/brand/{n}.png'); print(n,grey,b)
Image.open(pick('ffb1')).convert('RGB').save('public/media/office.jpg',quality=88)
bg=Image.new('RGBA',(512,512),(255,255,255,255));l=Image.open('public/brand/aci.png').resize((400,400),Image.LANCZOS);bg.alpha_composite(l,(56,56));bg.convert('RGB').save('public/icon-512.png');bg.resize((192,192)).convert('RGB').save('public/icon-192.png');bg.resize((180,180)).convert('RGB').save('public/apple-touch-icon.png')
Image.open('public/brand/aci.png').resize((64,64),Image.LANCZOS).save('public/favicon.png')
