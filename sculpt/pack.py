"""Alpine rucksack stuffed full: fabric shell simulated over its load, straps, buckles, rope coil. Chest space, back panel at z=.115."""
from kit import *
from cloth import settle,carry
from gear import lap,sheath
def load_(P):
    x,y,z=P.T;t=np.clip((y+.13)/.48,0,1);w=.112+.030*t;zz=(z-.205)/(1-.0*t);s=np.stack([x/w*.135,y,z],1);d=box(s,(0,.115,.202),(.135,.238,.078),.052);d=d-.013*vn(P*13,3)-.006*vn(P*27,8);return smin(d,ell(P,(0,.08,.27),(.085,.11,.032)),.03)
def lidl(P): return box(P,(0,.402,.190),(.122,.036,.090),.032)-.012*vn(P*14,5)-.018*(1-np.clip(np.abs(P[:,0])/.12,0,1)**2)*sst(.38,.42,P[:,1])
def sim(core,pat,lo,hi,hs,st,held,lens,seed):
    X=None;C=Grid(core,np.array(lo)-.02,np.array(hi)+.02,.005)
    for h,s in zip(hs,st):
        V,Q=sculpt(pat,lo,hi,h,3);X0=V if X is None else V+carry(X[0],X[1],V);S=settle(V,Q,X0,C,lens,steps=s,inner=6,bend=.18,long=.10,gap=.0015,outer=held(V),jit=.0018 if X is None else .0005,g=(0,-.00003,0),seed=seed,say=f'pack {h}');X=(V,S-V)
    return V,Q,S
CS=[(.225,.10),(.035,.10)] # side compression straps: height, slope
def held(V):
    o=np.full(len(V),.028,F);side=sst(.07,.10,np.abs(V[:,0]))
    for y,k in CS:o=np.minimum(o,mix(.028,.002,np.exp(-((V[:,1]-y-(V[:,2]-.2)*k)/.011)**4)*side))
    top=np.exp(-((V[:,1]-.338)/.010)**4);o=np.minimum(o,mix(.028,.004,top));return np.minimum(o,mix(.028,.004,sst(.140,.128,V[:,2])))
if __name__=='__main__':
    PS=[];main=srgb(0x46513f);blk=srgb(0x191c1e)
    V,Q,S=sim(load_,lambda P:load_(P)-.0055,(-.17,-.15,.10),(.17,.38,.32),(.011,.0070,.0052),(190,60,24),held,lambda m,d:1+.075*np.abs(d[:,1])+.03,3)
    def cl(V,Q,S,c,seed):N=vnorm(S,Q);ao,cv=cavity(S,Q,N,((3,.0018),(10,.0045),(30,.009)));g=fbm(S*30,seed);return N,ao,c*(1-.35*np.clip(-g*1.4,0,1)+.35*np.clip(cv*.7+g*.4-.15,0,1))[:,None]
    N,ao,c=cl(V,Q,S,main,5);x,y,z=V.T;pan=np.minimum(y+.045+.05*np.abs(x)/.14,z-.140);pan=np.where(np.abs(pan)<np.abs(np.abs(x)-.088)+.0,pan,np.where(z>.2,np.sign(pan)*np.minimum(np.abs(pan),np.abs(np.abs(x)-.088)),pan));PS.append(Part(S,Q,c,.80,0,1.,0,ao,N,col2=c*.0+blk*(c.mean(1)/main.mean())[:,None],pan=pan));B=(V,Q,S,N)
    V,Q,S=sim(lidl,lambda P:lidl(P)-.005,(-.15,.34,.07),(.15,.47,.31),(.010,.0068,.0054),(150,50,20),lambda V:mix(.022,.003,sst(.378,.368,V[:,1])),lambda m,d:1+.07*np.abs(d[:,0])+.04,9)
    N,ao,c=cl(V,Q,S,main,9);PS.append(Part(S,Q,c,.80,0,1.,0,ao,N,col2=c*.0+blk*(c.mean(1)/main.mean())[:,None],pan=V[:,1]-.378));LD=(V,Q,S,N)
    add=lambda VQ,c,r=.75,m=0,cl=.9,ao=.92:PS.append(Part(VQ[0],VQ[1],srgb(c),r,m,cl,0,ao))
    def ride(G,pts,n,lift,it=5):
        p=spline(pts,n);j=nearest(p,G[2]);q=G[2][j].copy();nn=G[3][j].copy();d=norm(p-A(0,.12,.2))
        for _ in range(it):q[1:-1]=q[1:-1]*.5+.25*(q[2:]+q[:-2]);nn[1:-1]=norm(nn[1:-1]+nn[2:]+nn[:-2])
        q=resample(q,.008);k=nearest(q,G[2]);nn=norm(smoothp(G[3][k]));cl=((G[2][k]-q)*nn).sum(1);return (q+nn*(np.maximum(cl,0)+lift)[:,None]).astype(F),nn
    def smoothp(g,it=6):
        for _ in range(it):g[1:-1]=(g[:-2]+2*g[1:-1]+g[2:])/4
        return g
    def buckle(b,n,u,s=1.):
        n=norm(n);u=norm(u-n*(u@n));w=np.cross(u,n);R=np.stack([w,u,n],1);f=lambda P:(lambda q:np.minimum(smax(box(q,(0,0,.002),(.0135*s,.017*s,.0042),.0028),-box(q,(0,-.0095*s,.002),(.0088*s,.0026*s,.02),.001),.001),box(q,(0,.004*s,.0055),(.0075*s,.0075*s,.0035),.002)))((P-b)@R)
        V,Q=sculpt(f,b-.03,b+.03,.0022,2,e=.001);PS.append(Part(V,Q,srgb(0x0f1112),.38,0,0,.15,.92,norm(grad(f,V,.0009))))
    for s in(-1,1):
        for y,k in CS:p,n=ride(B,[(s*.10,y-.008,.125),(s*.147,y,.17),(s*.147,y+.005,.225),(s*.105,y+.009,.275)],16,.0016);add(ribbon(p,n,.018,.0013),0x121416);m=len(p)//2;buckle(p[m]+n[m]*.002,n[m],p[m+1]-p[m-1],.8)
        # lid straps down the front, with loose ends
        p,n=ride(LD,[(s*.066,.415,.262),(s*.066,.392,.284),(s*.066,.372,.284)],6,.0016,2);p2,n2=ride(B,[(s*.066,.315,.272),(s*.066,.24,.285),(s*.066,.13,.297),(s*.066,.04,.292)],18,.0018);p=np.concatenate([p,p2]);n=np.concatenate([n,n2]);p=resample(p,.009);n=norm(smoothp(np.stack([np.interp(np.linspace(0,1,len(p)),np.linspace(0,1,len(n)),n[:,i]) for i in range(3)],1),10));add(ribbon(p,n,.0195,.0014),0x121416);k=int(len(p)*.45);buckle(p[k]+n[k]*.002,n[k],A(0,1,0),1.05)
        e=p[k+3];t=np.linspace(0,1,12);tl=np.stack([e[0]+s*.010*t+.004*np.sin(t*7),e[1]-.11*t,e[2]+.006+.006*np.sin(t*5)],1).astype(F);add(ribbon(tl,np.tile(A(0,0,1),(12,1)),.0185,.0012),0x17191c)
        # tool loops and picket sleeve at the base
        q=spline([(s*.050,-.070,.284),(s*.050,-.100,.292),(s*.050,-.112,.276),(s*.050,-.098,.262),(s*.050,-.078,.268)],16,True);add(ribbon(q,norm(q-A(s*.05,-.092,.276)),.014,.0014,True),0xc4531c)
    p,n=ride(B,[(0,.300,.280),(0,.2,.300),(0,.1,.305),(0,.0,.290),(0,-.055,.275)],40,.0014);add(ribbon(p,n,.019,.0014),0x131517);L=len(p) # daisy chain with bar tacks
    for i in range(3,L-4,5):
        a,b=p[i],p[i+4];na=n[i+2];t=np.linspace(0,1,8);q=a+(b-a)*t[:,None]+na*(np.sin(t*np.pi)*.0075+.0022)[:,None];add(ribbon(q,np.tile(na,(8,1)),.0165,.0012),0x191c1f);tk=[a+na*.0034,a+na*.0034+norm(b-a)*.003];add(ribbon(tk,[na,na],.0168,.0006),0xb4481a)
    # haul loop and lid zip
    q=spline([(-.028,.352,.118),(-.026,.395,.092),(0,.408,.086),(.026,.395,.092),(.028,.352,.118)],20);add(ribbon(q,norm(q-A(0,.35,.14)),.017,.0022),0x121416)
    p,n=ride(LD,[(-.112,.398,.235),(-.085,.396,.278),(0,.395,.292),(.085,.396,.278),(.112,.398,.235)],44,.0011);add(ribbon(p,n,.011,.0009),0x101214);add(ribbon(p+n*.0009,n,.0038,.0011),0x4a5054,.4,.5)
    # rope, coiled and squashed under the lid
    for i in range(11):
        c=i%3;r=i//3;q=lap(.128+.0085*c-.003*r,.090+.0085*c-.003*r,150,i+1,.349+.0088*r+.002*c)+A(0,0,.197);q=q-0;d=ev(load_,q);q=q+norm(q*A(1,0,1)-A(0,0,.197))*np.maximum(.006-d,0)[:,None]*.6;V,Q=tube(q,.0046,8,True);PS.append(Part(V,Q,sheath(V,8),.78,0,.55,0,.85))
    p=join(PS);save('pack',p);c=(0,.14,.2)
    for i,e in enumerate(((-.7,.35,1),(1,.5,.35),(.2,.9,1))):render(p,f'out/k{i+1}.png',e,c,scale=.72,w=700,h=800)
