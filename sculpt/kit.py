"""Sculpting kit: distance fields -> meshes, a cloth solver, skin weights, baked shading, export and preview."""
import numpy as np, base64, json
F=np.float32
A=lambda *v:np.array(v,F)
norm=lambda v:v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)
sst=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
mix=lambda a,b,t:a+(b-a)*t
srgb=lambda h:A((h>>16)&255,(h>>8)&255,h&255)/255
# ---------- distance fields, P is (N,3)
def smin(a,b,k): h=np.maximum(k-np.abs(a-b),0)/k; return np.minimum(a,b)-h*h*k*.25
def smax(a,b,k): return -smin(-a,-b,k)
def cap(P,a,b,ra,rb=None,flat=None):
    a=np.asarray(a,F);b=np.asarray(b,F);rb=ra if rb is None else rb;d=b-a;t=np.clip(((P-a)@d)/(d@d),0,1);q=P-a-t[:,None]*d
    if flat is not None: # squash across axis n by factor k
        n,k=flat;n=np.asarray(n,F);c=q@n;q=q+(c*(1/k-1))[:,None]*n
    return np.linalg.norm(q,axis=1)-(ra+(rb-ra)*t)
def ell(P,c,r): r=np.asarray(r,F);q=(P-np.asarray(c,F));k0=np.linalg.norm(q/r,axis=1);k1=np.linalg.norm(q/(r*r),axis=1);return k0*(k0-1)/np.maximum(k1,1e-6)
def box(P,c,s,r=0.,R=None):
    q=P-np.asarray(c,F)
    if R is not None:q=q@R
    q=np.abs(q)-np.asarray(s,F)+r;return np.linalg.norm(np.maximum(q,0),axis=1)+np.minimum(q.max(1),0)-r
def cyl(P,a,b,r,e=0.): # flat-ended cylinder with rounded edge e
    a=np.asarray(a,F);b=np.asarray(b,F);d=b-a;L=np.linalg.norm(d);d=d/L;t=(P-a)@d;q=np.linalg.norm(P-a-t[:,None]*d,axis=1)
    x=q-r+e;y=np.abs(t-L/2)-L/2+e;return np.minimum(np.maximum(x,y),0)+np.hypot(np.maximum(x,0),np.maximum(y,0))-e
def rot(ax,ang): # columns are the rotated axes
    c,s=np.cos(ang),np.sin(ang);return {'x':A(1,0,0,0,c,-s,0,s,c),'y':A(c,0,s,0,1,0,-s,0,c),'z':A(c,-s,0,s,c,0,0,0,1)}[ax].reshape(3,3)
def poly2(u,v,pts): # signed distance to a polygon
    pts=np.asarray(pts,F);d=np.full(u.shape,1e9,F);s=np.ones(u.shape,F);n=len(pts);j=n-1
    for i in range(n):
        e=pts[j]-pts[i];wx=u-pts[i,0];wy=v-pts[i,1];t=np.clip((wx*e[0]+wy*e[1])/(e@e),0,1);d=np.minimum(d,(wx-e[0]*t)**2+(wy-e[1]*t)**2)
        c1=v>=pts[i,1];c2=v<pts[j,1];c3=e[0]*wy>e[1]*wx;s=np.where((c1&c2&c3)|(~c1&~c2&~c3),-s,s);j=i
    return s*np.sqrt(d)
def path(P,pts): # nearest point on a polyline: distance, parameter 0..1
    pts=np.asarray(pts,F);seg=np.linalg.norm(np.diff(pts,axis=0),axis=1);cum=np.r_[0,np.cumsum(seg)];best=np.full(len(P),1e9,F);T=np.zeros(len(P),F)
    for i in range(len(pts)-1):
        d=pts[i+1]-pts[i];t=np.clip(((P-pts[i])@d)/(d@d),0,1);q=np.linalg.norm(P-pts[i]-t[:,None]*d,axis=1);m=q<best;best=np.where(m,q,best);T=np.where(m,(cum[i]+t*seg[i])/cum[-1],T)
    return best,T
# ---------- noise
_r=np.random.RandomState(7);_perm=_r.rand(64,64,64).astype(F)
def vn(P,s=0):
    P=P+s*np.array([17.13,5.71,9.37],F);i=np.floor(P).astype(int);f=(P-i).astype(F);f=f*f*f*(f*(f*6-15)+10);i&=63;j=(i+1)&63;g=lambda a,b,c:_perm[a,b,c]
    x0,y0,z0=i.T;x1,y1,z1=j.T;u,v,w=f.T;L=lambda a,b,t:a+(b-a)*t
    return L(L(L(g(x0,y0,z0),g(x1,y0,z0),u),L(g(x0,y1,z0),g(x1,y1,z0),u),v),L(L(g(x0,y0,z1),g(x1,y0,z1),u),L(g(x0,y1,z1),g(x1,y1,z1),u),v),w)-.5
def fbm(P,s=0,o=4,g=.5):
    t=0;a=1.;w=0
    for i in range(o):t=t+a*vn(P*2.03**i,s+i*3);w+=a;a*=g
    return t/w
ridge=lambda P,s=0:1-np.abs(vn(P,s))*2
# ---------- surface extraction
def field(f,lo,hi,h,lip=1.6):
    lo=np.asarray(lo,F);n=np.ceil((np.asarray(hi,F)-lo)/h/4).astype(int)*4+1;c=(n-1)//4
    ax=[lo[k]+(np.arange(c[k])*4+2)*h for k in range(3)];C=np.stack(np.meshgrid(*ax,indexing='ij'),-1).reshape(-1,3).astype(F);dc=ev(f,C)
    D=np.repeat(np.repeat(np.repeat(dc.reshape(c),4,0),4,1),4,2);D=np.pad(D,((0,1),)*3,mode='edge').astype(F)
    m=(np.abs(dc)<h*3.5*lip).reshape(c);M=np.repeat(np.repeat(np.repeat(m,4,0),4,1),4,2);M=np.pad(M,((0,1),)*3,mode='edge')
    for k in range(3):M|=np.roll(M,1,k)
    I=np.argwhere(M);D[M]=ev(f,(lo+I*h).astype(F));return D,lo
def ev(f,P,n=400000): return np.concatenate([np.asarray(f(P[i:i+n]),F) for i in range(0,len(P),n)]) if len(P) else np.zeros(0,F)
def nets(D,lo,h):
    s=D<0;n=np.array(D.shape);S=lambda a,b,c:s[a:n[0]-1+a,b:n[1]-1+b,c:n[2]-1+c];co=[(a,b,c) for a in(0,1) for b in(0,1) for c in(0,1)]
    cnt=sum(S(*q).astype(np.int8) for q in co);C=np.argwhere((cnt>0)&(cnt<8));V={q:D[tuple((C+q).T)] for q in co};acc=np.zeros((len(C),3),F);k=np.zeros(len(C),F)
    for a in co:
        for ax in range(3):
            if a[ax]:continue
            b=list(a);b[ax]=1;p=V[a];r=V[tuple(b)];m=(p<0)!=(r<0);t=np.where(m,p/np.where(m,p-r,1),0);q=np.tile(np.array(a,F),(len(C),1));q[:,ax]+=t;acc+=q*m[:,None];k+=m
    v=lo+(C+acc/k[:,None])*h;ix=np.full(D.shape,-1,np.int32);ix[tuple(C.T)]=np.arange(len(C));Q=[]
    for ax in range(3):
        o=[i for i in range(3) if i!=ax];sl=[slice(1,-1)]*3;sl[ax]=slice(0,-1);s2=[slice(1,-1)]*3;s2[ax]=slice(1,None)
        a=s[tuple(sl)];b=s[tuple(s2)];E=np.argwhere(a!=b);off=np.ones(3,int);off[ax]=0;E=E+off;fl=s[tuple(E.T)]
        e1=np.zeros(3,int);e1[o[0]]=1;e2=np.zeros(3,int);e2[o[1]]=1;q=np.stack([ix[tuple((E-e1-e2).T)],ix[tuple((E-e2).T)],ix[tuple(E.T)],ix[tuple((E-e1).T)]],1)
        if ax==1:fl=~fl
        q[~fl]=q[~fl][:,::-1];Q.append(q)
    return v.astype(F),np.concatenate(Q)
def grad(f,P,e): return np.stack([ev(f,P+np.eye(3,dtype=F)[k]*e)-ev(f,P-np.eye(3,dtype=F)[k]*e) for k in range(3)],1)/(2*e)
def edges(Q):
    E=np.sort(np.concatenate([Q[:,[0,1]],Q[:,[1,2]],Q[:,[2,3]],Q[:,[3,0]]]),1);return np.unique(E,axis=0)
def adder(idx,n): # fast scatter-add
    return lambda w:np.stack([np.bincount(idx,w[:,k],n) for k in range(w.shape[1])],1).astype(F)
class Lap:
    def __init__(s,E,n): s.i=np.r_[E[:,0],E[:,1]];s.j=np.r_[E[:,1],E[:,0]];s.n=n;s.c=np.maximum(np.bincount(s.i,minlength=n),1).astype(F)[:,None]
    def __call__(s,x): return adder(s.i,s.n)(x[s.j])/s.c
def sculpt(f,lo,hi,h,relax=4,e=None):
    D,l=field(f,lo,hi,h);V,Q=nets(D,l,h);V,Q=clean(V,Q);L=Lap(edges(Q),len(V));e=e or h*.5
    for i in range(relax):
        g=grad(f,V,e);n=norm(g);d=L(V)-V;V=V+.55*(d-n*(d*n).sum(1,keepdims=True));gl=np.maximum(np.linalg.norm(g,axis=1),.35);V=V-n*(np.clip(ev(f,V)/gl,-h*.6,h*.6))[:,None]
    return V.astype(F),Q
def clean(V,Q): # drop stray islands smaller than 3% of the main piece
    n=len(V);lab=np.arange(n);E=edges(Q)
    while True:
        m=np.minimum(lab[E[:,0]],lab[E[:,1]]);l2=lab.copy();np.minimum.at(l2,E[:,0],m);np.minimum.at(l2,E[:,1],m);l2=l2[l2]
        if (l2==lab).all():break
        lab=l2
    c=np.bincount(lab,minlength=n);k=c[lab]>c.max()*.03;return keep(V,Q,k)[:2]
def keep(V,Q,k,*at):
    m=np.cumsum(k)-1;q=k[Q].all(1);return (V[k],m[Q[q]])+tuple(a[k] for a in at)
def vnorm(V,Q):
    a=np.cross(V[Q[:,2]]-V[Q[:,0]],V[Q[:,3]]-V[Q[:,1]]);n=np.zeros_like(V)
    for k in range(4):n+=adder(Q[:,k],len(V))(a)
    return norm(n)
# ---------- cloth: position-based solver over the garment surface
class Grid: # sampled distance field with gradients
    def __init__(s,f,lo,hi,h): s.lo=np.asarray(lo,F);s.h=h;n=np.ceil((np.asarray(hi,F)-s.lo)/h).astype(int)+1;s.n=n;G=np.stack(np.meshgrid(*[s.lo[k]+np.arange(n[k])*h for k in range(3)],indexing='ij'),-1).reshape(-1,3).astype(F);s.D=ev(f,G).reshape(n);s.G=np.stack(np.gradient(s.D,h),-1).astype(F)
    def __call__(s,P,g=True):
        q=np.clip((P-s.lo)/s.h,0,s.n-1.001);i=q.astype(int);f=(q-i).astype(F);d=0;G=0
        for a in(0,1):
            for b in(0,1):
                for c in(0,1):
                    w=(f[:,0] if a else 1-f[:,0])*(f[:,1] if b else 1-f[:,1])*(f[:,2] if c else 1-f[:,2]);k=(i[:,0]+a,i[:,1]+b,i[:,2]+c);d=d+w*s.D[k]
                    if g:G=G+w[:,None]*s.G[k]
        return (d,norm(G)) if g else d
def drape(V,Q,body,scale,steps=260,inner=4,gap=.004,outer=None,pin=None,bend=.10,grav=(0,-.00035,0),press=0.,seed=1,jit=.0012,damp=.93):
    """scale(mid,dir)->rest-length factor. outer: per-vertex max distance from body. pin: 0..1 hold at start"""
    n=len(V);D1=Q[:,[0,2]];D2=Q[:,[1,3]];E=edges(Q);E1=np.concatenate([E,D1,D2]);d=V[E1[:,1]]-V[E1[:,0]];L0=np.linalg.norm(d,axis=1);R1=L0*scale((V[E1[:,0]]+V[E1[:,1]])/2,d/np.maximum(L0,1e-6)[:,None])
    # bending partners: across each shared edge, the far side of the two quads
    opp={};eq=np.concatenate([np.stack([np.minimum(Q[:,a],Q[:,b]),np.maximum(Q[:,a],Q[:,b]),Q[:,c],Q[:,e]],1) for a,b,c,e in((0,1,3,2),(1,2,0,3),(2,3,1,0),(3,0,2,1))])
    fl=np.concatenate([Q[:,a]>Q[:,b] for a,b in((0,1),(1,2),(2,3),(3,0))]);eq[fl]=eq[fl][:,[0,1,3,2]];o=np.lexsort((eq[:,1],eq[:,0]));eq=eq[o];m=(eq[:-1,0]==eq[1:,0])&(eq[:-1,1]==eq[1:,1]);a=eq[:-1][m];b=eq[1:][m];E2=np.concatenate([np.stack([a[:,2],b[:,2]],1),np.stack([a[:,3],b[:,3]],1)]);E2=E2[E2[:,0]!=E2[:,1]]
    d=V[E2[:,1]]-V[E2[:,0]];L2=np.linalg.norm(d,axis=1);R2=L2*scale((V[E2[:,0]]+V[E2[:,1]])/2,d/np.maximum(L2,1e-6)[:,None])
    I=np.r_[E1[:,0],E1[:,1],E2[:,0],E2[:,1]];J=np.r_[E1[:,1],E1[:,0],E2[:,1],E2[:,0]];R=np.r_[R1,R1,R2,R2].astype(F);k=np.r_[np.ones(2*len(E1)),np.full(2*len(E2),bend)].astype(F);cnt=np.bincount(I,k,n).astype(F)[:,None];add=adder(I,n)
    rs=np.random.RandomState(seed);N=vnorm(V,Q);X=V+N*(vn(V*38,seed)[:,None]*jit*2+rs.randn(n,1)*jit*.3);X=X.astype(F);Xo=X.copy();g=np.asarray(grav,F)
    for st in range(steps):
        dm=damp if st<steps*.75 else .75;vel=np.clip((X-Xo)*dm,-.004,.004);Xo=X.copy();X=X+vel+g
        if press:X=X+vnorm(X,Q)*press
        for it in range(inner):
            d=X[J]-X[I];l=np.maximum(np.linalg.norm(d,axis=1),1e-6);X=X+add(d*((l-R)/l*.5*k)[:,None])/cnt*1.7
            if it%2==1:
                q,G=body(X);lowk=q<gap;X=X+G*(np.where(lowk,gap-q,0))[:,None]
                if outer is not None:X=X-G*(np.maximum(q-outer,0)*.5)[:,None]
                if pin is not None:X=mix(X,V,pin[:,None])
    return X.astype(F)
def smooth(x,Q,it,l=.5):
    L=Lap(edges(Q),len(x))
    for _ in range(it):x=x+l*(L(x)-x)
    return x
# ---------- baked shading and weights
def cavity(V,Q,N=None,scales=((3,.0016),(12,.004),(40,.010))):
    N=vnorm(V,Q) if N is None else N;L=Lap(edges(Q),len(V));x=V.copy();ao=np.ones(len(V),F);done=0;cv=np.zeros(len(V),F)
    for it,s in scales:
        for _ in range(it-done):x=x+.6*(L(x)-x)
        done=it;c=((x-V)*N).sum(1)/s;ao*=1-.42*np.clip(c,0,1.4)/1.4*1.0;cv+=np.clip(-c,0,1.5)/len(scales)
    return ao,cv
def sdfao(f,V,N,ds=(.02,.045,.09,.16),k=.85):
    o=0;w=1.
    for d in ds:o=o+w*np.clip((d-ev(f,V+N*d))/d,0,1);w*=.62
    return np.clip(1-k*o/2.2,.15,1)
def nearest(P,V,n=512):
    out=np.empty(len(P),int);v2=(V*V).sum(1)
    for i in range(0,len(P),n):q=P[i:i+n];out[i:i+n]=np.argmin(v2-2*q@V.T,1)
    return out
# ---------- swept parts: ribbons (webbing) and tubes
def tube(pts,r,sides=8,closed=False,up=(0,1,0)):
    p=np.asarray(pts,F);t=norm((np.roll(p,-1,0)-np.roll(p,1,0)) if closed else np.gradient(p,axis=0));u=np.cross(t[0],up);u=u if np.linalg.norm(u)>.1 else np.cross(t[0],(1,0,0));U=[]
    for q in t:u=norm(u-q*(u@q));U.append(u)
    U=np.array(U,F);W=np.cross(t,U);a=np.arange(sides)/sides*2*np.pi;r=np.broadcast_to(r,len(p))
    V=(p[:,None]+r[:,None,None]*(np.cos(a)[None,:,None]*U[:,None]+np.sin(a)[None,:,None]*W[:,None])).reshape(-1,3);n=len(p);m=n if closed else n-1;i=np.arange(m)[:,None];j=np.arange(sides)[None];k=(j+1)%sides;i2=(i+1)%n
    Q=np.stack([i*sides+j,i2*sides+j,i2*sides+k,i*sides+k],-1).reshape(-1,4)
    if not closed:
        c=len(V);V=np.concatenate([V,p[[0,-1]]]);j=np.arange(sides);k=(j+1)%sides;b=(n-1)*sides;Q=np.concatenate([Q,np.stack([np.full(sides,c),j,k,np.full(sides,c)],1),np.stack([np.full(sides,c+1),b+k,b+j,np.full(sides,c+1)],1)])
    return V.astype(F),Q[:,::-1]
def ribbon(pts,nrm,w,t,closed=False,cols=5,ws=None):
    """flat webbing along pts, facing nrm; raised selvedge edges"""
    p=np.asarray(pts,F);N=norm(np.asarray(nrm,F));T=norm((np.roll(p,-1,0)-np.roll(p,1,0)) if closed else np.gradient(p,axis=0));B=norm(np.cross(T,N));N=np.cross(B,T);u=np.linspace(-1,1,cols)
    pr=[(a*w/2,t*(1. if abs(a)<.8 else .8)) for a in u]+[(w/2*1.02,t*.35)]+[(a*w/2,-t*.2) for a in u[::-1]]+[(-w/2*1.02,t*.35)];m=len(pr);pr=np.array(pr,F);w_=np.ones(len(p),F) if ws is None else np.asarray(ws,F)
    V=(p[:,None]+(pr[None,:,0]*w_[:,None])[...,None]*B[:,None]+pr[None,:,1,None]*N[:,None]).reshape(-1,3);n=len(p);k=n if closed else n-1;i=np.arange(k)[:,None];j=np.arange(m)[None];j2=(j+1)%m;i2=(i+1)%n
    return V.astype(F),np.stack([i*m+j,i*m+j2,i2*m+j2,i2*m+j],-1).reshape(-1,4)
def spline(pts,n,closed=False):
    p=np.asarray(pts,float);m=len(p);out=[]
    for s in np.linspace(0,m if closed else m-1,n,endpoint=not closed):
        i=int(min(np.floor(s),m-1 if closed else m-2));f=s-i;g=(lambda k:p[k%m]) if closed else (lambda k:p[np.clip(k,0,m-1)]);a,b,c,d=g(i-1),g(i),g(i+1),g(i+2);out.append(.5*((2*b)+(c-a)*f+(2*a-5*b+4*c-d)*f*f+(3*b-a-3*c+d)*f**3))
    return np.array(out,F)
def resample(p,step):
    p=np.asarray(p,F);L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))];n=max(3,int(L[-1]/step)+1);s=np.linspace(0,L[-1],n);return np.stack([np.interp(s,L,p[:,k]) for k in range(3)],1).astype(F)
# ---------- parts: geometry with colour, surface response and weights
class Part:
    def __init__(s,V,Q,col,rough=.7,metal=0.,cloth=0.,hide=0.,ao=None,N=None,W=None,col2=None,pan=None):
        n=len(V);s.V=V;s.Q=Q;b=lambda x:np.broadcast_to(np.asarray(x,F),n).astype(F).copy();s.col=np.broadcast_to(np.asarray(col,F),(n,3)).copy();s.srf=np.stack([b(rough),b(metal),b(cloth),b(hide)],1);s.ao=b(1. if ao is None else ao);s.N=vnorm(V,Q) if N is None else N;s.W=W;s.col2=s.col.copy() if col2 is None else np.broadcast_to(np.asarray(col2,F),(n,3)).copy();s.pan=np.full(n,.016,F) if pan is None else np.clip(b(pan),-.016,.016) # pan>0 shows col, <0 col2, stitched where it crosses zero
    def move(s,R,t=(0,0,0)): s.V=s.V@np.asarray(R,F).T+np.asarray(t,F);s.N=s.N@np.asarray(R,F).T;return s
    def flip(s): s.V=s.V*A(-1,1,1);s.N=s.N*A(-1,1,1);s.Q=s.Q[:,::-1];return s
    def copy(s): import copy;return copy.deepcopy(s)
def join(ps):
    o=0;Q=[]
    for p in ps:Q.append(p.Q+o);o+=len(p.V)
    r=Part(np.concatenate([p.V for p in ps]),np.concatenate(Q),0,N=np.concatenate([p.N for p in ps]));r.col=np.concatenate([p.col for p in ps]);r.srf=np.concatenate([p.srf for p in ps]);r.ao=np.concatenate([p.ao for p in ps]);r.col2=np.concatenate([p.col2 for p in ps]);r.pan=np.concatenate([p.pan for p in ps])
    if all(p.W is not None for p in ps):r.W=np.concatenate([p.W for p in ps])
    return r
def save(name,p):
    import pickle;pickle.dump(p,open(f'out/{name}.pkl','wb'));print(name,len(p.V),'verts',flush=True)
def load(name): import pickle;return pickle.load(open(f'out/{name}.pkl','rb'))
def pack(name,p,DA=None,XB=None,NB=None,mb=None):
    """binary block: 16-bit positions, folded 16-bit normals, colours, surface, optional second pose and skin, quads. Differences between neighbours, then gzip."""
    import gzip
    fixn=lambda N:np.where((np.isfinite(N).all(1)&(np.abs(N).sum(1)>.1))[:,None],np.nan_to_num(N),np.float32([0,1,0]))
    p.N=fixn(p.N);NB=None if NB is None else fixn(NB);n=len(p.V);lo=p.V.min(0);sz=float((p.V.max(0)-lo).max());oc=lambda N:(lambda m:np.round(np.where((N[:,2]<0)[:,None],(1-np.abs(m[:,::-1]))*np.where(m>=0,1,-1),m)*32767).astype('<i2'))((N/np.abs(N).sum(1,keepdims=True))[:,:2])
    B=[];meta=dict(name=name,n=n,q=len(p.Q),lo=[round(float(x),6) for x in lo],size=round(sz,6),attrs=[])
    def put(nm,a): 
        a=a.reshape(n,-1);d=np.diff(a,axis=0,prepend=np.zeros((1,a.shape[1]),a.dtype));w=a.dtype.itemsize;b=d.astype(a.dtype).tobytes('F');by=np.frombuffer(b,np.uint8).reshape(-1,w);B.append(by.T.tobytes());meta['attrs'].append([nm,a.shape[1],w])
    put('pos',np.round((p.V-lo)/sz*65535).astype('<u2'));put('nrm',oc(p.N));u8=lambda a:np.round(np.clip(a,0,1)*255).astype(np.uint8);put('col',u8(np.c_[p.col,p.ao]));put('col2',u8(np.c_[p.col2,p.pan/.032+.5]));put('srf',u8(p.srf))
    if XB is not None:m=float(max(np.abs(DA).max(),np.abs(XB).max()));meta['dsize']=round(m,6);put('da',np.round(DA/m*32767).astype('<i2'));put('db',np.round(XB/m*32767).astype('<i2'));put('dnrm',oc(NB));put('side',u8(mb))
    if p.W is not None:
        k=np.argsort(-p.W,1,kind='stable')[:,:4]
        if p.W.shape[1]<4:k=np.c_[k,np.zeros((n,4-k.shape[1]),int)]
        w=np.take_along_axis(p.W,k,1).copy();w[:,p.W.shape[1]:]=0;w=w/w.sum(1,keepdims=True);w=np.round(w*255).astype(int);w[:,0]+=255-w.sum(1);k[w==0]=0;put('bone',k.astype(np.uint8));put('wgt',w.astype(np.uint8))
    q=p.Q.astype('<i4').ravel();q=np.diff(q,prepend=0).astype('<i4');B.append(np.frombuffer(q.tobytes(),np.uint8).reshape(-1,4).T.tobytes());raw=b''.join(B);z=gzip.compress(raw,9,mtime=0);meta['data']=base64.b64encode(z).decode();print(f'{name}: {n} verts, {len(raw)//1024} KB -> {len(z)//1024} KB');return meta
# ---------- quick software preview, for looking at a sculpt without the game
def render(p,fn,eye=(1,.3,1),at=(0,0,0),up=(0,1,0),scale=1.,w=900,h=900,sun=(.5,.8,.6),bg=.62):
    from PIL import Image;S=2;W,H=w*S,h*S;e=np.asarray(eye,F);at=np.asarray(at,F);z=norm(e-at);x=norm(np.cross(up,z));y=np.cross(z,x);M=np.stack([x,y,z],1);v=(p.V-at)@M;N=p.N@M;v=v*(H/scale)+A(W/2,H/2,0)
    zb=np.full((H,W),-1e9,F);ib=np.full((H,W),-1,np.int32);T=np.concatenate([p.Q[:,[0,1,2]],p.Q[:,[0,2,3]]]);a,b,c=v[T[:,0]],v[T[:,1]],v[T[:,2]]
    ar=(b[:,0]-a[:,0])*(c[:,1]-a[:,1])-(b[:,1]-a[:,1])*(c[:,0]-a[:,0]);ok=np.abs(ar)>1e-6;T,a,b,c,ar=T[ok],a[ok],b[ok],c[ok],ar[ok];mn=np.floor(np.minimum(np.minimum(a,b),c)[:,:2]).astype(int);mx=np.ceil(np.maximum(np.maximum(a,b),c)[:,:2]).astype(int);sz=(mx-mn).max(1)+1
    bary=np.zeros((H,W,3),F);tri=np.full((H,W),-1,np.int32)
    for s0 in np.unique(np.minimum(np.ceil(sz/4)*4,64)).astype(int):
        ids=np.where(np.minimum(np.ceil(sz/4)*4,64)==s0)[0]
        for ch in np.array_split(ids,max(1,len(ids)*s0*s0//4000000+1)):
            gx,gy=np.meshgrid(np.arange(s0),np.arange(s0));X=mn[ch,0][:,None]+gx.ravel();Y=mn[ch,1][:,None]+gy.ravel();px=X+.5;py=Y+.5;A_,B_,C_=a[ch],b[ch],c[ch];r=ar[ch][:,None]
            w1=((px-A_[:,0:1])*(C_[:,1:2]-A_[:,1:2])-(py-A_[:,1:2])*(C_[:,0:1]-A_[:,0:1]))/r;w2=((B_[:,0:1]-A_[:,0:1])*(py-A_[:,1:2])-(B_[:,1:2]-A_[:,1:2])*(px-A_[:,0:1]))/r;w0=1-w1-w2
            m=(w0>=-1e-4)&(w1>=-1e-4)&(w2>=-1e-4)&(X>=0)&(X<W)&(Y>=0)&(Y<H);Z=w0*A_[:,2:3]+w1*B_[:,2:3]+w2*C_[:,2:3];t=np.broadcast_to(ch[:,None],X.shape)[m];X=X[m];Y=Y[m];Z=Z[m];bc=np.stack([w0[m],w1[m],w2[m]],1);o=np.argsort(Z,kind='stable');X,Y,Z,t,bc=X[o],Y[o],Z[o],t[o],bc[o]
            k=Z>zb[Y,X];X,Y,Z,t,bc=X[k],Y[k],Z[k],t[k],bc[k];zb[Y,X]=Z;tri[Y,X]=t;bary[Y,X]=bc
    m=tri>=0;t=T[tri[m]];bc=bary[m];I=lambda q:(q[t]*bc[...,None]).sum(1) if q.ndim>1 else (q[t]*bc).sum(1);n=norm(I(N));col=(I(p.col)*sst(-.0006,.0006,I(p.pan))[:,None]+I(p.col2)*sst(.0006,-.0006,I(p.pan))[:,None])*(1-.55*np.exp(-(I(p.pan)/.0011)**2))[:,None];col=np.maximum(col,0)**2.2;ao=(p.ao[t]*bc).sum(1);sf=I(p.srf);L=norm(np.asarray(sun,F)@M);nl=np.clip(n@L,0,1);hv=norm(L+A(0,0,1));sp=np.clip(n@hv,0,1)**(4+90*(1-sf[:,0])**2)*(.05+.5*sf[:,1])*(1-sf[:,0]*.8)*3
    upv=norm(np.asarray(up,F)@M);amb=.32+.2*(n@upv);o=col*(1-sf[:,1:2]*.5)*(nl[:,None]*1.5+(amb*ao)[:,None]*1.1)+sp[:,None]*nl[:,None]*(mix(np.ones_like(col),col,sf[:,1:2]))+sf[:,1:2]*col*(.35+.35*(n@upv))[:,None]
    im=np.full((H,W,3),bg**2.2,F);im[m]=o;im=im/(1+im*.35);im=np.clip(im,0,1)**(1/2.2);im=im[::-1].reshape(h,S,w,S,3).mean((1,3));Image.fromarray((im*255).astype(np.uint8)).save(fn)
