# Setzt /tmp/z_rb_0.png … zu einem Bild /tmp/b.png zusammen: python3 pruefung/collage.py <Anzahl>
import sys
from PIL import Image
n=int(sys.argv[1]);I=[Image.open(f'/tmp/z_rb_{i}.png').convert('RGB') for i in range(n)];w,h=I[0].size
o=Image.new('RGB',(w*2,h*((n+1)//2)))
for i,a in enumerate(I): o.paste(a,(i%2*w,i//2*h))
o=o.resize((o.width*3//5,o.height*3//5));o.save('/tmp/b.png')
