# contact sheet: python3 -I sheet.py out.png cols cropW cropH scale img...
import sys
from PIL import Image
out,cols,cw,ch,sc=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]),float(sys.argv[5])
ims=[Image.open(p).convert('RGB') for p in sys.argv[6:]]
w,h=int(cw*sc),int(ch*sc); g=14
rows=(len(ims)+cols-1)//cols
S=Image.new('RGB',(cols*w+(cols+1)*g,rows*h+(rows+1)*g),(120,120,128))
for i,im in enumerate(ims):
    im=im.crop((0,0,min(cw,im.width),min(ch,im.height)))
    im=im.resize((int(im.width*sc),int(im.height*sc)),Image.LANCZOS)
    S.paste(im,(g+(i%cols)*(w+g),g+(i//cols)*(h+g)))
S.save(out)
