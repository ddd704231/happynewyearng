"""Paints the chalky pictures: python tools/paint.py grain lambs pink blue letters land field star s0 s1 s2 s3 s4 s5 sky (needs numpy and Pillow)"""
import re, sys, os
import numpy as np
from PIL import Image, ImageDraw
HERE=os.path.dirname(os.path.abspath(__file__))
SRC=os.path.join(HERE,'..','src','')
OUT=os.path.join(SRC,'art','')
rng=np.random.default_rng(2027)
def blur(a,sx,sy=None):
    sy=sx if sy is None else sy
    h,w=a.shape; fy=np.fft.fftfreq(h)[:,None]; fx=np.fft.rfftfreq(w)[None]
    k=np.exp(-2*np.pi**2*((fx*sx)**2+(fy*sy)**2))
    return np.fft.irfft2(np.fft.rfft2(a)*k,s=a.shape).astype(np.float32)
def noise(shape,sx,sy=None):
    n=blur(rng.standard_normal(shape),sx,sy); return n/n.std()
def step(a,lo,hi):
    t=np.clip((a-lo)/(hi-lo),0,1); return t*t*(3-2*t)
def hexc(c): return np.array([int(c[i:i+2],16) for i in (1,3,5)],np.float32)/255
def tooth(shape):
    """the weave and pulp of the paper"""
    n=noise(shape,.75)*.75+noise(shape,.7,5)*.45+noise(shape,5,.7)*.35+noise(shape,2.2)*.35
    return n/n.std()
# ---------- outlines
def table(name):
    t=open(name).read()
    return {m[0]:(float(m[1]),m[2]) for m in re.findall(r"(\S+): \{ (?:height|width): ([\d.]+), d: '([^']+)'",t)}
def polys(d):
    toks=re.findall(r'[A-Za-z]|-?\d*\.?\d+',d); i=0; out=[];cur=[];p=(0,0);cmd=None
    def num():
        nonlocal i; v=float(toks[i]); i+=1; return v
    while i<len(toks):
        if toks[i].isalpha(): cmd=toks[i]; i+=1
        if cmd in 'Zz':
            if cur: out.append(cur)
            cur=[]; continue
        if cmd=='M':
            if cur: out.append(cur)
            p=(num(),num()); cur=[p]; cmd='L'
        elif cmd=='L': p=(num(),num()); cur.append(p)
        elif cmd=='H': p=(num(),p[1]); cur.append(p)
        elif cmd=='V': p=(p[0],num()); cur.append(p)
        elif cmd in 'CQ':
            n=3 if cmd=='C' else 2; pts=[p]+[(num(),num()) for _ in range(n)]
            for t in np.linspace(0,1,9)[1:]:
                q=pts
                while len(q)>1: q=[((1-t)*a[0]+t*b[0],(1-t)*a[1]+t*b[1]) for a,b in zip(q,q[1:])]
                cur.append(q[0])
            p=pts[-1]
        else: raise ValueError(cmd)
    if cur: out.append(cur)
    return out
def mask(shape,items):
    """items: (d, x, y, scale, flip) -> 0..1, drawn at 2x"""
    h,w=shape; acc=np.zeros((h*2,w*2),np.int16)
    for d,x,y,s,flip in items:
        for poly in polys(d):
            q=[((x+(-px if flip else px)*s)*2,(y+py*s)*2) for px,py in poly]
            area=sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(q,q[1:]+q[:1]))
            im=Image.new('1',(w*2,h*2)); ImageDraw.Draw(im).polygon(q,fill=1)
            acc+=np.asarray(im).astype(np.int16)*(1 if area>0 else -1)
    m=(acc!=0).astype(np.float32); return m.reshape(h,2,w,2).mean((1,3))
# ---------- layers: (premultiplied rgb, alpha)
def empty(shape): return np.zeros(shape+(3,),np.float32),np.zeros(shape,np.float32)
def over(base,top): return top[0]+base[0]*(1-top[1])[...,None],top[1]+base[1]*(1-top[1])
def flat(a,color): 
    a=np.clip(a,0,1).astype(np.float32); return a[...,None]*hexc(color),a
def chalk(m,u,body='#ffffff',shade='#c9d6ff',halo='#eaf0ff',glow=1.,solid=.8,rough=1.):
    """m: mask, u: thickness of a soft edge in px"""
    sh=m.shape; t=tooth(sh)
    wob=(noise(sh,u*1.1)*.10+t*.13)*rough
    soft=step(blur(m,u*.55)+wob*step(blur(m,u*1.2),.02,.4),.22,.80)
    deep=blur(m,u*3.2)*m                       # 1 far inside
    rim=np.clip(1-step(deep,.45,.95),0,1)
    strokes=noise(sh,u*.7,u*2.2)*.5+noise(sh,u*3,u*4)*.7
    a=soft*np.clip(solid+(1-solid)*rim+.055*strokes-.05*t,0,1)
    # light falls from the upper left, the belly stays a little blue
    lit=np.clip(.5+(blur(m,u*3.4)-np.roll(blur(m,u*3.4),(int(u*3),int(u*2)),(0,1)))*1.6,0,1)
    s=np.clip((1-rim)*.42+.55*(.5-lit)+.10*strokes,0,.85)
    rgb=(hexc(body)*(1-s[...,None])+hexc(shade)*s[...,None])
    g=np.clip(blur(m,u*2)*.55+blur(m,u*6)*.55,0,1)*glow*np.clip(1+.10*t,0,2)
    return over(flat(np.clip(g,0,.8),halo),(rgb*a[...,None],a))
def light(shape,x,y,rx,ry,color,a=1.):
    yy,xx=np.mgrid[:shape[0],:shape[1]]; r=((xx-x)/rx)**2+((yy-y)/ry)**2
    return flat(a*np.exp(-r*2.2)*step(-r,-1.9,-.9),color)
def dots(shape,n,size,top=1.,color='#ffffff',avoid=()):
    h,w=shape; a=np.zeros(shape,np.float32); pts=[]; tries=0
    while len(pts)<n and tries<9000:
        tries+=1; x,y=rng.uniform(.02,.98)*w,rng.uniform(.02,.98)*h*top
        if any((x-p)**2+(y-q)**2<(min(w,h)*.075)**2 for p,q in pts) or any(((x-p)/rx)**2+((y-q)/ry)**2<1 for p,q,rx,ry in avoid): continue
        pts.append((x,y)); r=size*rng.choice([.45,.7,1,1.35],p=[.35,.3,.23,.12]); b=rng.uniform(.45,.95)
        R=int(r*5); y0,x0=int(y),int(x)
        yy,xx=np.mgrid[max(0,y0-R):min(h,y0+R),max(0,x0-R):min(w,x0+R)]; d=np.hypot(xx-x,yy-y)/r
        a[yy,xx]=np.maximum(a[yy,xx],b*(step(-d,-1.2,-.75)*.85+.3*np.exp(-d*d/4)))
    return flat(a*np.clip(1+.12*tooth(shape),0,1.2),color)
def twinkle(shape,x,y,r,color='#ffffff',a=1.):
    yy,xx=np.mgrid[:shape[0],:shape[1]]; dx=np.abs(xx-x)/r; dy=np.abs(yy-y)/r
    ray=np.clip(1.02-(dx*1.3)**.42-dy**.42,0,1)
    k=.55; p=np.abs((xx-x)+(yy-y))/r/1.414/k; q=np.abs((xx-x)-(yy-y))/r/1.414/k
    ray=np.maximum(ray,.8*np.clip(1.05-(np.sqrt(p)+np.sqrt(q)),0,1)); d=np.hypot(dx,dy)
    return flat(a*np.clip(step(ray,0,.16)+.75*np.exp(-d*d*9)+.22*np.exp(-d*d*2),0,1),color)
def hill(shape,f,edge,body,fade,a=1.,u=5):
    """a mound with a chalk ridge, dissolving downward"""
    h,w=shape; yy,xx=np.mgrid[:h,:w].astype(np.float32); y=f(xx/w)*h
    t=tooth(shape); d=yy-y+noise(shape,u*2.2)*u*.35+t*u*.45
    m=step(d,-u,u); depth=np.clip(d/(fade*h),0,1)
    fur=noise(shape,u*.8,u*3)*.7
    c=np.clip(.95*np.exp(-np.clip(d,0,None)/(fade*h*.16))+.10*fur,0,1)[...,None]
    rgb=hexc(edge)*c+hexc(body)*(1-c)
    al=np.clip(m*a*(1-.25*depth+.05*fur-.03*t),0,1)
    return over(flat(.5*np.exp(-(np.clip(-(yy-y),0,None)/(u*7))**2)*(1-m)*a,edge),(rgb*al[...,None],al))
def fadeout(L,frm,to):
    k=1-step(np.mgrid[:L[1].shape[0],:L[1].shape[1]][0]/L[1].shape[0],frm,to); return L[0]*k[...,None],L[1]*k
def save(L,name,q=82):
    rgb,a=L; c=np.where(a[...,None]>1e-3,rgb/np.maximum(a,1e-3)[...,None],1)
    im=np.dstack([np.clip(c,0,1),np.clip(a,0,1)]); Image.fromarray((im*255+.5).astype(np.uint8),'RGBA').save(OUT+name,quality=q,alpha_quality=80,method=6)
    print(name,im.shape[1],im.shape[0],os.path.getsize(OUT+name)//1024,'KB')
LAMBS=table(SRC+'lambShapes.ts'); LET=table(os.path.join(HERE,'letterShapes.ts'))
# ---------- pictures (the card scenes leave out the lambs: src/Scene.tsx puts them in so that they can move)
def do_grain():
    n=tooth((420,420)); n=n+noise((420,420),14)*.18; v=np.clip(n*.055,-.13,.2)
    im=np.zeros((420,420,4),np.uint8); im[...,:3]=np.where((v>0)[...,None],255,np.array([30,44,130])); im[...,3]=np.abs(v)*255
    Image.fromarray(im,'RGBA').save(HERE+'/../public/grain.webp',quality=60,alpha_quality=70,method=6); print('grain',os.path.getsize(HERE+'/../public/grain.webp')//1024,'KB')
def do_lambs(suffix='',**colour):
    for p,(h,d) in LAMBS.items():
        W=900; pad=.14*W; s=W*.72/300; H=int(h*s+2*pad*.9)
        save(chalk(mask((H,W),[(d,.14*W,pad*.9,s,False)]),7.5,**colour),f'lamb-{p}{suffix}.webp')
def do_pink(): do_lambs('-pink',body='#ffd3e6',shade='#f08fbe',halo='#fff4fa',solid=.96)
def do_blue(): do_lambs('-blue',body='#d3e0ff',shade='#7d9cf0',halo='#f2f6ff',solid=.96)
def do_letters():
    # one picture for each syllable, 400 units tall with 90 to spare on every side
    for n,(w,d) in enumerate(LET.values(),1):
        save(chalk(mask((580,int(w)+180),[(d,90,90,1,False)]),4.6,shade='#d5dfff',solid=.92,glow=1.,rough=.45),f'syllable-{n}.webp')
def do_land():
    sh=(1000,2400); L=empty(sh); S=np.sin
    L=over(L,light(sh,1250,520,1500,420,'#f7d3ea',.75)); L=over(L,light(sh,420,560,1100,330,'#d9d2ff',.8)); L=over(L,light(sh,2150,560,900,300,'#d3dcff',.8))
    L=over(L,hill(sh,lambda x:.47-.09*S(x*5.2+.5)-.03*S(x*11+1),'#dfe6ff','#7f97e8',.5,.7,6))
    L=over(L,hill(sh,lambda x:.60+.07*S(x*4.4+.2)+.02*S(x*9),'#fdf0fa','#98a2ee',.5,.9,6))
    L=over(L,hill(sh,lambda x:.76-.035*S(x*3.6+.4)+.012*S(x*13),'#ffffff','#bcc4fa',.4,1,6))
    yy=np.mgrid[:1000,:2400][0]/1000
    L=over(L,flat(step(yy,.82,.995),'#eef1ff')); save(L,'meadow.webp',84)
def do_star(): save(twinkle((360,360),180,180,120),'star.webp',80)
def do_field():
    # the wide snowfield where the snowball is rolled
    sh=(1350,2400); L=empty(sh); S=np.sin
    L=over(L,light(sh,1500,560,1500,330,'#f7d3ea',.75)); L=over(L,light(sh,300,560,1100,280,'#d9d2ff',.7))
    L=over(L,hill(sh,lambda x:.40-.045*S(x*5.2+.4)-.015*S(x*11),'#dfe6ff','#8fa3ec',.3,.75,6))
    L=over(L,hill(sh,lambda x:.475+.016*S(x*3.6+.4),'#ffffff','#b3c0f7',.55,1,6))
    save(L,'field.webp',82)
def scene(name,L): save(fadeout(L,.84,1),f'scene-{name}.webp',84)
SH=(800,1000)
def ground(L,y=.80,edge='#ffffff',body='#cdd2fb',a=.9): return over(L,hill(SH,lambda x:y-.03*np.sin(x*3.4+.3),edge,body,.32,a,4))
def do_s0():
    S=np.sin; A=[(500,410,390,250)]; yy,xx=np.mgrid[:800,:1000]
    L=light(SH,500,640,820,330,'#cbc6fb',.9); L=over(L,light(SH,820,690,460,220,'#f8cfe6',.9)); L=over(L,dots(SH,20,8,.62,avoid=A)); L=over(L,twinkle(SH,812,120,86))
    L=over(L,hill(SH,lambda x:.86-.13*np.exp(-((x-.44)/.3)**2),'#ffffff','#c3cbfa',.3,.85,4)); scene('cloud',L)
def do_s1():
    S=np.sin; A=[(500,410,390,250)]; yy,xx=np.mgrid[:800,:1000]
    L=light(SH,500,600,760,360,'#ffe6f3',.9); m=np.hypot(*(np.mgrid[:800,:1000]-np.array([400,500])[:,None,None])); 
    L=over(L,chalk(step(-m,-262,-258),5,body='#fff2f8',shade='#f6b3d6',halo='#ffe3f1',solid=.55)); L=over(L,dots(SH,12,7,.4,avoid=[(500,400,330,330)])); L=ground(L)
    scene('dawn',L)
def do_s2():
    S=np.sin; A=[(500,410,390,250)]; yy,xx=np.mgrid[:800,:1000]
    L=light(SH,300,560,800,380,'#8fa8f0',.7); L=over(L,dots(SH,24,7,.75,avoid=A)); yy,xx=np.mgrid[:800,:1000]
    for x,y,n in ((250,190,300),(560,110,230),(880,250,280)):
        al=(xx-x)*.8-(yy-y)*.6; ac=(xx-x)*.6+(yy-y)*.8; f=np.clip(al/n,0,1); L=over(L,flat(np.where(al>0,(1-f)**1.6*np.exp(-(ac/(2.5+7*(1-f)))**2),0)*.8,'#ffffff')); L=over(L,twinkle(SH,x,y,74))
    L=over(L,hill(SH,lambda x:.90-.05*S(x*4+.6),'#e8edff','#8ea4ec',.3,.8,4)); scene('wine',L)
def do_s3():
    S=np.sin; A=[(500,410,390,250)]; yy,xx=np.mgrid[:800,:1000]
    L=light(SH,500,420,620,420,'#ffe9f5',.9); yy,xx=np.mgrid[:800,:1000]
    for x,y,r in ((500,150,64),(330,120,30),(680,105,34)):
        X=(xx-x)/r; Y=-(yy-y)/r+.1; e=X*X+(Y-.62*np.sqrt(np.abs(X)))**2-1; L=over(L,chalk(step(-e,-.05,.05),max(2.5,r/16),shade='#fbd0e4',halo='#fff2f8'))
    L=over(L,dots(SH,12,7,.45,avoid=[(500,130,280,120)])); L=ground(L,.82,'#ffffff','#dcd3fa')
    scene('ribbon',L)
def do_s4():
    S=np.sin; A=[(500,410,390,250)]; yy,xx=np.mgrid[:800,:1000]
    L=light(SH,210,210,480,440,'#a9bdf8',.8); L=over(L,light(SH,600,720,760,240,'#cdc7fb',.9)); a=np.hypot(xx-205,yy-200); b=np.hypot(xx-258,yy-170)
    L=over(L,chalk(step(-a,-132,-128)*step(b,110,114),4.5)); L=over(L,dots(SH,24,8,.6,avoid=[(205,200,190,180),(560,480,360,210)])); L=ground(L,.84,'#f4f6ff','#a7b5f2')
    scene('midnight',L)
def do_s5():
    S=np.sin; A=[(500,410,390,250)]; yy,xx=np.mgrid[:800,:1000]
    L=light(SH,500,520,720,420,'#f3efff',.9); L=over(L,dots(SH,12,7,.4,avoid=A)); L=ground(L,.76,'#ffffff','#d6dcff')
    for x,y,r,c in ((80,690,34,1),(165,740,26,0),(255,700,20,1),(345,752,24,0),(640,748,26,1),(735,706,20,0),(830,742,30,1),(925,690,34,0),(500,730,18,0)):
        f=np.zeros(SH); 
        for p in range(5): f=np.maximum(f,step(-np.hypot(xx-x-r*.72*S(p*1.2566),yy-y+r*.72*np.cos(p*1.2566)),-r*.6,-r*.52))
        L=over(L,flat(.7*np.exp(-((xx-x-3*S((yy-y)/16))/2.6)**2)*(yy>y)*(yy<y+95),'#8fa2ea'))
        L=over(L,chalk(f,max(2,r/9),body='#ffe7f3' if c else '#ffffff',shade='#f5a9cf' if c else '#d9ddff',glow=.6)); L=over(L,light(SH,x,y,r*.55,r*.55,'#ffffff' if c else '#f5b4d5'))
    scene('flower',L)
def do_sky():
    # what can be hung in the sky of any card
    S=np.sin; yy,xx=np.mgrid[:800,:1000]
    a=np.hypot(xx-190,yy-190); b=np.hypot(xx-240,yy-162); save(over(light(SH,190,190,300,290,'#dfe6ff',.55),chalk(step(-a,-117,-113)*step(b,98,102),4.5)),'sky-moon.webp',84)
    L=empty(SH)
    for x,y,n in ((190,230,270),(430,110,220),(660,215,230)):
        al=(xx-x)*.8-(yy-y)*.6; ac=(xx-x)*.6+(yy-y)*.8; f=np.clip(al/n,0,1); L=over(L,flat(np.where(al>0,(1-f)**1.6*np.exp(-(ac/(2.5+7*(1-f)))**2),0)*.8,'#ffffff')); L=over(L,twinkle(SH,x,y,66))
    save(L,'sky-comets.webp',84)
    L=empty(SH)
    for x,y,r in ((420,120,56),(255,165,30),(585,175,34)):
        X=(xx-x)/r; Y=-(yy-y)/r+.1; e=X*X+(Y-.62*np.sqrt(np.abs(X)))**2-1; L=over(L,chalk(step(-e,-.05,.05),max(2.5,r/16),body='#ffe3f0',shade='#f7a6cc',halo='#fff2f8'))
    save(L,'sky-hearts.webp',84)
for k in sys.argv[1:]: globals()['do_'+k]()
