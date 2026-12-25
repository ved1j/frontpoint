from cloth import *
import sys,time
kind,n=sys.argv[1],int(sys.argv[2]);t=time.time();V,Q,W,X=dress(kind,POSES[n],[.014,.009],[160,60],kind+'AB'[n]);print(time.time()-t);p=Part(X,Q,srgb(0xb23a1e if kind=='jacket' else 0x3a4046),.75,ao=cavity(X,Q)[0])
c=(0,.2,-.1) if kind=='jacket' else (0,-.6,-.05)
render(p,f'out/{kind[0]}{"AB"[n]}1.png',(-1,.5,1.1),c,scale=1.1,w=700,h=800);render(p,f'out/{kind[0]}{"AB"[n]}2.png',(1,.3,-.9),c,scale=1.1,w=700,h=800)
