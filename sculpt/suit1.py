from cloth import *
import sys,time
H=float(sys.argv[1]) if len(sys.argv)>1 else .008
t0=time.time()
# jacket pattern: body volume plus room to move, opened at neck, hem and wrists
def jk(P):
    d=body(P,REST,legs=0);y=P[:,1];room=.016+.010*sst(.1,-.1,y)
    for i in(0,1):a,e,w,_=REST.J['arm',i];t=(P-a)@norm(e-a);room=room+.006*sst(.02,.2,t)*(P[:,0]*(-1,1)[i]>0.1)
    return d-room
V,Q=sculpt(jk,(-.66,-.36,-.42),(.66,.50,.24),H,3)
cut=np.ones(len(V),bool)
for i in(0,1):a,e,w,_=REST.J['arm',i];cut&=~(((V-a)@norm(e-a)>L1+L2*.93)&(V[:,0]*(-1,1)[i]>.2))
cut&=(V[:,1]>-.262)&(V[:,1]<.462+.35*np.minimum(V[:,2],.02));V,Q=keep(V,Q,cut);V,Q=clean(V,Q);W=weights(V,'jacket')
print('jacket',len(V),time.time()-t0,flush=True)
belt=np.exp(-((V[:,1]+.115-V[:,2]*.10)/.026)**2)
strap=np.exp(-((np.abs(V[:,0])-.098)/.022)**4)*(V[:,2]<.09)*sst(.0,.06,V[:,1]) 
back=sst(.05,.09,V[:,2])*sst(-.10,-.05,V[:,1])*sst(.17,.13,np.abs(V[:,0]))
outer=np.full(len(V),.075,F);outer=mix(outer,.0045,np.clip(np.maximum(belt*1.15,0),0,1));outer=np.minimum(outer,mix(.075,.006,np.clip(strap*1.2,0,1)));outer=np.minimum(outer,mix(.075,.012,back))
wr=np.zeros(len(V),F)
for i in(0,1):a,e,w,_=REST.J['arm',i];wr=np.maximum(wr,sst(L1+L2*.80,L1+L2*.90,(V-a)@norm(e-a))*(V[:,0]*(-1,1)[i]>.2))
outer=np.minimum(outer,mix(.075,.008,wr));cl=sst(.40,.43,V[:,1]);outer=np.minimum(outer,mix(.075,.026,cl))
def lens(m,d):
    k=np.full(len(m),1.03,F)
    for i in(0,1):
        a,e,w,_=REST.J['arm',i];u=norm(e-a);on=((m[:,0]*(-1,1)[i]>.19)).astype(F);k+=on*(.10*np.abs(d@u))
    k+=.05*np.abs(d[:,1])*(np.abs(m[:,0])<.2);return k
out={}
for n,p in zip('AB',POSES):
    X0,M=skin(V,W,p);C=collider(p,legs=1);X=settle(V,Q,X0,C,lens,steps=int(240*(.008/H)**.5),outer=outer,say=n);out[n]=X;print(time.time()-t0,flush=True)
np.savez('out/jacket.npz',V=V,Q=Q,W=W,A=out['A'],B=out['B'])
for n in'AB':
    X=out[n];ao,cv=cavity(X,Q);p=Part(X,Q,srgb(0xb23a1e),.7,ao=ao)
    render(p,f'out/j{n}1.png',(-1,.5,1.1),(0,.2,-.1),scale=1.1,w=700,h=800);render(p,f'out/j{n}2.png',(1,.3,-.9),(0,.2,-.1),scale=1.1,w=700,h=800)
