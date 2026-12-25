from suit import *
import json,sys
def sleeve():
    a,b=np.load('out/sleeveA.npz'),np.load('out/sleeveB.npz');V,Q=a['V'],a['Q'];assert (Q==b['Q']).all();X=[a['X'],b['X']];X=[x+.35*(Lap(edges(Q),len(x))(x)-x) for x in X]
    r=REST.J['arm',1];u=norm(r[1]-r[0]);fa=sst(-.055,.055,(V-r[0])@u-L1);W=np.zeros((len(V),10),F);W[:,4]=1-fa;W[:,5]=fa;base=srgb(0x1f4650);S=Suit();ao,c=dye(X[0],Q,base,3);ao2,_=dye(X[1],Q,base,3);dn=norm(A(0,-1,0)+u*u[1]);q=V-r[0]-((V-r[0])@u)[:,None]*u
    S.add(X[0],X[1],Q,W,(0,1),c,.70,0,1.,0,(ao+ao2)/2,srgb(0x23272b)*(c.mean(1)/base.mean())[:,None],.020-q@dn,V);p=S.P[0];p.W=p.W[:,4:6];print('sleeve',len(V));return p,S.D[0],S.B[0]
def tuck(X,W,a,b): # the last of the forearm goes inside the gauntlet: keep it under the glove's narrowest radius
    z=np.load('out/gaunt.npz');X=X.copy();o=np.argsort(z['t']);T=z['t'][o];R=np.minimum.accumulate(np.r_[z['r'][o]][::-1])[::-1] if 0 else z['r'][o];R=np.array([R[max(0,i-3):i+4].min() for i in range(len(R))])
    for i,(k,m) in enumerate(((a,0),(b,1))):
        if k is None:continue
        r=REST.J['arm',m];w=np.asarray(r[2],F);u=norm(np.asarray(r[1],F)-w);q=X-w;t=q@u;p=q-t[:,None]*u;d=np.linalg.norm(p,axis=1);mx=np.interp(t,T,R)-.0042;mx=mx+np.maximum(0,t-T[-1]+.004)*.9;s=W[:,k]>.6;f=s&(t<T[-1]+.05)&(t>-.05);kk=np.where(f,np.minimum(1,(mx-.0025*np.tanh(np.maximum(0,mx-d)/.0025)*0)/np.maximum(d,1e-6)),1);X=w+t[:,None]*u+p*kk[:,None] if f.any() else X;print('tucked',int((kk<1).sum()))
    return X
if __name__=='__main__':
    out=[];rig={}
    for nm,P in(('rest',REST),('A',POSES[0]),('B',POSES[1])):rig[nm]={f'{k}{i}':[[round(float(x),5) for x in v] for v in P.J[k,i]] for k in('arm','leg') for i in(0,1)}
    rig['len']=[L1,L2,T1,T2];rig['pel']=[0,-.10,0]
    b=np.load('out/suit_b.npz');su=load('suit');tk=lambda V,D,W,a,b:tuck(V+D,W,a,b)-V;out.append(pack('suit',su,tk(su.V,b['DA'],su.W,3,5),tk(su.V,b['XB'],su.W,3,5),b['NB'],b['side']));p,DA,(XB,NB)=sleeve();out.append(pack('sleeve',p,tk(p.V,DA,p.W,None,1),tk(p.V,XB,p.W,None,1),NB,np.tile(A(0,1),(len(p.V),1))))
    for n in('glove','open','tool','boot','head','pack','screw','draw','cache','drone','rotor','jet'):out.append(pack(n,load(n)))
    s=json.dumps(dict(rig=rig,models=out)).replace('{"name":','\n{"name":');open('../game/models.json','w').write(s);print(len(s)//1024,'KB',sum(o['n'] for o in out),'verts')
