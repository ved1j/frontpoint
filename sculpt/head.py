"""Helmet, headlamp, goggles and face covering. Origin at the base of the skull (neck pivot), face towards -z."""
from kit import *
from cloth import settle,border,carry
C0=A(0,.118,-.022)
def skull(P):
    d=ell(P,C0+A(0,.012,.008),(.080,.098,.098));d=smin(d,ell(P,C0+A(0,-.045,-.030),(.062,.066,.066)),.03);d=smin(d,ell(P,C0+A(0,-.088,-.058),(.031,.026,.028)),.03);d=smin(d,cap(P,C0+A(0,-.018,-.098),C0+A(0,-.040,-.112),.0085,.0135),.02) # jaw, chin, nose
    return smin(d,cap(P,(0,-.10,.030),(0,.06,.006),.062,.058),.03)
HC=C0+A(0,.022,.004)
def dome(P): q=P-HC;q=q@rot('x',.10);return ell(q,(0,0,.004),(.1085,.108,.139)),q
def helmet(P):
    d,q=dome(P);x,y,z=q.T;ax=np.abs(x)
    d=d-.0026*np.exp(-((ax-.026-.10*np.clip(z+.02,-.2,.2)**2)/.0085)**2)*sst(.12,.05,np.abs(z-.0)) # pressed ribs
    d=d+.0022*np.exp(-((ax-.064+.18*z*z)/.010)**2)*sst(.10,.05,np.abs(z))
    vent=9.
    for cx,cz,l,w,t in((.0,-.052,.017,.0062,0.),(.0,.0,.019,.0062,0),(.0,.052,.017,.0062,0),(.045,-.050,.021,.0068,.18),(.047,.008,.022,.0070,.0),(.043,.062,.018,.0066,-.2),(.078,-.030,.018,.0062,.12),(.080,.028,.019,.0062,-.10)):
        u=(ax-cx)*np.cos(t)-(z-cz)*np.sin(t);v=(ax-cx)*np.sin(t)+(z-cz)*np.cos(t);vent=np.minimum(vent,np.hypot(u,np.maximum(np.abs(v)-l,0))-w)
    d=smax(d,-np.where(y>.0,vent,9),.0032);rim=-.034+.030*sst(-.045,-.115,z)-.016*sst(.02,.10,z);lip=np.exp(-((y-rim-.004)/.0045)**2)*.0024;d=d-lip
    ins=np.linalg.norm((P-HC-A(0,-.004,.004))/A(.0925,.092,.121),axis=1);ins=(ins-1)*.095;d=smax(d,-ins,.002);return smax(d,rim-y,.003)
def liner(P): d,q=dome(P);return np.maximum(np.maximum(d+.0062,-(np.linalg.norm((P-HC-A(0,-.004,.004))/A(.0885,.088,.117),axis=1)-1)*.09),-.026+.024*sst(-.045,-.115,q[:,2])-.012*sst(.02,.10,q[:,2])-q[:,1])
LP=HC+A(0,.030,-.134)
def lamp(P): q=(P-LP)@rot('x',-.30);b=box(q,(0,0,-.012),(.031,.0195,.0145),.007);b=smax(b,-cyl(q,(-.011,.001,-.04),(-.011,.001,-.0235),.0105),.001);b=smax(b,-cyl(q,(.0145,.001,-.04),(.0145,.001,-.0235),.0085),.001);b=smin(b,box(q,(0,.0205,-.011),(.010,.0022,.006),.002),.001);br=box(q,(0,-.003,.006),(.024,.022,.0035),.003);return np.minimum(b,br)
def lens_(P): q=(P-LP)@rot('x',-.30);return np.minimum(ell(q,(-.011,.001,-.0225),(.0102,.0102,.0045)),ell(q,(.0145,.001,-.0225),(.0082,.0082,.0040)))
GC=C0+A(0,.004,-.052)
def gsurf(P): return np.linalg.norm((P-GC)/A(.088,.075,.066),axis=1)*.070-.070 # curved front the goggles follow
def gout(P): # frame outline, signed, seen from the front
    x=np.abs(P[:,0]-GC[0]);y=P[:,1]-GC[1];nose=np.exp(-(x/.019)**2)*.017;u=np.maximum(x-.047,0);top=.0345-u*.10;bot=-.0325+nose+u*.22;return smax(smax(y-top,bot-y,.008),x-.079,.018)
def gframe(P):
    s=gsurf(P);o=gout(P);fr=smax(smax(np.abs(s-.001)-.0085,o,.004),-(o+.0085),.002);fr=np.where(P[:,2]>GC[2]+.030,9,fr);return smax(fr,P[:,2]-GC[2]-.018,.004)
def gfoam(P): s=gsurf(P);o=gout(P);return smax(smax(np.abs(s+.013)-.0085,o+.0015,.003),-(o+.013),.002)+np.where(P[:,2]>GC[2]+.022,.05,0)+vn(P*420,3)*.0009
def glens(P): s=gsurf(P);o=gout(P);return smax(smax(np.abs(s-.0035)-.0016,o+.0072,.001),P[:,2]-GC[2]-.015,.002)
if __name__=='__main__':
    PS=[];allf=lambda P:np.minimum.reduce([helmet(P),gframe(P),lamp(P),glens(P)])
    def put(f,lo,hi,h,c,ro,mt=0,cl=0,hd=0,wear=0,e=None,ds=(.006,.014,.03,.05)):
        V,Q=sculpt(f,np.array(lo,F),np.array(hi,F),h,3,e=h*.45);N=norm(grad(f,V,e or h*.45));ao,cv=cavity(V,Q,N,((3,.0008),(12,.0022),(30,.0045)));ao=ao*sdfao(allf,V,N,ds,.8);g=fbm(V*60,5);c=srgb(c)*(1+.10*g[:,None]);
        if wear:w=np.clip(cv*1.3+g*.9-.3,0,1);c=mix(c,srgb(wear),(w*.5)[:,None])
        PS.append(Part(V,Q,c,ro,mt,cl,hd,ao,N));print(f.__name__,len(V),flush=True)
    b=HC;put(helmet,b-A(.118,.075,.158),b+A(.118,.125,.158),.0036,0xdcdad2,.30,wear=0x8d8b85);V=PS[0].V;sc=ridge(V*A(38,150,60),41);PS[0].col*=(1-.25*sst(.965,1,sc)*sst(.0,.2,vn(V*14,3)))[:,None]
    ins=((np.linalg.norm((V-HC-A(0,-.004,.004))/A(.0925,.092,.121),axis=1)-1)*.095<.0015);PS[0].col[ins]=srgb(0x1a1b1c);PS[0].srf[ins,0]=.9
    put(liner,b-A(.105,.065,.145),b+A(.105,.11,.145),.0075,0x202224,.92);put(lamp,LP-.045,LP+.045,.0020,0x24282b,.45,wear=0x606568);put(lens_,LP-.04,LP+.04,.0014,0xe8edf0,.08)
    put(gframe,GC-A(.092,.055,.09),GC+A(.092,.055,.03),.0025,0x15171a,.42,wear=0x34383b);put(gfoam,GC-A(.085,.05,.08),GC+A(.085,.05,.03),.0036,0x2a2c2e,.95);put(glens,GC-A(.088,.05,.085),GC+A(.088,.05,.02),.0028,0xb06a2a,.07,1.)
    # face covering: a fleece-lined tube pulled up over the nose, bunched round the neck
    n,m=112,64;a=np.arange(n)/n*2*np.pi;t=np.linspace(0,1,m);yy=mix(-.060,.098,t);cz=np.interp(t,[0,.35,.7,1],[.012,.004,-.018,-.026]);D=np.stack([np.cos(a),0*a,np.sin(a)],1);V0=[]
    for y,z in zip(yy,cz):
        o=A(0,y,z);r=np.full(n,.12,F)
        for _ in range(16):r=r-ev(skull,(o+D*r[:,None]).astype(F))+.0035
        V0.append(o+D*np.maximum(r,.02)[:,None])
    V0=np.array(V0,F);lean=.024*sst(.6,1,t)[:,None]*(-D[:,2])[None];V0[...,1]+=lean;V0=V0.reshape(-1,3);i=np.arange(m-1)[:,None]*n;j=np.arange(n)[None];k=(j+1)%n;Q=np.stack([i+j,i+n+j,i+n+k,i+k],-1).reshape(-1,4)
    if ((vnorm(V0,Q)*(V0-A(0,.05,0))).sum(1)).mean()<0:Q=Q[:,::-1]
    tt=np.repeat(t,n);R=V0*A(1.06,1,1.06);R[:,1]=V0[:,1]*1.0+np.cumsum(np.r_[0,np.where(t[1:]<.55,.55,.10)*np.diff(yy)])[np.repeat(np.arange(m),n)];G=Grid(skull,(-.13,-.12,-.19),(.13,.26,.14),.004)
    o=mix(.022,.0028,sst(.86,.97,tt));X=settle(R,Q,V0,G,steps=230,inner=6,bend=.14,long=.07,gap=.0018,outer=o,jit=.0016,g=(0,-.00003,0),seed=11,pin=sst(.88,.95,tt),layers=False,say='face covering');import glove
    V,Q2=glove.shell(X,Q,n,m,.0018);N=vnorm(V,Q2);ao,cv=cavity(V,Q2,N,((3,.0012),(12,.003),(36,.007)));g=fbm(V*40,5);PS.append(Part(V,Q2,mix(srgb(0x24303a),srgb(0x3c4c58),np.clip(.4+g+cv*.4,0,1)[:,None]),.92,0,.75,.1,ao,N))
    # what shows between: balaclava over the brow and ears
    bf=lambda P:np.maximum(skull(P)-.0008+fbm(P*70,3)*.0016,.02-P[:,1]);V,Q=sculpt(bf,C0-.13,C0+.13,.0065,3);PS.append(Part(V,Q,srgb(0x17191b),.95,0,.8,0,.75))
    out=lambda P:np.minimum(np.minimum(helmet(P),skull(P)-.006),gframe(P)-.0)
    def hug(pts,n,lift,f=out,cl=False,it=16):
        p=spline(pts,n,cl)
        for _ in range(it):
            p=p-norm(grad(f,p,.003))*(ev(f,p)-lift)[:,None];q=p.copy();q[1:-1]=p[1:-1]*.5+.25*(p[2:]+p[:-2])
            if cl:q[0]=p[0]*.5+.25*(p[1]+p[-1]);q[-1]=p[-1]*.5+.25*(p[0]+p[-2])
            p=q
        return p.astype(F),norm(smoothn(grad(f,p.astype(F),.004)))
    def smoothn(g):
        for _ in range(4):g[1:-1]=(g[:-2]+2*g[1:-1]+g[2:])/4
        return g
    solid=lambda P:np.minimum(dome(P)[0]-.0012,9) # straps bridge the vents
    add=lambda VQ,c,r=.75,m=0,cl=.9,ao=.92:PS.append(Part(VQ[0],VQ[1],srgb(c),r,m,cl,0,ao))
    p,nn=hug([LP+A(0,0,.010),HC+A(.075,.022,-.085),HC+A(.112,.014,.0),HC+A(.075,.006,.10),HC+A(0,.004,.142),HC+A(-.075,.006,.10),HC+A(-.112,.014,.0),HC+A(-.075,.022,-.085)],120,.0022,solid,True);add(ribbon(p,nn,.0235,.0013,True,7),0x202427);q=p+nn*.0009;add(ribbon(q,nn,.0045,.0012,True),0xc4531c)
    for s in(-1,1): # goggle strap over the shell, chin straps, side buckles
        p,nn=hug([GC+A(s*.076,.004,-.012),GC+A(s*.092,.010,.012),HC+A(s*.112,-.012,.0),HC+A(s*.080,-.012,.098),HC+A(0,-.012,.145)],56,.0024,solid);add(ribbon(p,nn,.034,.0016,False,9),0x1b1e20);add(ribbon(p+nn*.0012,nn,.006,.0012),0xb9bdc0,.6)
        b=GC+A(s*.0795,.004,-.010);f=lambda P:box(P,b,(.004,.019,.010),.0025,rot('y',s*.75));V,Q=sculpt(f,b-.03,b+.03,.0018,2,e=.0008);PS.append(Part(V,Q,srgb(0x15171a),.4,0,0,.2,.9,norm(grad(f,V,.0008))))
        fc=lambda P:skull(P)-.012
        for z0 in(-.040,.058):p,nn=hug([HC+A(s*.092,-.030,z0),C0+A(s*.084,-.040,z0*.55+.004),C0+A(s*.074,-.072,.004)],22,.002,fc,it=6);add(ribbon(p,nn,.0135,.0011),0x141618)
        p,nn=hug([C0+A(s*.074,-.070,.004),C0+A(s*.052,-.108,-.020),C0+A(0,-.128,-.044)],24,.002,fc,it=6);add(ribbon(p,nn,.0150,.0011),0x141618)
        b=C0+A(s*.082,-.070,.004);f=lambda P:box(P,b,(.0035,.012,.0095),.0025,rot('z',s*.12));V,Q=sculpt(f,b-.02,b+.02,.0018,2,e=.0008);PS.append(Part(V,Q,srgb(0x101214),.42,0,0,.2,.9,norm(grad(f,V,.0008))))
        b=HC+A(s*.110,.013,.034);f=lambda P:np.maximum(box(P,b,(.0065,.016,.0075),.003,rot('y',-s*.18)),-dome(P)[0]-.001);V,Q=sculpt(f,b-.025,b+.025,.0018,2,e=.0008);PS.append(Part(V,Q,srgb(0x191b1d),.4,0,0,.2,.9,norm(grad(f,V,.0008))))
    p=join(PS);W=np.zeros((len(p.V),2),F);y=p.V[:,1];W[:,1]=sst(-.05,.045,y);W[:,0]=1-W[:,1];p.W=W;save('head',p)
    c=(0,.10,-.01);render(p,'out/h1.png',(-1,.25,-1),c,scale=.36,w=800,h=800);render(p,'out/h2.png',(-1,.3,.7),c,scale=.36,w=800,h=800);render(p,'out/h3.png',(0.15,.15,-1),c,scale=.36,w=800,h=800);render(p,'out/h4.png',(.5,1.4,.6),c,scale=.36,w=800,h=800)
