"""Jacket and trousers in both poses, plus harness and pack straps that ride on them. Written as pattern-pose skin with a second fold shape."""
from cloth import *
from gear import screw_,draw_,biner
# A garment point is skinned from the flat pattern, and its folds are added in the blended rotation there. Rotation only: a half-chest, half-arm point never blows up when the arm goes overhead.
def orth(M): x=norm(M[:,:,0]);y=M[:,:,1];y=norm(y-x*(x*y).sum(1,keepdims=True));return np.stack([x,y,np.cross(x,y)],2)
def frames(W,p): M=np.tensordot(W,bonemats(p),1).astype(np.float64);return M[:,:,:3],M[:,:,3],orth(M[:,:,:3])
def unskin(X,N,W,p,V): M,t,R=frames(W,p);return np.einsum('nji,nj->ni',R,X-(np.einsum('nij,nj->ni',M,V)+t)).astype(F),norm(np.einsum('nji,nj->ni',R,N)).astype(F)
def wear(V,D,W,p): M,t,R=frames(W,p);return (np.einsum('nij,nj->ni',M,V)+t+np.einsum('nij,nj->ni',R,D)).astype(F)
class Cl: # one garment
    def __init__(s,kind):
        s.kind=kind
        a,b=np.load(f'out/{kind}A.npz'),np.load(f'out/{kind}B.npz');assert (a['Q']==b['Q']).all();s.V,s.Q=a['V'],a['Q'];s.W=weights(s.V,kind);s.X=[a['X'],b['X']]
        s.X=[x+.35*(Lap(edges(s.Q),len(x))(x)-x) for x in s.X];kind=='jacket' and s.mend();s.N=[vnorm(x,s.Q) for x in s.X]
    def mend(s): # cloth that was squeezed through the body in the bent pose goes back to the outstretched shape there, eased into its surroundings
        N=np.zeros_like(s.V);D=[unskin(s.X[m],N+1,s.W,POSES[m],s.V)[0] for m in(0,1)];d=np.linalg.norm(D[1]-D[0],axis=1);free=s.W[:,2:6].sum(1)<.25
        E=edges(s.Q);l=[np.linalg.norm(x[E[:,0]]-x[E[:,1]],axis=1) for x in s.X];st=np.zeros(len(s.V),F);r=(l[1]>.0125)&(l[1]>1.6*l[0]);st[E[r].ravel()]=1
        bad=((d>.075)|(st>0))&free;b=bad.astype(F)[:,None]
        for _ in range(5):b=np.minimum(smooth(b,s.Q,4)*1.7,1)
        b=np.where(b<.04,0,b);T_=wear(s.V,D[0],s.W,POSES[1]);X=s.X[1]+(T_-s.X[1])*b;L=Lap(E,len(X));k=np.clip(b*1.3,0,1)*.6
        for _ in range(12):X=X+k*(L(X)-X)
        s.X[1]=X.astype(F);l2=np.linalg.norm(X[E[:,0]]-X[E[:,1]],axis=1);print(s.kind,'mended',int(bad.sum()),'longest edge mm',round(float(l[1].max()*1000)),'->',round(float(l2.max()*1000)))
    def ride(s,pts,lift,closed=False,it=6,step=.009):
        ok=np.where(s.W[:,2:6].sum(1)<.12)[0];j=ok[nearest(np.asarray(pts,F),s.V[ok])];out=[]
        for X,N in zip(s.X,s.N):
            q=X[j].copy();n=N[j].copy()
            for _ in range(it):
                for v in(q,n):
                    w=(np.roll(v,1,0)+np.roll(v,-1,0))/2
                    if closed:v+=.6*(w-v)
                    else:v[1:-1]+=.6*(w-v)[1:-1]
            n=norm(n);k=nearest(q,X);cl=np.maximum(((X[k]-q)*n).sum(1),0);
            for _ in range(3):cl=np.maximum(cl,(np.roll(cl,1)+np.roll(cl,-1))/2) if closed else cl
            out.append((q+n*(cl+lift)[:,None],n))
        w=s.W[j].copy()
        for _ in range(it):
            u=(np.roll(w,1,0)+np.roll(w,-1,0))/2
            if closed:w+=.6*(u-w)
            else:w[1:-1]+=.6*(u-w)[1:-1]
        return out,w
class Suit:
    def __init__(s): s.P=[];s.A=[];s.B=[];s.S=[];s.G=[];s.D=[]
    def add(s,XA,XB,Q,W,side,col,rough,metal=0.,cloth=0.,hide=0.,ao=None,col2=None,pan=None,V=None):
        if V is None:M,t,_=frames(W,POSES[0]);V=np.einsum('nij,nj->ni',np.linalg.inv(M),XA-t).astype(F)
        a=unskin(XA,vnorm(XA,Q),W,POSES[0],V);b=unskin(XB,vnorm(XB,Q),W,POSES[1],V);s.D.append(a[0]);s.P.append(Part(V,Q,col,rough,metal,cloth,hide,ao,a[1],W,col2,pan));s.B.append(b);s.A.append((XA,XB));sd=np.broadcast_to(np.asarray(side,F),(len(XA),2));s.S.append(sd);s.G.append(False)
    def band(s,r,w,reg,width,th,col,closed=False,cols=5,rough=.75,metal=0,cloth=.9,ws=None,ao=.92):
        V=[ribbon(p,n,width,th,closed,cols,ws) for p,n in r];m=len(V[0][0])//len(r[0][0]);W=np.repeat(w,m,0);x=np.repeat(r[0][0][:,0],m);sd=np.stack([np.full(len(x),reg,F),sst(-.06,.06,x)],1);s.add(V[0][0],V[1][0],V[0][1],W,sd,srgb(col),rough,metal,cloth,0,ao)
    def cord(s,ps,w,reg,rad,col,rough=.6,metal=0,cloth=.6,sides=8,closed=False):
        V=[tube(p,rad,sides,closed) for p in ps];n=len(ps[0]);W=np.repeat(w,sides,0);W=W if closed else np.r_[W,w[[0,-1]]];x=np.r_[np.repeat(ps[0][:,0],sides),() if closed else ps[0][[0,-1],0]];s.add(V[0][0],V[1][0],V[0][1],W,np.stack([np.full(len(x),reg,F),sst(-.06,.06,x)],1),srgb(col),rough,metal,cloth,0,.92)
    def rigid(s,part,Rt,w,reg): # hang a hard part from a point in each pose
        X=[part.V@R.T+t for R,t in Rt];n=len(part.V);W=np.tile(w,(n,1));s.add(X[0],X[1],part.Q,W,np.tile([reg,float(Rt[0][1][0]>0)],(n,1)),part.col,0,0,0,0,part.ao);s.G[-1]=True;s.P[-1].srf=part.srf.copy();s.P[-1].col2=part.col2.copy();s.P[-1].pan=part.pan.copy()
def share(p,g,sd): # which limb's fold shape a point follows: hem, belt and seat all go with the legs, and left melts into right across the whole back
    V=np.tile(p.V.mean(0),(len(p.V),1)) if g else p.V;k=sd[:,0] if not g else np.zeros(len(V),F);w=mix(.040,.18,sst(-.27,-.16,V[:,1]));return np.stack([np.maximum(k,sst(.08,-.05,V[:,1])*(np.abs(V[:,0])<.24)),sst(-1,1,V[:,0]/w)],1).astype(F)
def blend(p,DA,DB,sd,f): r,s=sd.T;w=mix(mix(f[0],f[1],s),mix(f[2],f[3],s),r)[:,None];return DA+(DB-DA)*w
def dye(X,Q,c,seed): ao,cv=cavity(X,Q,None,((3,.0018),(10,.0045),(34,.010)));g=fbm(X*26,seed);g2=fbm(X*90,seed+3);return ao,c*(1-.32*np.clip(-g*1.5+.05,0,1)+.26*np.clip(cv*.8+g2*.35-.12,0,1))[:,None]
def armpan(V,W): # darker panel under the arm and down the side
    side=.150-np.abs(V[:,0])-.10*np.clip(V[:,1]-.12,0,1)+.02*sst(-.05,-.2,V[:,1]);d=side.copy()
    for i in(0,1):
        a,e,w,h=REST.J['arm',i];u=norm(e-a);dn=norm(A(0,-1,0)+u*u[1]);q=V-a-((V-a)@u)[:,None]*u;k=sst(.25,.6,W[:,2+2*i]+W[:,3+2*i])*sst(.10,.16,np.abs(V[:,0]));d=mix(d,.018-q@dn,k)
    return d
def racked(): # light version of the screw for the gear loops
    z=np.linspace(-.079,.076,64);r=.0088+np.where(z<.02,.0024*np.abs(((z/.0066)%1)*2-1),0);V,Q=tube(np.stack([0*z,0*z,z],1),r,9);return join([Part(V,Q,srgb(0xb9bfc3),.24,1.)]+[h_ for h_ in HANG])
if __name__=='__main__':
    J,T=Cl('jacket'),Cl('pants')
    for m in(0,1): # hem of the jacket lies over the trousers
        X=J.X[m];h=np.where(J.V[:,1]<-.125)[0]
        for it in range(5):
            tn=smooth(T.N[m],T.Q,3);k=nearest(X[h],T.X[m]);d=((X[h]-T.X[m][k])*tn[k]).sum(1);far=np.linalg.norm(X[h]-T.X[m][k],axis=1);push=np.where(far<.06,np.maximum(.0070-d,0),0);D=np.zeros_like(X);D[h]=tn[k]*push[:,None];D=np.where(np.abs(D)>0,D,smooth(D,J.Q,2));X=X+D
        J.X[m]=X;J.N[m]=vnorm(X,J.Q)
    # trousers under the jacket are never seen: draw them in so no bent hip can push through
    hem=[l for l in border(J.Q) if J.V[l][:,1].mean()<-.12];hem=np.concatenate(hem);amt=[]
    for m in(0,1):
        k=nearest(T.X[m],J.X[m]);v=T.X[m]-J.X[m][k];ins=(np.linalg.norm(v,axis=1)<.06)&((v*J.N[m][k]).sum(1)<.004);dh=np.linalg.norm(T.X[m]-J.X[m][hem][nearest(T.X[m],J.X[m][hem])],axis=1);amt.append(np.where(ins&~np.isin(k,hem),sst(.004,.024,dh),0))
    am=np.minimum(*amt)
    for _ in range(4):am=np.minimum(smooth(am[:,None],T.Q,2)[:,0]*1.05,1)
    for m in(0,1):T.X[m]=T.X[m]-smooth(T.N[m],T.Q,3)*(am*.030)[:,None];T.N[m]=vnorm(T.X[m],T.Q)
    # the slack between the legs is held up by the harness: take the point out of it
    cz=np.exp(-((T.V[:,0]/.085)**2+((T.V[:,1]+.325)/.075)**2)**1.5)[:,None]
    for m in(0,1):
        X0=T.X[m];Y0=smooth(X0,T.Q,60);T.X[m]=X0+(Y0-X0)*cz*(.6,.95)[m];T.N[m]=vnorm(T.X[m],T.Q)
    print('tucked',int((am>.1).sum()))
    S=Suit();red=srgb(0xb0381c);dk=srgb(0x2a2d31)
    for G,kind in((J,0),(T,1)):
        ao,c=dye(G.X[0],G.Q,red if kind==0 else srgb(0x2b2f34),3+kind);ao2,_=dye(G.X[1],G.Q,red,3);ao=(ao+ao2)/2
        # occlusion from the body and the pack resting on it
        V=G.V;reg=np.stack([np.full(len(V),kind,F),sst(-.06,.06,V[:,0])],1);sh=(c.mean(1)/(red if kind==0 else srgb(0x2b2f34)).mean())[:,None]
        if kind==0:pan=armpan(V,G.W);S.add(G.X[0],G.X[1],G.Q,G.W,reg,c,.70,0,1.,0,ao*(1-.45*sst(.10,.13,V[:,2])*sst(-.13,-.08,V[:,1])*sst(.36,.32,V[:,1])),dk*sh,pan,V)
        else:
            pan=np.full(len(V),9.,F)
            for i in(0,1):a,e,w,h=REST.J['leg',i];u=norm(e-a);t=(V-a)@u;m=V[:,0]*(-1,1)[i]>0;fr=V[:,2]-(a+t[:,None]*u)[:,2];pan=np.where(m,np.maximum(np.abs(t-T1)-.115,fr+.022),pan)
            pan=np.minimum(pan,np.maximum(np.maximum(V[:,1]+.17,-V[:,1]-.40),.045-V[:,2]+.25*np.maximum(-V[:,1]-.3,0)));S.add(G.X[0],G.X[1],G.Q,G.W,reg,c,.74,0,1.,0,ao,srgb(0x131517)*sh,pan,V)
        for l in border(G.Q):
            if len(l)>40 and G.V[l][:,1].mean()>-.5:
                l=l[::2] if len(l)%2==0 else l[:-1:2];S.cord([X[l]-n[l]*.001 for X,n in zip(G.X,G.N)],G.W[l],kind,.0026,0xa03218 if kind==0 else 0x17191b,.8,0,1.,7,True)
    a=np.linspace(0,2*np.pi,120,endpoint=False);circ=lambda y,sl,rx,rz:np.stack([np.sin(a)*rx,y+sl*np.cos(a)*rz,np.cos(a)*rz],1)
    # harness: padded belt, webbing, leg loops, risers, tie-in loop
    r,w=J.ride(circ(-.115,.10,.165,.135),.0038,True,10);S.band(r,w,0,.050,.0052,0x23272b,True,9);r2=[(p+n*.0052,n) for p,n in r];S.band(r2,w,0,.0245,.0013,0xb84a18,True);belt=r2
    zf=lambda P:P[:,2]
    for i,sd in enumerate((-1,1)):
        A0,e,ww,h=REST.J['leg',i];u=norm(e-A0);x=norm(np.cross(u,A(0,0,1)));z=np.cross(x,u);pts=A0+u*.075+np.cos(a)[:,None]*x*.105+np.sin(a)[:,None]*z*.105;pts=pts+u*((pts[:,0]-A0[0])*sd*-.42)[:,None];q,w1=T.ride(pts[::2],.0036,True,8);S.band(q,w1,1,.040,.0048,0x23272b,True,9);S.band([(p+n*.0048,n) for p,n in q],w1,1,.019,.0012,0xb84a18,True)
        # riser from the belt to the loop, front and back
        for ang,ph in((np.pi,0),(.35*sd,1)):
            k=int(((ang%(2*np.pi))/(2*np.pi))*120)%120;kb=k if ph else (k+sd*-5)%120;ends=[]
            for m in(0,1):
                b0=belt[m][0][kb];L=q[m][0];g=L[np.argmin(np.linalg.norm(L-(b0+A(sd*.03,-.13,0)),axis=1))];md=(b0+g)/2;nn=norm(belt[m][1][kb]);t=np.linspace(0,1,14)[:,None];pp=b0*(1-t)+g*t+nn*(np.sin(t*np.pi)*.012+.002);ends.append((pp.astype(F),np.tile(nn,(14,1))))
            wt=np.linspace(0,1,14)[:,None];wj=np.argmin(np.linalg.norm(q[0][0]-ends[0][0][-1],axis=1));S.band(ends,(w[kb]*(1-wt)+w1[wj]*wt).astype(F),1,.016,.0016,0x17191c)
    f0=int(.5*120);lp=[]
    for m in(0,1):b=belt[m][0][f0];n=belt[m][1][f0];lp.append(spline([b+A(0,.012,0),b+n*.030+A(0,-.004,0),b+n*.034+A(0,-.050,0),b+n*.012+A(0,-.082,0),b+n*.004+A(0,-.04,0)],24,True).astype(F))
    pw=np.zeros(10,F);pw[0]=1;S.band([(p,norm(p-p.mean(0))) for p in lp],np.tile(pw,(24,1)),0,.017,.0024,0xb84a18,True)
    # gear loops and the rack
    HANG=screw_(1.9,True);scr=racked();dr=draw_();cb=biner(0x2b2f33);rs=np.random.RandomState(5)
    for sd in(-1,1):
        for ang,sp in((1.05,.34),(1.95,.36)):
            c=[];K=[int((((an*sd)%(2*np.pi))/(2*np.pi))*120)%120 for an in np.linspace(ang-sp,ang+sp,22)]
            for m in(0,1):t=np.linspace(-1,1,22);p=belt[m][0][K]+belt[m][1][K]*(.006+.034*(1-t**2))[:,None]+A(0,-.012,0)-A(0,1,0)*(.050*(1-np.abs(t)**2.2))[:,None];c.append(p.astype(F))
            S.cord(c,w[K]*.0+pw,0,.0036,0x1a1d20 if sd*ang<0 else 0x1a1d20,.5,0,.4)
            for j in range(5):
                k=3+j*4;yaw=rs.uniform(-.35,.35);tilt=rs.uniform(-.09,.09);out_=norm(belt[0][1][K[k]]*A(1,0,1));th=np.arctan2(out_[0],out_[2]);R=rot('y',th+np.pi/2+yaw)@rot('z',tilt);R=R.astype(F)
                if ang<1.5: # screws hang in the front loop, on a clip
                    pt=lambda m:c[m][k]+A(0,-.004,0);S.rigid(cb,[(R,pt(m)+R@A(0,-.040,0)) for m in(0,1)],pw,0);R2=(rot('y',th+yaw*.6+j*.2)@rot('x',-np.pi/2+tilt)).astype(F);S.rigid(scr,[(R2,pt(m)+A(0,-.088,0)-R2@A(0,-.036,.081)) for m in(0,1)],pw,0) if j%2==0 or j==1 else None
                elif j%2==0:pt=lambda m:c[m][k]+A(0,.002,0);S.rigid(dr,[(R,pt(m)) for m in(0,1)],pw,0)
    # shoulder straps, sternum strap and hip fins of the pack
    for sd in(-1,1):
        P_=spline([(sd*.072,.330,.112),(sd*.086,.368,.045),(sd*.096,.352,-.025),(sd*.103,.290,-.085),(sd*.108,.200,-.118),(sd*.122,.110,-.115),(sd*.146,.035,-.070),(sd*.162,.000,.020),(sd*.150,-.02,.115)],64);r,w1=J.ride(P_,.0034,False,10);t=np.linspace(0,1,64);wd=mix(1.,.36,sst(.50,.60,t));S.band(r,w1,0,.056,.0075,0x202427,False,9,ws=wd);r3=[(p+n*.0078,n) for p,n in r];S.band([(p[6:],n[6:]) for p,n in r3],w1[6:],0,.0195,.0013,0x0f1113)
        for tt in(.16,.30,.44):k=int(tt*64);S.band([(p[k:k+3]+n[k:k+3]*.0012,n[k:k+3]) for p,n in r3],w1[k:k+3],0,.026,.0008,0xb84a18)
        k=int(.55*64);b=[r3[m][0][k] for m in(0,1)];lad=lambda P:np.maximum(box(P,(0,0,0),(.014,.013,.0036),.0022),-np.minimum(box(P,(0,.0055,0),(.0095,.0022,.02),.001),box(P,(0,-.0055,0),(.0095,.0022,.02),.001)));V,Q=sculpt(lad,(-.018,-.018,-.008),(.018,.018,.008),.0022,2,e=.001);lp_=Part(V,Q,srgb(0x0e1011),.4,0,0,.1,.95,norm(grad(lad,V,.001)));Rt=[]
        for m in(0,1):n=r3[m][1][k];d=norm(r3[m][0][k+1]-r3[m][0][k-1]);y=norm(d-n*(d@n));Rt.append((np.stack([np.cross(y,n),y,n],1),b[m]+n*.003))
        S.rigid(lp_,Rt,w1[k],0)
    r,w1=J.ride(spline([(-.106,.215,-.115),(-.05,.215,-.135),(0,.215,-.14),(.05,.215,-.135),(.106,.215,-.115)],26),.008,False,12);S.band(r,w1,0,.017,.0013,0x121416)
    # front zip
    r,w1=J.ride(spline([(0,.435,-.075),(0,.36,-.09),(0,.2,-.14),(0,.05,-.14),(0,-.08,-.13)],70),.0008,False,4);S.band(r,w1,0,.015,.0009,0x141618);S.band([(p+n*.0009,n) for p,n in r],w1,0,.0052,.0013,0x4c5256,rough=.4,metal=.6,cloth=.2)
    p=join(S.P);DA=np.concatenate(S.D);XB=np.concatenate([b[0] for b in S.B]);NB=np.concatenate([b[1] for b in S.B]);side=np.concatenate([share(q,g,b) for q,g,b in zip(S.P,S.G,S.S)]);np.savez('out/suit_b.npz',DA=DA,XB=XB,NB=NB,side=side);save('suit',p)
    import sys
    if len(sys.argv)<2:sys.exit()
    for i,n in enumerate('AB'):
        q=p.copy();X=np.concatenate([a[i] for a in S.A]);q.V=X;q.N=vnorm(X,p.Q)
        render(q,f'out/u{n}1.png',(-1,.35,1),(0,-.15,-.05),scale=.62,w=800,h=800);render(q,f'out/u{n}2.png',(1,.3,-.9),(0,-.12,-.05),scale=.62,w=800,h=800)
