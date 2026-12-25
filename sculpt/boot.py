"""Right double boot with a built-in gaiter, and a twelve-point crampon. Origin at the ankle, toes towards -z."""
from kit import *
OUT=spline([(-.012,-.187),(.018,-.180),(.043,-.150),(.053,-.108),(.050,-.064),(.041,-.018),(.038,.030),(.031,.062),(0,.078),(-.031,.062),(-.037,.030),(-.034,-.018),(-.041,-.064),(-.050,-.108),(-.046,-.150),(-.032,-.176)][::1] and [(x,z,0) for x,z in [(-.012,-.187),(.018,-.180),(.043,-.150),(.053,-.108),(.050,-.064),(.041,-.018),(.038,.030),(.031,.062),(0,.078),(-.031,.062),(-.037,.030),(-.034,-.018),(-.041,-.064),(-.050,-.108),(-.046,-.150),(-.032,-.176)]],64,True)[:,:2]
YS=-.105
def last(P,shaft=True):
    d=smin(ell(P,(.001,-.066,-.120),(.050,.040,.066)),cap(P,(.0,-.060,-.125),(0,-.008,-.028),.036,.046),.03);d=smin(d,ell(P,(0,-.055,.026),(.038,.056,.047)),.03);d=smin(d,cap(P,(0,-.02,.0),(0,.03,.004),.050,.0535),.03)
    if shaft:d=smin(d,cap(P,(0,.02,.004),(0,.20,.006),.0535,.0600),.02)
    o=poly2(P[:,0],P[:,2],OUT);d=smin(d,smax(o+.0045,np.abs(P[:,1]+.085)-.017,.008),.022);return smax(smax(d,o+.001,.012),YS+.012-P[:,1],.004)
def rand(P): # rubber rand wrapped over the toe and heel
    x,y,z=P.T;top=-.058+.020*sst(-.10,-.175,z)+.022*sst(.02,.065,z)+.0025*np.sin(z*60);d=last(P,False)-.0030;r=smax(d,y-top,.0022);r=r+.0007*np.exp(-(np.abs((y-top)+.0075)/.0011)**2)+.0004*vn(P*160,3);return r
def sole(P):
    x,y,z=P.T;o=poly2(x,z,OUT)-.0035;mid=smax(o,np.abs(y-(YS+.0065))-.0085,.003);mid=mid+.0007*np.exp(-(np.abs(y-YS-.006)/.0010)**2)
    arch=sst(-.045,-.02,z)*sst(.030,.012,z);lz=(z+.004)/.021;fz=np.abs(lz-np.round(lz))*.021;lug=smax(o+.002,np.abs(y-(YS-.0065))-.0065,.0015);cut=np.minimum(np.maximum(.0036-fz,-9),9);lug=smax(lug,.0032-np.abs(fz-.0)-.0,.001);lug=smax(lug,.0032-np.abs(np.abs(x)-.012),.001);lug=lug+arch*.0075;welt=smax(smax(o-.0035,np.abs(y+.0905)-.0028,.002),-np.minimum(z+.150,9)*0+np.where(z<-.05,z+.140,-(z-.052)),.002);return smin(np.minimum(mid,lug),welt,.002)
def crampon(P):
    x,y,z=P.T;b=YS-.0165;d=np.full(len(P),9.,F);th=.0017
    fr=np.interp(z,[-.20,-.175,-.14,-.10,-.06,-.03],[.020,.027,.040,.045,.040,.030]);hr=np.interp(z,[-.02,.02,.06,.09],[.024,.030,.029,.018])
    ax=np.abs(x-.0015)
    def rail(w,z0,z1): return np.maximum(np.maximum(np.abs(ax-w)-th*1.1,np.abs(y-b)-.0075),np.maximum(z0-z,z-z1))
    d=np.minimum(d,rail(fr,-.186,-.045));d=np.minimum(d,rail(hr,.000,.075))
    for z0,w,l in((-.150,.040,.007),(-.085,.044,.008),(-.050,.036,.007),(.006,.028,.007),(.070,.026,.007)):d=np.minimum(d,box(P,(.0015,b+.006,z0),(w,.0015,l),.0012))
    d=np.minimum(d,smax(box(P,(.001,b+.0065,-.022),(.0085,.0014,.050),.001),-box(P,(.001,b+.0065,-.022),(.0028,.01,.036),.002),.0008)) # slotted linking bar
    def spike(cx,cz,h,w,lean=0,fz=0): # tapering plate, sharp at the bottom
        t=np.clip((b-y)/h,0,1.0);cz2=cz+fz*t*h;cx2=cx+np.sign(cx)*lean*t*h;return np.maximum(np.maximum(np.abs(x-.0015-cx2)-th*(1-.25*t),np.abs(z-cz2)-w*(1-t)**.8-.0005),np.maximum(b-h-y,y-b-.004))
    for s in(-1,1):
        for cz,h,w,ln,fz,cx in((-.168,.030,.0095,.12,-.75,.0285),(-.128,.031,.0100,.15,-.22,.0425),(-.092,.030,.0100,.10,.0,.0452),(-.055,.028,.0090,.05,.12,.0385),(.012,.028,.0090,.05,-.10,.0290),(.062,.030,.0095,.10,.15,.0275)):d=np.minimum(d,spike(s*cx,cz,h,w,ln,fz)*.8)
        fp=poly2(z,y,[(-.150,b+.006),(-.186,b+.0065),(-.212,b+.001),(-.2305,b-.0155),(-.2335,b-.0195),(-.226,b-.0165),(-.208,b-.0095),(-.186,b-.0075),(-.150,b-.0075)]);d=np.minimum(d,np.maximum(fp,np.abs(x-.0015-s*.0165)-.0019))
    return d
def lever(P): # heel lever, stop post and front bail
    d=box(P,(0,-.045,.0935),(.011,.034,.0035),.003,rot('x',-.10));d=smax(d,-box(P,(0,-.030,.0935),(.0055,.012,.02),.003),.001);d=smin(d,box(P,(0,-.088,.090),(.016,.006,.0045),.002),.003);return d
if __name__=='__main__':
    from cloth import settle,border
    PS=[]
    # gaiter: cloth with spare length, held at the rand and cinched at the top
    TOP=lambda z:-.058+.020*sst(-.10,-.175,z)+.022*sst(.02,.065,z)
    pat=lambda P:last(P)-mix(.0008,.0038,sst(-.001,.008,P[:,1]-TOP(P[:,2])))
    X=None
    for h,st in((.0085,190),(.0055,70),(.0036,26)):
        V,Q=sculpt(pat,(-.075,-.10,-.20),(.075,.24,.10),h,3);x,y,z=V.T;top=-.058+.020*sst(-.10,-.175,z)+.022*sst(.02,.065,z);V,Q=keep(V,Q,(y>top-.010)&(y<.168));V,Q=clean(V,Q)
        for l in border(Q):
            if V[l][:,1].mean()>.1:V[l,1]=.168
        y=V[:,1];pin=sst(.012,.002,y-(-.058+.020*sst(-.10,-.175,V[:,2])+.022*sst(.02,.065,V[:,2])));o=np.full(len(V),.021,F);o=np.minimum(o,mix(.021,.0035,np.exp(-((y-.156)/.007)**4)));o=np.minimum(o,mix(.021,.0045,np.exp(-((y-.012-V[:,2]*-.42)/.0075)**4)));o=np.minimum(o,mix(.021,.006,sst(-.02,-.05,V[:,2])))
        C=Grid(last,(-.10,-.13,-.23),(.10,.25,.13),.004);X0=V if X is None else V+carry_(X[0],X[1],V) if False else V
        if X is not None:
            from cloth import carry;X0=V+carry(X[0],X[1],V)
        S=settle(V,Q,X0,C,lambda m,d:1+.24*np.abs(d[:,1])*sst(-.03,.015,m[:,1])+.045*sst(-.05,-.01,m[:,1])+.02,steps=st,inner=6,bend=.13,long=.07,gap=np.where(V[:,1]<TOP(V[:,2])+.002,.0008,.002),outer=o,pin=pin,jit=.0014 if X is None else .0004,g=(0,0,0),seed=7,say=f'gaiter {h}');X=(V,S-V)
    N=vnorm(S,Q);ao,cv=cavity(S,Q,N,((3,.0014),(10,.0034),(30,.007)));GV=V;g=fbm(S*45,3);x,y,z=V.T;org=srgb(0xb4501c);blk=srgb(0x202427);pan=np.maximum(y-.014+z*.42,z+.012);sh=(1-.35*np.clip(-g*1.5+.05,0,1))[:,None];ww=(np.clip(cv*.9+g*.4-.2,0,1)*.6)[:,None];f_=lambda c:mix(c*sh,c*sh*1.35+.03,ww);PS.append(Part(S,Q,f_(blk),.78,0,.9,0,ao,N,col2=f_(org),pan=pan));top=S[border(Q)[int(np.argmax([S[l][:,1].mean() for l in border(Q)]))]]
    allf=lambda P:np.minimum.reduce([rand(P),sole(P),crampon(P)])
    for f,lo,hi,h,col,rg,mt,hd in((rand,(-.065,-.11,-.20),(.065,-.02,.09),.0026,0x121314,.72,0,.9),(sole,(-.065,-.125,-.20),(.065,-.08,.09),.0022,0x0e0f10,.8,0,.6),(crampon,(-.055,-.165,-.24),(.058,-.10,.085),.0016,0x8a9094,.40,.95,.1),(lever,(-.02,-.10,.08),(.02,.0,.105),.0016,0xc7891a,.45,.2,.2)):
        V,Q=sculpt(f,np.array(lo)-.003,np.array(hi)+.003,h,3,e=h*.45);N=norm(grad(f,V,h*.45));ao,cv=cavity(V,Q,N,((3,.0007),(10,.0018),(24,.0035)));ao=ao*sdfao(allf,V,N,(.005,.012,.028,.05),.8);g=fbm(V*70,5);b=srgb(col);w=np.clip(cv*1.2+g*.8-.15,0,1)
        if f is crampon:c=mix(b*.55,srgb(0xc3c7c9),np.clip(w*.8+.25+g*.3,0,1)[:,None])
        elif f is rand:c=mix(b,srgb(0x55585a),(w*.35)[:,None])
        else:c=mix(b,b*1.5+.05,(w*.5)[:,None])
        PS.append(Part(V,Q,c,np.clip(rg-w*.1+g*.15,.25,.95),mt,0,hd,ao,N));print(f.__name__,len(V),flush=True)
    add=lambda VQ,c,r=.6,m=0,cl=0,hd=0:PS.append(Part(VQ[0],VQ[1],srgb(c),r,m,cl,hd,.92))
    # wires: toe bail over the welt, heel wire up to the lever
    add(tube(spline([(.043,-.112,-.128),(.045,-.098,-.150),(.036,-.0845,-.174),(.0,-.0825,-.1955),(-.036,-.0845,-.172),(-.043,-.098,-.150),(-.041,-.112,-.128)],44),.0021,8),0xa9aeb1,.35,.95)
    add(tube(spline([(.031,-.112,.040),(.035,-.094,.066),(.024,-.080,.086),(0,-.076,.0935),(-.024,-.080,.086),(-.035,-.094,.066),(-.028,-.112,.040)],40),.0019,8),0xa9aeb1,.35,.95)
    # safety strap: hugs the gaiter round the ankle
    def hug(pts,n,lift): 
        p=spline(pts,n,True)
        for _ in range(14):p=p-norm(grad(last,p.astype(F),.002))*(ev(last,p.astype(F))-lift)[:,None];p=p*.6+.2*(np.roll(p,1,0)+np.roll(p,-1,0))
        return p.astype(F),norm(grad(last,p.astype(F),.002))
    p,nn=hug([(.050,.004,.0),(.032,.018,-.045),(0,.024,-.060),(-.032,.018,-.045),(-.050,.004,.0),(-.036,-.012,.050),(0,-.018,.066),(.036,-.012,.050)],90,.0072);add(ribbon(p,nn,.0165,.0014,True),0x14171a,.75,0,.9)
    k=p[4];bk=lambda P:np.maximum(box(P,k+nn[4]*.003,(.004,.012,.010),.002),-box(P,k+nn[4]*.003,(.012,.0025,.0072),.001));V,Q=sculpt(bk,k-.022,k+.022,.0014,2,e=.0006);PS.append(Part(V,Q,srgb(0xb9bec1),.35,.95,0,0,.95,norm(grad(bk,V,.0006))))
    a=np.linspace(0,2*np.pi,84,endpoint=False);ring=S[np.abs(GV[:,1]-.156)<.006];ce=ring.mean(0);d=np.stack([np.cos(a),0*a,np.sin(a)],1).astype(F);r=np.array([((ring-ce)@q)[(ring-ce)@q>np.linalg.norm(ring-ce,axis=1)*.985].max() for q in d],F);r=np.convolve(np.r_[r[-3:],r,r[:3]],np.ones(7)/7,'valid');add(ribbon(ce+d*(r+.0015)[:,None],d,.0125,.0012,True),0x111315,.75,0,.9)
    add(tube(top[::2] if len(top)%2==0 else top[:-1:2],.0021,7,True),0x1a1d1f,.8,0,.9)
    # zip down the outside
    z_=np.linspace(.150,-.030,46);q=np.stack([np.full(46,.06),z_,-.012-.0*z_],1).astype(F);from cloth import carry
    S2=PS[0].V;j=nearest(q,S2);q=smooth1=S2[j].copy()
    for _ in range(3):q[1:-1]=(q[:-2]+q[1:-1]*2+q[2:])/4
    nz=norm(PS[0].N[j]*A(1,.0,1));add(ribbon(q+nz*.0012,nz,.0125,.0009),0x111315,.7,0,.8);add(ribbon(q+nz*.0022,nz,.0042,.0012),0x3c4144,.45,.6)
    p=join(PS);W=np.zeros((len(p.V),2),F);W[:,1]=sst(.015,.105,p.V[:,1])*(p.V[:,1]>.0);W[:,0]=1-W[:,1];p.W=W;save('boot',p)
    render(p,'out/b1.png',(1,.45,-.7),(0,.0,-.06),scale=.40,w=800,h=800);render(p,'out/b2.png',(1,.2,.55),(0,.0,-.05),scale=.40,w=800,h=800);render(p,'out/b3.png',(-.6,-.5,-1),(0,-.03,-.06),scale=.36,w=800,h=800);render(p,'out/b4.png',(-.3,.7,-1),(0,.0,-.06),scale=.40,w=800,h=800)
