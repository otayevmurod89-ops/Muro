"""python scripts/banner.py <blender png 2560x1440> <out.jpg>: colour and text for the channel banner; everything vital lies in the middle 1546x423"""
import sys,numpy as np; from PIL import Image,ImageDraw,ImageFont,ImageFilter
im=Image.open(sys.argv[1]).convert('RGB'); a=np.asarray(im,np.float32)/255; a=np.clip((a-.02)/.94,0,1); a=a+.45*(a*a*(3-2*a)-a); y=(a@np.array([.2126,.7152,.0722],np.float32))[...,None]; a=np.clip(y+(a-y)*1.3,0,1)
I=Image.fromarray((a*255).astype(np.uint8)).filter(ImageFilter.UnsharpMask(1.6,60,2)).convert('RGBA')
F=lambda z: ImageFont.truetype('public/fonts/Poppins-Bold.ttf',z); L=Image.new('RGBA',I.size); d=ImageDraw.Draw(L); x=528
def fit(s,w): 
    z=20
    while d.textlength(s,font=F(z+1))<=w: z+=1
    return z
W=600; z1=fit('CENTURY',W-20)
sh=Image.new('RGBA',I.size); e=ImageDraw.Draw(sh)
rows=[('WRONG',595,z1,'#ffffff'),('CENTURY',718,z1,'#ffc62e')]
for s,yy,z,c in rows: e.text((x+6,yy+10),s,font=F(z),fill=(0,0,0,190),anchor='lm',stroke_width=16,stroke_fill=(0,0,0,190))
I=Image.alpha_composite(I,sh.filter(ImageFilter.GaussianBlur(9)))
for s,yy,z,c in rows: d.text((x,yy),s,font=F(z),fill=c,anchor='lm',stroke_width=13,stroke_fill='#1a1006')
t='2 NEW DISASTERS EVERY DAY'; z=fit(t,W-64); d.rounded_rectangle([x-8,812,x+W-12,886],24,fill='#d3121a'); d.text((x-8+(W-4)/2,849),t,font=F(z),fill='#fff',anchor='mm')
I=Image.alpha_composite(I,L).convert('RGB'); I.save(sys.argv[2],quality=94); print(I.size,z1,z)
I.crop((507,508,2053,931)).save('/tmp/claude-0/s/609987261483/scratchpad/bn_m.jpg'); I.crop((0,508,2560,931)).save('/tmp/claude-0/s/609987261483/scratchpad/bn_d.jpg')
