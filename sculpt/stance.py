"""How the finished suit looks in a real climbing stance (one leg up, one down), skinned the way the game does it."""
from suit import *
import sys
def stance(p,b,hands,feet,f):
    ps=Pose(hands,feet);D=blend(p,b['DA'],b['XB'],b['side'],f);q=p.copy();q.V=wear(p.V,D,p.W,ps);q.N=vnorm(q.V,p.Q);return q
if __name__=='__main__':
    p=load('suit');b=np.load('out/suit_b.npz');q=stance(p,b,(HI['hands'][0],LO['hands'][0]),(A(.19,-.62,-.29),A(.19,-.96,-.25)),(0.,1.,.92,.12))
    k=float(sys.argv[1]) if len(sys.argv)>1 and sys.argv[1][0]!='-' else .62
    render(q,'out/s1.png',(.15,-.1,1),(0,-.28,0),scale=k,w=700,h=700);q=stance(p,b,(np.asarray(HI['hands'][0])*.5+np.asarray(LO['hands'][0])*.5,np.asarray(HI['hands'][0])*.75+np.asarray(LO['hands'][0])*.25),(A(.19,-.78,-.28),A(.19,-.80,-.25)),(.5,.25,.5,.45));render(q,'out/s2.png',(-.75,.15,1),(0,.05,-.1),scale=.8,w=700,h=700)
    from PIL import Image;a=Image.new('RGB',(1400,700));a.paste(Image.open('out/s1.png'),(0,0));a.paste(Image.open('out/s2.png'),(700,0));a.save('out/s.png')
