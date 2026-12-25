import sys
from PIL import Image
im=[Image.open(f'out/{n}.png').convert('RGB') for n in sys.argv[3:]];c=int(sys.argv[1]);w,h=im[0].size;s=float(sys.argv[2]);w,h=int(w*s),int(h*s);o=Image.new('RGB',(c*w,-(-len(im)//c)*h));[o.paste(m.resize((w,h),3),((i%c)*w,(i//c)*h)) for i,m in enumerate(im)];o.save('out/sheet.png')
