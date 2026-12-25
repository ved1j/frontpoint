"""Ice screw, wire-gate carabiner, quickdraw and rope coil, plus the props."""
from kit import *
def screw_(k=1.,parts=False):
    th=lambda P:np.arctan2(P[:,1],P[:,0]);r=lambda P:np.hypot(P[:,0],P[:,1]) # tube along z, teeth towards -z, hanger at +z
    def tubef(P):
        R=r(P);z=P[:,2];d=np.maximum(np.maximum(R-.0088,.0062-R),np.abs(z+.0)-.080);ph=(th(P)/(2*np.pi)+z/.0062)%1;fl=np.exp(-((ph-.5)/.13)**2)*.0030*sst(.030,.012,z)*sst(-.079,-.072,z);d=np.maximum(np.maximum(R-.0088-fl,.0062-R),np.abs(z)-.080)
        t=(th(P)/(2*np.pi)*4)%1;return np.maximum(d,-(z+.080-.0075*t))
    def hang(P):
        x,y,z=P.T;hx=.0135;ang=th(P);hexa=r(P)*np.cos((ang)%(np.pi/3)-np.pi/6)-.0128;hd=np.maximum(np.maximum(hexa,np.abs(z-.084)-.009),.0062-r(P))
        q=P-A(0,-.030,.0);pl=smin(np.hypot(x,y)-.0185,smax(np.abs(x)-.016,np.abs(y+.022)-.030,.012),.01);pl=np.maximum(pl,np.abs(z-.0795-.22*np.maximum(-y-.012,0))-.0017);eye=np.hypot(np.maximum(np.abs(x)-.003,0),y+.036)-.0078;pl=smax(pl,-eye,.0012);kn=smin(cap(P,(0,.012,.088),(0,.034,.090),.0042,.0030),cap(P,(0,.034,.088),(0,.034,.112),.0062,.0058),.004)
        return np.minimum(np.minimum(hd,pl),1e3),kn
    PS=[]
    for f,h,c,ro,mt,lo,hi in((tubef,.0016,0xb9bfc3,.24,1,(-.013,-.013,-.082),(.013,.013,.082)),(lambda P:hang(P)[0],.0018,0xaab0b4,.30,1,(-.021,-.056,.072),(.021,.021,.104)),(lambda P:hang(P)[1],.0018,0xc4531c,.45,.1,(-.009,.006,.08),(.009,.042,.12))):
        h=h*k;V,Q=sculpt(f,np.array(lo)-.002*k,np.array(hi)+.002*k,h,2,e=h*.4);N=norm(grad(f,V,h*.4));ao,cv=cavity(V,Q,N,((3,.0006),(10,.0016)));g=fbm(V*90,3);PS.append(Part(V,Q,srgb(c)*(1+g*.25)[:,None],np.clip(ro+g*.2,.12,.7),mt,0,0,ao,N))
    return PS[1:] if parts else join(PS)
def biner(c=0xc9ced1): # opening faces +x; long axis y
    p=spline([(-.020,-.040,0),(-.024,-.010,0),(-.022,.030,0),(-.010,.0455,0),(.010,.045,0),(.0215,.034,0),(.0230,.024,0)],40);b=spline([(-.020,-.040,0),(-.012,-.0475,0),(.004,-.046,0),(.015,-.036,0),(.0175,-.026,0)],24);body=np.concatenate([b[::-1],p[1:]]);r=np.full(len(body),.0046,F);r[-6:]=np.linspace(.0046,.0058,6);r[:5]=np.linspace(.0052,.0046,5)
    PS=[Part(*tube(body,r,10),srgb(c),.22,1.)]
    for s in(-1,1):PS.append(Part(*tube(spline([(.0165,-.029,s*.0042),(.021,-.002,s*.0036),(.0232,.022,s*.0022),(.0232,.0265,0)],20),.00125,6),srgb(0xd3d6d8),.25,1.))
    PS.append(Part(*tube([(.0168,-.029,-.0052),(.0168,-.029,0),(.0168,-.029,.0052)],.0016,6),srgb(0xd3d6d8),.25,1.));return join(PS)
def draw_(l=.105,c1=0xc9ced1,c2=0xc4531c,sl=0x20324a): # hangs from the origin
    up=biner(c1).move(np.eye(3),(0,-.040,0));dn=biner(c2).move(rot('y',np.pi),(0,-.040-l-.035,0));y=np.linspace(-.079,-.079-l+.006,26);PS=[up,dn]
    pts=np.r_[[(0,-.0835,-.0042)],[(0,v,-.0032+.0009*np.sin(i*.9)) for i,v in enumerate(y)],[(0,y[-1]-.0045,-.004)]];n=np.tile(A(0,0,-1),(len(pts),1))
    for s in(1,-1):PS.append(Part(*ribbon(pts*A(1,1,s),n*A(1,1,s),.0125,.0022),srgb(sl),.8,0,.9))
    for yy in(-.094,-.079-l+.016):PS.append(Part(*ribbon([(0.0,yy,.0056),(.0,yy-.012,.0056)],[(0,0,1)]*2,.0135,.0008),srgb(0xd0d0cc),.8,0,.6))
    return join(PS)
def lap(rx,rz,n,seed,y,r=.0047):
    a=np.linspace(0,2*np.pi,n,endpoint=False);w=np.stack([np.cos(a)*1.3+seed*3.1,np.sin(a)*1.3,0*a],1).astype(F);k=1+.10*vn(w,seed);return np.stack([np.cos(a)*rx*k,y+.010*vn(w*1.7,seed+3)*2,np.sin(a)*rz*k],1).astype(F)
def sheath(V,sides,c=0xc4431d,f=0x20242c,p=5):
    n=len(V)//sides;i=np.repeat(np.arange(n),sides);j=np.tile(np.arange(sides),n);m=((i+j*2)%p==0);col=np.where(m[:,None],srgb(f),srgb(c));return col*(1-.10*((i+j)%2))[:,None]
def props():
    from cloth import settle
    out={}
    # survey tin: dented, rusting, with a clip lid and a wire bail
    def tin(P):b=box(P,(0,0,.062),(.120,.080,.060),.014);q=P+np.stack([vn(P*9,3),vn(P*9,4),vn(P*9,5)],1)*.012;b=box(q,(0,0,.062),(.120,.080,.060),.014);rib=.0016*np.cos(np.clip((np.abs(P[:,1]+.022)-.0)/.016,0,1)*np.pi*2);lid=box(q,(0,.072,.062),(.1235,.016,.0635),.012);seam=.0014*np.exp(-((P[:,1]-.056)/.0016)**2);return np.minimum(b-rib*(P[:,1]<.02),lid)+seam
    h=.0050;V,Q=sculpt(tin,(-.14,-.095,-.01),(.14,.10,.135),h,3,e=.0018);N=norm(grad(tin,V,.0018));ao,cv=cavity(V,Q,N,((3,.0014),(12,.004)));g=fbm(V*26,5);g2=fbm(V*90,8);rust=sst(.02,.16,g+cv*.16+.10*np.exp(-((V[:,1]-.056)/.01)**2)-.02);paint=srgb(0xb8461b)*(1+.2*g2[:,None]);band=(np.abs(V[:,1]+.022)<.020)&(np.abs(V[:,0])<.075)&(V[:,2]>.11);wear=sst(.45,.8,cv+g2*.8);c=mix(paint,srgb(0x8f9395),wear[:,None])
    # chipped paint has a hard edge: rust below, paint above, split where the noise crosses a line
    f=g+cv*.16+.10*np.exp(-((V[:,1]-.056)/.01)**2)+g2*.05;PS=[Part(V,Q,c,np.clip(.45+.4*(f>.13)+g2*.2,.3,.95),np.clip(wear*.8-rust,0,1),0,0,ao,N,col2=srgb(0x4e2d1c)*(1+.8*g2[:,None]),pan=(.13-f)/7.)]
    z0=float(V[band][:,2].max())+.0006;t=np.linspace(-.074,.074,60);lb=ribbon(np.stack([t,np.full(60,-.022),np.full(60,z0)],1).astype(F),np.tile(A(0,0,1),(60,1)),.038,.0007,False,13);LV=lb[0];gl=fbm(LV*40+3,5)+fbm(LV*140,9)*.4;PS.append(Part(LV,lb[1],srgb(0xcfcabb)*(1+.25*gl[:,None]),.8,0,0,0,.95,col2=srgb(0x7c3a20)*(1+.4*gl[:,None]),pan=(.21-gl)/9.))
    for s in(-1,1):f=lambda P:np.minimum(box(P,(s*.062,.062,.1275),(.011,.026,.0022),.0015),cyl(P,(s*.062-.013,.042,.128),(s*.062+.013,.042,.128),.0034));V,Q=sculpt(f,(s*.062-.02,.03,.12),(s*.062+.02,.095,.137),.0022,2,e=.001);PS.append(Part(V,Q,srgb(0x9a9ea0),.4,.9,0,.2,.9,norm(grad(f,V,.001))))
    PS.append(Part(*tube(spline([(-.118,.06,.062),(-.108,.13,.050),(-.05,.182,.026),(0,.196,.012),(.05,.182,.026),(.108,.13,.050),(.118,.06,.062)],50),.0026,8),srgb(0x86898b),.45,.9));sc=screw_();PS.append(sc.copy().move(rot('z',np.pi),(0,.165,-.062)))
    p=join(PS);p.V=p.V.astype(F);out['cache']=p
    # quad drone with a searchlight, 1.9 m across (front is +z)
    def bodyf(P):
        ax=P*A(1,1,1);d=smin(ell(P,(0,.02,.02),(.24,.115,.42)),box(P,(0,-.02,-.02),(.19,.075,.30),.05),.08);d=smin(d,ell(P,(0,.085,-.10),(.13,.07,.24)),.05)
        q=np.stack([np.abs(P[:,0]),P[:,1],np.abs(P[:,2])],1);arm=cap(q,(.12,.02,.14),(.74,.10,.74),.046,.028);d=smin(d,arm,.06);d=smin(d,cyl(q,(.75,.06,.75),(.75,.165,.75),.050,.010),.02);vent=np.maximum(np.maximum(np.abs(P[:,0])-.11,np.abs(P[:,2]+.12)-.10),-(P[:,1]-.10));sl=np.abs(((P[:,2]+.12)/.025)%1-.5)*.025-.004;d=np.where(vent<0,np.maximum(d,-np.maximum(sl,.128-P[:,1])),d);pl=np.minimum.reduce([np.abs(P[:,2]-.17),np.abs(P[:,2]+.27),np.abs(P[:,1]-.035)+np.where(np.abs(P[:,2])>.36,1,0)]);return d+.0035*np.exp(-(pl/.0035)**2)
    def leg(P): q=np.stack([np.abs(P[:,0]),P[:,1],P[:,2]],1);z=np.abs(P[:,2]);d=cap(np.c_[q[:,0],q[:,1],z],(.15,-.06,.16),(.30,-.30,.20),.014,.012);return smin(d,cap(np.c_[q[:,0],q[:,1],z],(.30,-.305,0),(.30,-.305,.30),.014,.012),.012)
    def lampf(P): d=smax(cyl(P,(0,-.10,.22),(0,-.10,.44),.115,.012),-cyl(P,(0,-.10,.415),(0,-.10,.6),.100),.004);d=np.minimum(d,box(np.c_[np.abs(P[:,0]),P[:,1:]],(.128,-.06,.33),(.010,.085,.028),.006));return d
    PS=[]
    for f,lo,hi,h,c,ro,mt in((bodyf,(-.84,-.13,-.84),(.84,.20,.84),.017,0x2b3034,.50,.1),(leg,(-.34,-.34,-.34),(.34,-.03,.34),.008,0x1c1f22,.45,.4),(lampf,(-.16,-.23,.18),(.16,.05,.46),.0068,0x33383c,.42,.6)):
        V,Q=sculpt(f,lo,hi,h,3,e=h*.35);N=norm(grad(f,V,h*.35));ao,cv=cavity(V,Q,N,((3,.004),(12,.012)));ao=ao*sdfao(lambda P:np.minimum(bodyf(P),lampf(P)),V,N,(.02,.05,.1,.2),.7);g=fbm(V*14,5);c=mix(srgb(c)*(1+.3*g[:,None]),srgb(0x7d8488),(np.clip(cv*1.1+g*.7-.35,0,1)*.6)[:,None])
        if f is bodyf:st=(np.abs(V[:,2]+.36)<.016)&(np.abs(V[:,0])<.2);c[st]=srgb(0xc4531c)
        PS.append(Part(V,Q,c,ro,mt,0,.4,ao,N))
    out['drone']=join(PS)
    bl=[]
    for s in(-1,1): # one rotor, spun in the game
        t=np.linspace(.03,.36,26);ch=np.interp(t,[.03,.08,.2,.36],[.026,.046,.040,.018]);tw=np.interp(t,[.03,.36],[.42,.12]);rows=[]
        for x,c,w in zip(t,ch,tw):
            for u,th in((-1,0),(-.5,.0032),(.0,.0040),(.6,.0028),(1,0),(.6,-.0012),(0,-.0014),(-.5,-.0012)):rows.append((s*x,th*np.cos(w)+u*c*.5*np.sin(w)*s*1.,u*c*.5*np.cos(w)-th*np.sin(w)))
        V=np.array(rows,F);i=np.arange(25)[:,None]*8;j=np.arange(8)[None];k=(j+1)%8;Q=np.stack([i+j,i+8+j,i+8+k,i+k],-1).reshape(-1,4);Q=Q if s>0 else Q[:,::-1];bl.append(Part(V,Q,srgb(0x15181a),.4,0,0,0,1.))
    f=lambda P:cyl(P,(0,-.012,0),(0,.022,0),.034,.006);V,Q=sculpt(f,(-.04,-.02,-.04),(.04,.03,.04),.004,2);bl.append(Part(V,Q,srgb(0x3a3f43),.35,.7,0,0,1.,norm(grad(f,V,.002))));out['rotor']=join(bl)
    # strike jet, nose towards -z, 15 m long
    def jet(P):
        x,y,z=P.T;ax=np.abs(x);Pm=np.stack([ax,y,z],1);w=np.interp(z,[-7.6,-6,-4,-1,3,6.6],[.02,.36,.62,.72,.78,.50]);hh=np.interp(z,[-7.6,-6,-4,-1,3,6.6],[.02,.34,.58,.66,.62,.46]);yc=np.interp(z,[-7.6,-4,7],[-.18,0,.04]);d=(np.sqrt((x/w)**2+((y-yc)/hh)**2)-1)*np.minimum(w,hh);d=np.maximum(np.maximum(d,-7.6-z),z-6.7)
        d=smin(d,box(Pm,(.78,-.10,.9),(.36,.46,3.6),.20),.25);d=smax(d,-box(Pm,(.80,-.10,-3.0),(.25,.34,1.3),.10),.04);d=smin(d,ell(P,(0,.62,-3.6),(.40,.46,1.75)),.12)
        wg=poly2(ax,z,[(.6,-2.6),(.95,-1.0),(5.0,2.9),(5.0,4.0),(.6,4.6)]);d=smin(d,smax(wg,np.abs(y+.02)-np.interp(ax,[.6,5],[.13,.035])*np.clip((4.7-z)/2.2,.12,1),.03),.14)
        tl=poly2(ax,z,[(.7,4.7),(3.1,6.5),(3.1,7.3),(.7,6.9)]);d=smin(d,smax(tl,np.abs(y-.02)-.05,.02),.06);u=(ax-.95)*np.cos(.35)-(y-.3)*np.sin(.35);v=(ax-.95)*np.sin(.35)+(y-.3)*np.cos(.35);fn=poly2(v,z,[(0,3.2),(2.4,5.6),(2.4,6.5),(0,6.2)]);d=smin(d,smax(fn,np.abs(u)-.05,.02),.08)
        nz=smax(np.hypot(ax-.55,y)-np.interp(z,[5.8,7.5],[.52,.40]),np.abs(z-6.6)-.85,.03);nz=smax(nz,-np.maximum(np.hypot(ax-.55,y)-.35,6.6-z),.02);d=smin(d,nz,.05);d=np.minimum(d,cap(Pm,(3.0,-.36,.4),(3.0,-.36,3.0),.13,.13));d=np.minimum(d,box(Pm,(3.0,-.2,1.9),(.03,.16,.6),.02))
        return d+.012*np.exp(-(np.minimum.reduce([np.abs(z+5.1),np.abs(z+1.9),np.abs(z-1.4),np.abs(z-4.4)])/.02)**2)
    V,Q=sculpt(jet,(-5.2,-.8,-7.8),(5.2,3.0,7.7),.105,3,e=.03);N=norm(grad(jet,V,.03));ao=sdfao(jet,V,N,(.15,.35,.7,1.2),.8);g=fbm(V*.9,5);c=mix(srgb(0x6d757b),srgb(0x565e64),sst(-.1,.15,g)[:,None]);cn=(((V-A(0,.62,-3.6))/A(.42,.48,1.78))**2).sum(1);can=(cn<1.10)&(V[:,1]>.62);c[can]=srgb(0x1b1510);sf=np.full(len(V),.55,F);sf[can]=.08;ex=(np.hypot(np.abs(V[:,0])-.55,V[:,1])<.56)&(V[:,2]>5.9);c[ex]=srgb(0x3b3632);out['jet']=Part(V,Q,c,sf,np.where(ex,.8,.15),0,0,ao,N)
    return out
if __name__=='__main__':
    import sys
    s=screw_();save('screw',s);d=draw_();save('draw',d);render(s,'out/e1.png',(1,.4,.5),(0,-.005,.01),scale=.24,w=600,h=600);render(d,'out/e2.png',(.6,.1,1),(0,-.115,0),scale=.26,w=600,h=600)
    for k,p in props().items():save(k,p);c=(p.V.max(0)+p.V.min(0))/2;render(p,f'out/e_{k}.png',(.8,.5,1) if k!='jet' else (-1,.6,-.9),c,scale=np.ptp(p.V,0).max()*1.05,w=600,h=600)
