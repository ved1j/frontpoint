from kit import *
import sys
# ---------- ice tool: forged pick, bolted head, bent alloy shaft, moulded grip. Tip sits at (0,.452,-.2)
def pick_outline():
    top=spline([(-.2,.452),(-.176,.479),(-.145,.499),(-.105,.514),(-.06,.523),(-.02,.527),(.02,.527)],40)[:,:2] if False else None
    t=np.linspace(0,1,34);S=lambda P:spline(np.c_[np.array(P),np.zeros(len(P))],34)[:,:2]
    up=S([(-.2,.452),(-.180,.4765),(-.150,.4985),(-.11,.514),(-.06,.523),(-.012,.5255),(.022,.5255)]);lo=S([(-.2,.452),(-.1865,.4615),(-.160,.4795),(-.125,.4925),(-.085,.4995),(-.04,.5015),(.022,.4995)])
    out=[];L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(lo,axis=0),axis=1))]
    for s in np.arange(.0035,.128,.0064): # teeth: steep towards the tip, sloping towards the head
        for ds,dep in((0,.0),(.0012,.0044 if s<.03 else .0033),(.0052,.0004)):
            x=np.interp(s+ds,L,lo[:,0]);y=np.interp(s+ds,L,lo[:,1]);out.append((x,y+dep))
    k=lo[L>.134];return np.array([(-.2006,.4512)]+[tuple(q) for q in out[1:]]+[tuple(q) for q in k]+[tuple(q) for q in up[::-1][:-1]],F)
PO=pick_outline()
SH=spline([(0,-.105,.004),(0,-.05,.001),(0,.03,.0005),(0,.10,.009),(0,.2,.030),(0,.34,.037),(0,.44,.019),(0,.522,.0)],200);SH=resample(SH,.012);SH=np.concatenate([SH])
def pick(P):
    d=poly2(P[:,2],P[:,1],PO);x=np.abs(P[:,0]);th=.0019-.0006*sst(-.11,-.2,P[:,2]);bev=np.maximum(0,.0012-(-d))*.55 # ground edges
    th=th-bev;slot=np.minimum(box(P,(0,.511,-.052),(.01,.0036,.017),.0035),box(P,(0,.5075,-.098),(.01,.0028,.012),.0027));return np.maximum(np.maximum(d,x-th),-slot)
def head(P):
    cheek=box(P,(0,.513,.004),(.0088,.0205,.030),.005);cheek=smax(cheek,-(box(P,(0,.513,-.034),(.02,.012,.010),.004)),.004);c=np.minimum(cheek,1);arm=cap(P,(0,.516,.03),(0,.518,.062),.0098,.0082);ham=cyl(P,(0,.518,.060),(0,.5175,.092),.0128,.0022);neck=np.abs(np.abs(P[:,2]-.0665)-.0012)-.0006
    c=smin(c,arm,.010);c=smin(c,ham,.004);c=smax(c,-box(P,(.0105,.513,.006),(.0022,.0105,.021),.002),.0012);c=smax(c,-box(P,(-.0105,.513,.006),(.0022,.0105,.021),.002),.0012);return c
def bolts(P):
    d=1e3
    for z,y in((-.012,.5135),(.019,.5135)):
        b=cyl(P,(-.0108,y,z),(.0108,y,z),.0060,.0008);ang=np.arctan2(P[:,1]-y,P[:,2]-z);r=np.hypot(P[:,1]-y,P[:,2]-z);hexa=r*np.cos((ang+np.pi/6)%(np.pi/3)-np.pi/6)-.0029;b=smax(b,-np.maximum(hexa,.0085-np.abs(P[:,0])),.0005);d=np.minimum(d,b)
    return d
def shaft(P):
    q,t=path(P,SH);i=np.clip(t*(len(SH)-1),0,len(SH)-1.001);k=i.astype(int);f=(i-k)[:,None];c=SH[k]*(1-f)+SH[k+1]*f;tg=norm(SH[k+1]-SH[k]);r=P-c;b=np.cross(tg,A(1,0,0));u=np.abs(r[:,0]);v=np.abs((r*b).sum(1));a=(r*tg).sum(1)
    w=.0098+.0012*sst(.75,.95,t);dv=.0142+.0035*sst(.8,1,t);e=.0072;d=np.hypot(np.maximum(u-w+e,0),np.maximum(v-dv+e,0))+np.minimum(np.maximum(u-w+e,v-dv+e),0)-e
    groove=np.maximum(np.abs((r*b).sum(1))-.0045,0)-.0;d=d+.0013*np.exp(-(((r*b).sum(1))/.0042)**2)*sst(.28,.34,t)*sst(.93,.86,t)*sst(w*.35,w*.8,u);return np.maximum(d,np.abs(a)-.004)
def grip(P):
    y=P[:,1];z=P[:,2]-np.interp(y,SH[:,1],SH[:,2]);x=P[:,0];rz=.0168+.0022*np.cos((y-.012)*2*np.pi/.115);rx=.0140+.0008*np.cos((y-.012)*2*np.pi/.115)
    d=(np.sqrt((x/rx)**2+(z/rz)**2)-1)*.0145;ang=np.arctan2(z,x);u=ang*2.55;dia=np.maximum(np.abs(np.sin(u*2+y*520)),np.abs(np.sin(u*2-y*520)));tex=.0006*sst(.93,.99,dia)*sst(-.075,-.066,y)*sst(.078,.07,y);d=np.maximum(d+tex,np.abs(y-.004)-.090)
    rest=smin(cap(P,(0,-.083,-.004),(0,-.090,-.040),.0118,.0072),cap(P,(0,-.090,-.040),(0,-.083,-.051),.0072,.0052),.005);d=smin(d,rest,.014);up=smin(cap(P,(0,.099,.001),(0,.103,-.024),.0105,.0062),cap(P,(0,.103,-.024),(0,.109,-.033),.0062,.0048),.004);d=smin(d,up,.012)
    return d
def spike(P): d=cap(P,(0,-.09,.004),(0,-.118,.004),.0085,.0070);s=cap(P,(0,-.112,.004),(0,-.146,.004),.0056,.0007);eye=cyl(P,(-.02,-.108,.004),(.02,-.108,.004),.0028);return np.maximum(np.minimum(smin(d,s,.002),1),-eye)
fs=[pick,head,bolts,shaft,grip,spike]
if __name__=='__main__':
    PS=[];h=.00115
    def col(k,V,N,ao,cv):
        g=fbm(V*90,3);sc=ridge(V*A(20,900,260),9)
        wear=np.clip(cv*1.1+g*.9-.18,0,1);n=len(V);one=np.ones(n,F)
        if k==0:c=mix(srgb(0x6f7376),srgb(0xb9bcbe),np.clip(.35+wear+sst(.9,1,sc)*.22,0,1)[:,None]);c=mix(c,srgb(0x4a4d50),sst(.02,-.1,V[:,2])[:,None]*.35);return c,np.clip(.36+g*.25,.2,.6),.95*one,0,0
        if k==1:c=mix(srgb(0x35383b),srgb(0x9b9fa2),np.clip(wear*1.3-.1,0,1)[:,None]);return c,np.clip(.48-.12*wear+g*.15,.3,.7),.85*one,0,.15
        if k==2:return np.tile(srgb(0x8d9194),(n,1)),.32*one,1*one,0,0
        if k==3:
            y=V[:,1];c=np.tile(srgb(0x1d2023),(n,1));b=(sst(.262,.264,y)*sst(.372,.370,y))[:,None];c=mix(c,srgb(0xc94f16),b);b2=(sst(.378,.379,y)*sst(.384,.383,y))[:,None];c=mix(c,srgb(0xd8d8d4),b2);ch=np.clip(sst(.28,.5,g+cv*.35)*1.0,0,1)*sst(.12,.2,y);c=mix(c,srgb(0x9a9d9f),ch[:,None]);return c,np.clip(.42+g*.2,.25,.65),.25+.6*ch,0,.1
        if k==4:c=mix(srgb(0x151617),srgb(0x2b2d2e),np.clip(cv*.5+g+.2,0,1)[:,None]);return c,np.clip(.78+g*.2,.6,.95),0*one,0,.5
        return mix(srgb(0x55595c),srgb(0xaeb1b3),np.clip(.4+wear,0,1)[:,None]),.4*one,.9*one,0,0
    allf=lambda P:np.minimum.reduce([f(P) for f in fs])
    B=[((-.004,.44,-.206),(.004,.532,.028)),((-.016,.488,-.03),(.016,.54,.098)),((-.013,.5,-.022),(.013,.526,.03)),((-.016,.085,-.012),(.016,.54,.058)),((-.022,-.1,-.06),(.022,.116,.03)),((-.012,-.15,-.008),(.012,-.085,.016))]
    for k,f in enumerate(fs):
        hh=[.0010,.0014,.0010,.0027,.0015,.0013][k];V,Q=sculpt(f,np.array(B[k][0])-.004,np.array(B[k][1])+.004,hh,3,e=hh*.45);N=norm(grad(f,V,hh*.5));ao,cv=cavity(V,Q,N,((3,.0006),(12,.0015),(30,.003)));ao=ao*sdfao(allf,V,N,(.004,.009,.02,.04),.8);c,r,m,cl,hd=col(k,V,N,ao,cv);PS.append(Part(V,Q,c,r,m,cl,hd,ao,N))
    p=join(PS);save('tool',p);render(p,'out/tool.png',(1,.25,.35),(0,.21,-.02),scale=.74);render(p,'out/tool2.png',(.8,.35,-.6),(0,.5,-.05),scale=.24)
