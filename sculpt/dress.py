from cloth import *
import sys
kind,n=sys.argv[1],int(sys.argv[2]);hs,st={'jacket':([.014,.009,.0056],[170,60,22]),'pants':([.014,.009,.0060],[170,60,24]),'sleeve':([.012,.0075,.0045,.0032],[170,70,30,16])}[kind]
V,Q,W,X=dress(kind,POSES[n],hs,st,kind+'AB'[n]);np.savez(f'out/{kind}{"AB"[n]}.npz',V=V,Q=Q,W=W,X=X)
p=Part(X,Q,srgb(0xb23a1e if kind!='pants' else 0x3a4046),.75,ao=cavity(X,Q)[0]);c=(0,.2,-.1) if kind!='pants' else (0,-.6,-.05);e=(1,.35,1) if kind=='sleeve' else (-1,.5,1.1)
render(p,f'out/{kind[0]}{"AB"[n]}1.png',e,c,scale=1.1,w=700,h=800);render(p,f'out/{kind[0]}{"AB"[n]}2.png',(1,.3,-.9),c,scale=1.1,w=700,h=800);print('done',kind,n)
