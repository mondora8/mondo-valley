import sys
from PIL import Image
o,cols,*f=sys.argv[1:];cols=int(cols);I=[Image.open(x).convert('RGB') for x in f];w,h=I[0].size;s=Image.new('RGB',(w*cols,h*-(-len(I)//cols)))
for i,x in enumerate(I):s.paste(x.resize((w,h)),(i%cols*w,i//cols*h))
s.thumbnail((2000,2000));s.save(o)
