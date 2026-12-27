"""레이어 겹치기 점검 (게임의 compose 와 같은 규칙) → out/comp.png"""
import json,numpy as np
from PIL import Image
D='../../../games/today-adventure/assets/'
BIAS={'body':0,'cloth':-1,'hair':1,'haircap':1,'w0':-1,'h0':-2,'a0':-1,'g0':-2,'b0':-2}
def comp(layers,k,bias=BIAS):
    st=[]
    for l in layers:
        m=json.load(open(f'{D}hero-{l}.json')).get(k)
        if not m: continue
        x,y,w,h,ox,oy=m
        c=Image.open(f'{D}hero-{l}.webp').convert('RGBA').crop((x,y,x+w,y+h)); d=Image.open(f'{D}hero-{l}-d.webp').convert('L').crop((x,y,x+w,y+h))
        C=np.zeros((260,260,4)); Z=np.full((260,260),999.)
        C[oy+220:oy+220+h,ox+130:ox+130+w]=np.array(c)/255; q=np.array(d,float)
        q[q==0]=999  # 가장자리의 빈 깊이
        Z[oy+220:oy+220+h,ox+130:ox+130+w]=q+bias[l]
        st.append((C,Z))
    Zs=np.stack([z for _,z in st]); Cs=np.stack([c for c,_ in st]); o=np.argsort(-Zs,0,kind='stable')
    out=np.zeros((260,260,4))
    for i in range(len(st)):
        c=np.take_along_axis(Cs,o[i][None,...,None],0)[0]; a=c[...,3:]
        out[...,:3]=c[...,:3]*a+out[...,:3]*out[...,3:]*(1-a); A=a+out[...,3:]*(1-a); out[...,:3]/=np.maximum(A,1e-6); out[...,3:]=A
    return Image.fromarray((out*255).astype('uint8'))
