from kit import *
from body import *
def near(X,R,h,far): # vertex pairs that touch in space but are far apart on the pattern
    c=np.floor(X/h).astype(np.int64)+4096;key=(c[:,0]<<26)|(c[:,1]<<13)|c[:,2];o=np.argsort(key,kind='stable');ks=key[o];P=[]
    for dx in(-1,0,1):
        for dy in(-1,0,1):
            for dz in(-1,0,1):
                if (dx,dy,dz)<(0,0,0):continue
                k=((c[:,0]+dx)<<26)|((c[:,1]+dy)<<13)|(c[:,2]+dz);a=np.searchsorted(ks,k);
                for m in range(5):
                    j=np.minimum(a+m,len(ks)-1);ok=ks[j]==k
                    if not ok.any():break
                    i=np.where(ok)[0];q=o[j[ok]];P.append(np.stack([i,q],1))
    P=np.concatenate(P);P=P[P[:,0]!=P[:,1]];d=X[P[:,0]]-X[P[:,1]];r=R[P[:,0]]-R[P[:,1]];return P[(np.einsum('ij,ij->i',d,d)<h*h)&(np.einsum('ij,ij->i',r,r)>far*far)]
def settle(R,Q,X0,coll,lens=None,steps=200,inner=6,bend=.35,long=.25,g=(0,-.00004,0),gap=.003,outer=None,pin=None,seed=1,jit=.0016,fric=.6,squash=.7,layers=True,say='',thick=None):
    """R: pattern positions (rest lengths). X0: start on the posed body. coll(X)->distance,normal. Fabric resists stretch fully, squash partly, bending at two widths."""
    n=len(R);ln=lambda E:np.linalg.norm(R[E[:,1]]-R[E[:,0]],axis=1)*(1 if lens is None else lens((R[E[:,0]]+R[E[:,1]])/2,norm(R[E[:,1]]-R[E[:,0]])))
    E=edges(Q);E1=np.concatenate([E,Q[:,[0,2]],Q[:,[1,3]]])
    def step2(E): # straight-on neighbours two edges away
        eq=np.concatenate([np.stack([np.minimum(Q[:,a],Q[:,b]),np.maximum(Q[:,a],Q[:,b]),np.where(Q[:,a]<Q[:,b],Q[:,c],Q[:,e]),np.where(Q[:,a]<Q[:,b],Q[:,e],Q[:,c])],1) for a,b,c,e in((0,1,3,2),(1,2,0,3),(2,3,1,0),(3,0,2,1))]);o=np.lexsort((eq[:,1],eq[:,0]));eq=eq[o];m=(eq[:-1,0]==eq[1:,0])&(eq[:-1,1]==eq[1:,1]);a=eq[:-1][m];b=eq[1:][m];r=np.concatenate([np.stack([a[:,2],b[:,2]],1),np.stack([a[:,3],b[:,3]],1)]);return r[r[:,0]!=r[:,1]]
    E2=step2(E);so=np.concatenate([E2,E2[:,::-1]]);o=np.argsort(so[:,0],kind='stable');so=so[o];st=np.searchsorted(so[:,0],np.arange(n+1)) # chain E2 twice, straightest continuation
    best=np.full(len(E2),-1);bd=np.full(len(E2),-1.);d0=norm(R[E2[:,1]]-R[E2[:,0]])
    for m in range(4):
        j=st[E2[:,1]]+m;ok=j<st[E2[:,1]+1];q=so[np.minimum(j,len(so)-1),1];c=np.where(ok,(norm(R[q]-R[E2[:,1]]+1e-9)*d0).sum(1),-1);u=c>bd;best=np.where(u,q,best);bd=np.where(u,c,bd)
    E3=np.stack([E2[:,0],best],1)[bd>.8];Es=[(E1,1.),(E2,bend),(E3,long)];LL=[ln(e) for e,_ in Es]
    I=np.concatenate([np.r_[e[:,0],e[:,1]] for e,_ in Es]);J=np.concatenate([np.r_[e[:,1],e[:,0]] for e,_ in Es]);L=np.concatenate([np.r_[l,l] for l in LL]).astype(F);k=np.concatenate([np.full(2*len(e),w) for e,w in Es]).astype(F);cnt=np.bincount(I,k,n).astype(F)[:,None];add=adder(I,n)
    N=vnorm(X0,Q);X=(X0+N*((vn(R*30,seed)+.5*vn(R*70,seed+4))*jit*2)[:,None]).astype(F);Xo=X.copy();g=np.asarray(g,F);k5=k*.5;c17=1.75/cnt;hh=np.median(LL[0]);PR=None
    for s in range(steps):
        dm=.96 if s<steps*.65 else .75;vel=np.clip((X-Xo)*dm,-.0045,.0045);d,G=coll(X);vel=np.where((d<gap*1.6)[:,None],vel*fric,vel);Xo=X.copy();X=X+vel+g
        if layers and s%6==0:PR=near(X,R,hh*1.25,hh*4)
        for it in range(inner):
            d=X[J]-X[I];l=np.sqrt(np.einsum('ij,ij->i',d,d))+1e-7;w=1-L/l;X=X+add(d*(np.where(w>0,w,w*squash)*k5)[:,None])*c17
            if it==inner-1 or it==inner//2-1:
                if layers and len(PR):
                    d=X[PR[:,1]]-X[PR[:,0]];l=np.sqrt(np.einsum('ij,ij->i',d,d))+1e-7;w=np.minimum(l-hh*1.1,0)/l*.4;v=d*w[:,None];X=X+(adder(PR[:,0],n)(v)-adder(PR[:,1],n)(v))/np.maximum(np.bincount(PR.ravel(),minlength=n),1)[:,None]*1.5
                q,G=coll(X);X=X+G*np.maximum(gap-q,0)[:,None]
                if outer is not None:X=X-G*(np.maximum(q-outer,0)*.4)[:,None]
                if pin is not None:X=X+(X0-X)*pin[:,None]
    if say:d,_=coll(X);print(say,n,'verts, stands off',np.round(np.percentile(d,[1,50,99])*1000,1),'mm, touching layers',0 if PR is None else len(PR),flush=True)
    return X.astype(F)
def carry(Rc,Dc,Rf,k=6): # move a coarse result onto a finer pattern
    out=np.empty_like(Rf);v2=(Rc*Rc).sum(1)
    for i in range(0,len(Rf),1024):
        q=Rf[i:i+1024];d=np.maximum(v2+(q*q).sum(1)[:,None]-2*q@Rc.T,1e-9);j=np.argpartition(d,k,1)[:,:k];w=1/np.take_along_axis(d,j,1)**1.5;out[i:i+1024]=(Dc[j]*(w/w.sum(1,keepdims=True))[...,None]).sum(1)
    return out
def collider(p,h=.007,lo=(-.62,-1.2,-.62),hi=(.62,.92,.32),f=None,**k): return Grid(f or (lambda P:body(P,p,**k)),lo,hi,h)
def border(Q): # ordered open edge loops
    e=np.concatenate([Q[:,[0,1]],Q[:,[1,2]],Q[:,[2,3]],Q[:,[3,0]]]);key=lambda e:e[:,0].astype(np.int64)*10**7+e[:,1];m=~np.isin(key(e),key(e[:,::-1]));e=e[m];nx=dict(zip(e[:,0].tolist(),e[:,1].tolist()));out=[]
    while nx:
        s=next(iter(nx));l=[s];c=nx.pop(s)
        while c in nx:l.append(c);c=nx.pop(c)
        if len(l)>12:out.append(np.array(l))
    return out
def pattern(kind,H):
    if kind in('jacket','sleeve'):
        def f(P):
            y=P[:,1];room=.013+.008*sst(.1,-.1,y)
            for i in(0,1):a,e,w,_=REST.J['arm',i];t=(P-a)@norm(e-a);room=room+.007*sst(.02,.2,t)*(P[:,0]*(-1,1)[i]>.1)
            return body(P,REST,legs=0,torso=kind!='sleeve')-room
        V,Q=sculpt(f,(.17 if kind=='sleeve' else -.66,-.36,-.42),(.66,.50,.24),H,3);cut=np.ones(len(V),bool)
        for i in(0,1):a,e,w,_=REST.J['arm',i];cut&=~(((V-a)@norm(e-a)>L1+L2*.93)&(V[:,0]*(-1,1)[i]>.2))
        cut&=(V[:,1]>-.262)&(V[:,1]<.455+.35*np.minimum(V[:,2],.02))
    else:
        def f(P):
            y=P[:,1];room=.012
            for i in(0,1):a,e,w,_=REST.J['leg',i];t=(P-a)@norm(e-a);room=room+.010*sst(.08,.3,t)*(P[:,0]*(-1,1)[i]>0)
            return body(P,REST,arms=0)-room
        V,Q=sculpt(f,(-.32,-1.14,-.32),(.32,0,.24),H,3);cut=V[:,1]<-.125
        for i in(0,1):a,e,w,_=REST.J['leg',i];cut&=~(((V-a)@norm(e-a)>T1+T2*.86)&(V[:,0]*(-1,1)[i]>0))
    V,Q=keep(V,Q,cut);V,Q=clean(V,Q)
    if kind=='sleeve':V,Q=keep(V,Q,(V-REST.J['arm',1][0])@norm(REST.J['arm',1][1]-REST.J['arm',1][0])>.05);V,Q=clean(V,Q)
    for l in border(Q): # true the cut edges
        b=V[l];m=b.mean(0)
        if kind=='sleeve' or abs(m[0])>.25 or (kind=='pants' and m[1]<-.5):
            i=int(m[0]>0);a,e,w,_=REST.J['leg' if kind=='pants' else 'arm',i];d=norm(e-a);t=(b-a)@d;b=b-d*(t-np.median(t))[:,None]
        else:b[:,1]=-.258 if kind=='jacket' and m[1]<0 else (.450+.35*np.minimum(b[:,2],.02) if kind=='jacket' else -.130)
        for _ in range(4):b=b+.4*((np.roll(b,1,0)+np.roll(b,-1,0))/2-b)
        V[l]=b
    return V,Q,weights(V,'jacket' if kind=='sleeve' else kind)
def rules(kind,V): # where straps and belts hold the cloth in, and how much spare cloth there is
    n=len(V);o=np.full(n,.07,F)
    if kind in('jacket','sleeve'):
        belt=np.exp(-((V[:,1]+.115-V[:,2]*.10)/.024)**4);strap=np.exp(-((np.abs(V[:,0])-.098)/.022)**4)*(V[:,2]<.09)*sst(.0,.06,V[:,1]);back=sst(.05,.09,V[:,2])*sst(-.10,-.05,V[:,1])*sst(.17,.13,np.abs(V[:,0]))
        o=np.minimum(o,mix(.07,.0045,belt));o=np.minimum(o,mix(.07,.006,strap));o=np.minimum(o,mix(.07,.012,back));wr=np.zeros(n,F)
        for i in(0,1):a,e,w,_=REST.J['arm',i];wr=np.maximum(wr,sst(L1+L2*.50,L1+L2*.63,(V-a)@norm(e-a))*(V[:,0]*(-1,1)[i]>.2))
        o=np.minimum(o,mix(.07,.0045,wr));o=np.minimum(o,mix(.07,.022,sst(.40,.43,V[:,1])))
        def lens(m,d):
            k=np.full(len(m),1.0,F)
            for i in(0,1):a,e,w,_=REST.J['arm',i];k+=((m[:,0]*(-1,1)[i]>.19)*.07*np.abs(d@norm(e-a)))
            return k+.03*np.abs(d[:,1])*(np.abs(m[:,0])<.2)
    else:
        o=np.minimum(o,mix(.07,.006,sst(-.165,-.14,V[:,1])));
        for i in(0,1):
            a,e,w,_=REST.J['leg',i];s=(V[:,0]*(-1,1)[i]>0);t=(V-a)@norm(e-a);loop=np.exp(-((t-.055-(V[:,0]*(-1,1)[i]-.095)*-.45)/.020)**4)*s;o=np.minimum(o,mix(.07,.0045,loop));o=np.minimum(o,mix(.07,.0055,sst(T1+T2*.50,T1+T2*.62,t)*s))
        def lens(m,d):
            k=np.full(len(m),1.0,F)
            for i in(0,1):a,e,w,_=REST.J['leg',i];k+=((m[:,0]*(-1,1)[i]>0)*.055*np.abs(d@norm(e-a)))
            return k
    return o,lens
def dress(kind,p,hs,steps,say=''):
    D=None;C=collider(p,legs=0,torso=0,h=.005,lo=(.0,-.25,-.55),hi=(.55,.85,.25)) if kind=='sleeve' else collider(p)
    for h,s in zip(hs,steps):
        V,Q,W=pattern(kind,h);X0,M=skin(V,W,p)
        if D is not None:X0=X0+carry(D[0],D[1],V)
        o,l=rules(kind,V);S0=skin(V,W,p)[0];pin=sst(.075,.055,(V-REST.J['arm',1][0])@norm(REST.J['arm',1][1]-REST.J['arm',1][0])) if kind=='sleeve' else None;X=settle(V,Q,X0,C,l,steps=s,outer=o,pin=pin,jit=.0016 if D is None else .0006,say=f'{say} {h}');D=(V,X-S0)
    return V,Q,W,X
