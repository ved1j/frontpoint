"""The climber's skeleton, body volume and poses. Chest space: x right, y up, -z towards the ice. Metres."""
from kit import *
L1,L2,T1,T2=.295,.270,.42,.42
SHO=lambda s:A(s*.178,.285,.0); HIP=lambda s:A(s*.095,-.235,.0); PEL=A(0,-.10,0)
BONES=['pelvis','chest','uaL','faL','uaR','faR','thL','shL','thR','shR'] # skin bones 0..9
def ik(a,b,l1,l2,pole):
    d=b-a;D=min(np.linalg.norm(d),(l1+l2)*.998);u=norm(d);x=(l1*l1-l2*l2+D*D)/(2*D);h=np.sqrt(max(l1*l1-x*x,1e-8));p=np.asarray(pole,F);p=norm(p-u*(p@u));e=a+u*x+p*h;return e,a+u*D,norm(np.cross(p,u)) # elbow, end, hinge axis
def frame(d,a): d=norm(d);a=norm(a-d*(a@d));return np.stack([d,a,np.cross(d,a)],1)
def mrot(a,b): # smallest rotation taking a to b
    a=norm(a);b=norm(b);v=np.cross(a,b);c=a@b;K=A(0,-v[2],v[1],v[2],0,-v[0],-v[1],v[0],0).reshape(3,3);return np.eye(3,dtype=F)+K+K@K/(1+c)
class Pose:
    def __init__(s,hands,feet,ap=(.75,-.62,.35),lp=(.72,.18,-.62),up=(0,0),pel=np.eye(3)):
        s.J={};s.pel=np.asarray(pel,F)
        for i,sd in enumerate((-1,1)):
            m=A(sd,1,1);a=SHO(sd)+A(sd*-.4*up[i],up[i],-.3*up[i]);e,w,h=ik(a,np.asarray(hands[i],F)*m,L1,L2,np.asarray(ap,F)*m);s.J['arm',i]=(a,e,w,h)
            a=PEL+s.pel@(HIP(sd)-PEL);e,w,h=ik(a,np.asarray(feet[i],F)*m,T1,T2,np.asarray(lp,F)*m);s.J['leg',i]=(a,e,w,h)
def straight(): # the pattern the clothes are cut to: limbs almost straight, arms half out
    p=Pose([(.3,0,0)]*2,[(.1,-1,0)]*2);A_=[POSES[0],POSES[1]]
    for i,sd in enumerate((-1,1)):
        for k,(a,d,l1,l2) in {'arm':(SHO(sd),norm(A(sd*.70,-.34,-.50)),L1,L2),'leg':(HIP(sd),norm(A(sd*.10,-1,-.10)),T1,T2)}.items():
            q=[P.J[k,i] for P in A_];dm=norm(norm(q[0][1]-q[0][0])+norm(q[1][1]-q[1][0]));am=norm(q[0][3]+q[1][3]);h=mrot(dm,d)@am;h=norm(h-d*(h@d));p.J[k,i]=(a,a+d*l1,a+d*(l1+l2),h)
    p.pel=np.eye(3,dtype=F);return p
def bonemats(p): # rest -> pose, 3x4 per bone
    M=[]
    M.append((p.pel,PEL-p.pel@PEL));M.append((np.eye(3,dtype=F),np.zeros(3,F)))
    for k in('arm','leg'):
        for i in(0,1):
            a,e,w,h=p.J[k,i];a0,e0,w0,h0=REST.J[k,i]
            for (x,y),(x0,y0) in(((a,e),(a0,e0)),((e,w),(e0,w0))):R=frame(y-x,h)@frame(y0-x0,h0).T;M.append((R,x-R@x0))
    return np.stack([np.c_[R,t] for R,t in M]).astype(F)
def skin(V,W,p): M=np.tensordot(W,bonemats(p),1);return np.einsum('nij,nj->ni',M[:,:,:3],V)+M[:,:,3],M
# poses are (left,right): both limbs alike, so each side can blend on its own in the game
HI=dict(hands=[(.155,.635,-.37)]*2,feet=[(.165,-1.0,-.24)]*2,up=(.035,.035))
LO=dict(hands=[(.235,.055,-.30)]*2,feet=[(.215,-.60,-.27)]*2)
POSES=[Pose(**HI),Pose(**LO)];REST=straight()
def body(P,p,arms=1,legs=1,torso=1,fat=0.):
    d=np.full(len(P),9.,F)
    if torso:
        d=ell(P,(0,.165,.004),(.172,.225,.120));d=smin(d,cap(P,(-.135,.295,.004),(.135,.295,.004),.066),.07);d=smin(d,ell(P,(0,-.05,.0),(.146,.17,.110)),.07);d=smin(d,cap(P,(0,.34,.008),(0,.47,-.012),.066,.060),.045)
        q=(P-PEL)@p.pel+PEL;h=ell(q,(0,-.185,.008),(.166,.11,.122));h=smin(h,cap(q,(-.072,-.235,.052),(.072,-.235,.052),.078),.04);d=smin(d,h,.06)
    for i in(0,1):
        if arms:
            a,e,w,_=p.J['arm',i];x=smin(ell(P,a+(e-a)*.03,(.066,.066,.066)),cap(P,a,e,.058,.047),.03);x=smin(x,cap(P,e,e+(w-e)*.45,.049,.046),.02);x=smin(x,cap(P,e+(w-e)*.4,w,.045,.033),.02);d=smin(d,x,.022)
        if legs:
            a,e,w,h=p.J['leg',i];bk=norm(np.cross(w-e,h));bk=bk if bk@(e-(a+w)/2)<0 else -bk;x=cap(P,a,e,.090,.064);x=smin(x,ell(P,e,(.064,.064,.064)),.03);x=smin(x,cap(P,e,w,.056,.046),.03);x=smin(x,cap(P,e+(w-e)*.2+bk*.016,e+(w-e)*.42+bk*.012,.054,.050),.03);d=smin(d,x,.020)
    return d-fat
def weights(V,kind): # soft weights in the pattern pose
    n=len(V);D=np.full((n,10),1e3,F)
    def seg(a,b): d=b-a;t=np.clip(((V-a)@d)/(d@d),0,1);return np.linalg.norm(V-a-t[:,None]*d,axis=1)
    W=np.zeros((n,10),F);tr=np.ones(n,F)
    for i in(0,1):
        sd=(-1,1)[i];side=sst(-.02,.05,V[:,0]*sd)
        a,e,w,_=REST.J['arm',i];d=norm(e-a);t=(V-a)@d;arm=sst(-.060,.080,t-.012-1.1*np.clip(a[1]+t*d[1]-V[:,1]-.065,0,.5)*sst(.22,.12,t))*side*np.maximum(sst(.0,.09,V[:,1]),sst(.21,.25,V[:,0]*sd));el=sst(-.055,.055,t-L1)
        if kind=='jacket':W[:,2+2*i]=arm*(1-el);W[:,3+2*i]=arm*el;tr-=arm
        a,e,w,_=REST.J['leg',i];d=norm(e-a);t=(V-a)@d;leg=sst(-.10,.115,t-.005+.25*np.maximum(V[:,2]-.02,0))*sst(-.018,.018,V[:,0]*sd);el=sst(-.065,.065,t-T1)
        if kind=='pants':W[:,6+2*i]=leg*(1-el);W[:,7+2*i]=leg*el;tr-=leg
        elif kind=='jacket':lg=leg*.45*sst(-.16,-.26,V[:,1]);W[:,6+2*i]=lg;tr-=lg
    pv=sst(-.02,-.19,V[:,1]);W[:,0]=np.maximum(tr,0)*pv;W[:,1]=np.maximum(tr,0)*(1-pv);return W/W.sum(1,keepdims=True)
