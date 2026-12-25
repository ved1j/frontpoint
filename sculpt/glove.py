"""Right hand gripping the tool, leather and softshell glove with a gauntlet. Tool space: shaft along y, pick towards -z."""
from kit import *
# finger bones wrap the grip (radius ~.015 at the origin axis); palm sits on +x/+z side
FY=[.047,.0215,-.0035,-.0270];FL=[1.0,1.07,1.02,.88];R0=[.0119,.0122,.0119,.0109]
OPEN=len(__import__('sys').argv)>1 # an open hand, reaching out
def fj(i):
    y=FY[i];k=FL[i]
    if OPEN:c=[0,.002,0,-.003][i];return [A(.0405,y+c,.0235),A(.0400,y*1.24,-.0200*k),A(.0315,y*1.42,-.0480*k),A(.0170,y*1.50,-.0665*k),A(.0040,y*1.53,-.0765*k),A(-.0010,y*1.54,-.0795*k)]
    y=FY[i];k=FL[i];dy=[.004,.001,-.002,-.005][i];return [A(.0405,y+dy,.0235),A(.0365,y+dy*.7,-.0165*k),A(.0085,y+dy*.4,-.0345*k),A(-.0170,y+dy*.2,-.0215*k),A(-.0238,y+dy*.1,-.001),A(-.0165,y+dy*.4+.0008,.0165+.002*(i%2))]
TH=[A(.020,.026,.047),A(-.006,.046,.043),A(-.0265,.053,.018),A(-.0215,.049,-.010)]
if OPEN:TH=[A(.020,.026,.047),A(-.002,.050,.036),A(-.017,.068,.014),A(-.024,.079,-.006)]
WR=A(.0165,-.006,.105);FAR=A(.0135,-.018,.205)
def finger(P,i,pad=0.):
    j=fj(i);r=R0[i]+pad;d=cap(P,j[0],j[1],r*1.10,r*1.03);d=smin(d,cap(P,j[1],j[2],r*1.04,r*.98),.003);d=smin(d,cap(P,j[2],j[3],r*.98,r*.93),.003);d=smin(d,cap(P,j[3],j[4],r*.93,r*.92),.003);d=smin(d,cap(P,j[4],j[5],r*.92,r*.86),.003);return smin(d,ell(P,(j[4]*.45+j[5]*.55)-A(.0015,0,0),(r*.86,r*.90,r*1.25)),.003)
def hand(P):
    y=P[:,1];palm=box(P,(.0315,.008,.034),(.0165,.0455,.030),.015,rot('y',.10));palm=smin(palm,ell(P,(.012,.016,.052),(.024,.033,.024)),.012);palm=smin(palm,ell(P,(.018,-.016,.056),(.022,.028,.026)),.012)
    d=palm
    fs=9.
    for i in range(4):fs=smin(fs,finger(P,i),.0014)
    d=smin(d,fs,.0045)
    t=smin(cap(P,TH[0],TH[1],.0165,.0140),cap(P,TH[1],TH[2],.0138,.0122),.004);t=smin(t,cap(P,TH[2],TH[3],.0122,.0102),.003);d=smin(d,t,.007)
    return smin(d,cap(P,(.022,.002,.062),WR,.0320,.0290,flat=((1,0,0),.86)),.016)
def folds(P,s=0): # crumpled leather: sharp creases between soft pads
    w=np.stack([vn(P*42,s+1),vn(P*42,s+2),vn(P*42,s+3)],1)*.012;q=P+w;a=ridge(q*A(46,70,46),s+5);b=ridge(q*A(120,110,120),s+7);return a**5*.0015+b**5*.0006
def glove(P):
    d=hand(P);z=P[:,2];
    # joint creases on the back of the fingers and deep ones on the inside
    for i in range(4):
        j=fj(i)
        for k in(1,2,3,4):
            u=norm(j[k]-j[k-1]);v=norm(j[k+1]-j[k]);ax=norm(u+v);t=(P-j[k])@ax;m=np.exp(-(np.linalg.norm(P-j[k],axis=1)/.017)**4);d=d+m*(.0011*np.exp(-(t/.0011)**2)+.0007*(np.exp(-((t-.0045)/.0011)**2)+np.exp(-((t+.0045)/.0011)**2)))
        d=d-.0006*np.exp(-(np.abs(P[:,1]-fj(i)[1][1])/.0045)**2)*sst(.0,.01,P[:,0]-.02) # raised quilting on the finger backs
    wz=sst(.075,.115,z);s=seam(P);d=d+folds(P)*(1-.4*wz)-.0004+.0011*np.exp(-(s/.0012)**2)-.0004*np.exp(-((s+.0032)/.0014)**2)
    # back-of-hand panel: padded, stitched outline
    pn=box(P,(.049,.007,.036),(.02,.030,.022),.008);d=d-.0016*sst(.0012,-.0035,pn)*(P[:,0]>.03)+.0011*np.exp(-(np.abs(pn)/.0009)**2)*(P[:,0]>.03)
    # moulded knuckle guard
    return d
def guard(P):
    d=9.
    for i in range(4):j=fj(i);d=smin(d,ell(P,j[0]+A(.0068,0,-.006),(.0082,.0105,.0150)),.006)
    return smax(d,-(P[:,0]-.0415),.002)+.0004*np.cos(P[:,2]*900)*0
AX=norm(FAR-WR);UU=norm(np.cross(AX,A(0,1,0)));VV=np.cross(AX,UU)
def seam(P): x,y,z=P.T;return np.maximum(np.minimum(x+.25*np.maximum(z-.03,0)-.028,np.where(x>.012,z+.016,9)),z-.073) # below zero is leather
def sleeve_tube(): # gauntlet as real cloth: a flared tube, cinched at the wrist and near the hem
    from cloth import settle
    n,m=104,58;a=np.arange(n)/n*2*np.pi;t=np.linspace(-.034,.108,m);T=np.clip(t/.1,-.35,1.1);mk=lambda R,ext:(WR+AX*(t[:,None,None]*ext)+(R[:,None]*np.cos(a))[...,None]*UU+(R[:,None]*np.sin(a))[...,None]*VV).reshape(-1,3).astype(F)
    R=.0368+.0125*sst(-.1,.8,T);V0=mk(R,1.);Rp=mk(R*1.11,1.24);i=np.arange(m-1)[:,None]*n;j=np.arange(n)[None];k=(j+1)%n;Q=np.stack([i+j,i+k,i+n+k,i+n+j],-1).reshape(-1,4)
    if ((vnorm(V0,Q)*(V0-WR-((V0-WR)@AX)[:,None]*AX)).sum(1)).mean()<0:Q=Q[:,::-1]
    core=lambda P:smin(hand(P),cap(P,WR-AX*.02,FAR+AX*.03,.0315,.0455),.01);C=Grid(core,(-.07,-.10,.03),(.10,.08,.26),.0035);tt=np.repeat(t,n);o=np.full(n*m,.013,F)
    for c,w,v in((.004,.0085,.0022),(.086,.0045,.0040),(-.034,.006,.0024)):o=np.minimum(o,mix(.013,v,np.exp(-((tt-c)/w)**4)))
    return settle(Rp,Q,V0,C,steps=230,inner=6,bend=.11,long=.05,gap=.0016,outer=o,jit=.0014,g=(0,0,0),seed=4,layers=False),Q,n,m
def shell(X,Q,n,m,th): # give a tube of cloth thickness and a rolled rim
    N=vnorm(X,Q);N=norm(N);I=X-N*th;k=n*m;lo=np.arange(n);hi=np.arange(n)+(m-1)*n;r=np.roll(np.arange(n),-1);rim=[]
    f=(Q[0,1]-Q[0,0])%n==1;ed=lambda e,s:np.stack([e,e+k,e[r]+k,e[r]],1) if s else np.stack([e,e[r],e[r]+k,e+k],1)
    return np.concatenate([X,I]),np.concatenate([Q,Q[:,::-1]+k,ed(lo,f),ed(hi,not f)])
if __name__=='__main__':
    PS=[];
    if OPEN:z=np.load('out/gaunt.npz');GX,GQ,gn,gm=z['GX'],z['GQ'],int(z['n']),int(z['m'])
    else:GX,GQ,gn,gm=sleeve_tube()
    G=GX.reshape(gm,gn,3)-WR;ta=G@AX;ra=np.linalg.norm(G-ta[...,None]*AX,axis=2);OPEN or np.savez('out/gaunt.npz',GX=GX,GQ=GQ,n=gn,m=gm,t=ta.mean(1),lo=ta.max(1),r=ra.min(1));print('gauntlet',np.round(ta.mean(1)[::8],3),np.round(ra.min(1)[::8],4));allf=lambda P:np.minimum(glove(P),guard(P))
    V,Q=sculpt(glove,*(((-.052,-.056,-.062),(.066,.084,.114),.00165) if not OPEN else ((-.046,-.066,-.104),(.066,.100,.114),.0021)),4,e=.0007);N=norm(grad(glove,V,.0006));ao,cv=cavity(V,Q,N,((3,.0006),(10,.0014),(30,.003)));ao*=sdfao(allf,V,N,(.005,.012,.025,.05),.85)
    lea=srgb(0x6a4f33);dk=srgb(0x1c1e20);sh=srgb(0x2c3033);x,y,z=V.T;hd=hand(V);sm=seam(V);L=sst(.0008,-.0008,sm)
    g=fbm(V*55,3);g2=fbm(V*180,5);stain=np.clip(.5+g*1.5,0,1);wear=np.clip(cv*1.3+g2*.6-.15,0,1);c=mix(sh*np.ones((len(V),1),F),srgb(0x4a4f52),(wear*.55)[:,None]);c2=mix(lea*(.78+.5*stain)[:,None],srgb(0x9a7c55),(wear*.55)[:,None])*(1-.45*np.clip(-g*1.4+.1,0,1))[:,None]
    PS.append(Part(V,Q,c,np.clip(.74-.16*wear*L+g2*.18,.45,.95),0,(1-L)*.6,.35+.65*L,ao,N,col2=c2,pan=sm))
    V,Q=sculpt(guard,(.036,-.05,-.02),(.07,.075,.05),.0014,3,e=.0006);N=norm(grad(guard,V,.0006));PS.append(Part(V,Q,srgb(0x17191b),.5,0,0,.35,sdfao(allf,V,N,(.004,.01,.02),.7),N))
    V,Q=shell(GX,GQ,gn,gm,.0016);N=vnorm(V,Q);ao,cv=cavity(V,Q,N,((3,.0010),(10,.0024),(30,.005)));gg=fbm(V*50,13);PS.append(Part(V,Q,mix(srgb(0x23272a),srgb(0x3b4144),np.clip(gg+.35+cv*.4,0,1)[:,None]),.8,0,1.,0,ao,N))
    # cinch straps with buckles and pull tabs
    ax=AX;u=UU
    def ring(t,w,th):
        G=GX.reshape(gm,gn,3);tt=np.linspace(-.034,.108,gm);c=G[int(np.argmin(abs(tt-t)))];ce=c.mean(0);d=c-ce;r=np.linalg.norm(d,axis=1);d=d/r[:,None];r=np.convolve(np.r_[r[-4:],r,r[:4]],np.ones(9)/9,'valid');return ribbon(ce+d*(r+.0012)[:,None],d,w,th,True),ce,r.mean()
    for t,w in((.004,.016),(.086,.007)):
        (V,Q),ce,rr=ring(t,w,.0013);PS.append(Part(V,Q,srgb(0x101214),.7,0,.8,0,.9))
        if t<.01:b=ce+A(1,0,0)*(rr+.0035)
    bf=lambda P:np.maximum(box(P,b,(.0032,.013,.0105),.002),-np.minimum(box(P,b+A(0,.0055,0),(.01,.0028,.0078),.001),box(P,b-A(0,.0055,0),(.01,.0028,.0078),.001)));V,Q=sculpt(bf,b-.02,b+.02,.0012,2,e=.0005);PS.append(Part(V,Q,srgb(0x0d0e0f),.42,0,0,0,.95,norm(grad(bf,V,.0005))))
    p=join(PS);z=p.V[:,2];t=(p.V-WR)@AX;W=np.zeros((len(z),2),F);W[:,1]=sst(-.02,.085,t);W[:,0]=1-W[:,1];p.W=W;save('open' if OPEN else 'glove',p)
    if OPEN:render(p,'out/o1.png',(-1,.35,.25),(.01,0,.03),scale=.30,w=700,h=700);render(p,'out/o2.png',(1,.4,-.5),(.01,0,.03),scale=.30,w=700,h=700);raise SystemExit
    render(p,'out/g1.png',(1,.4,.5),(.01,0,.05),scale=.27,w=800,h=800);render(p,'out/g2.png',(-1,.35,.25),(.01,0,.05),scale=.27,w=800,h=800);render(p,'out/g3.png',(.35,.5,1),(.01,0,.05),scale=.27,w=800,h=800);render(join([p,load('tool')]),'out/g4.png',(.55,.55,-.9),(.0,0.02,.03),scale=.27,w=800,h=800)
