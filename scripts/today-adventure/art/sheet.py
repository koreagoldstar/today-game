from PIL import Image
import sys
S=420
s=Image.new('RGB',(S*5,S*2),(150,178,120))
for r,k in enumerate(('bare','full')):
    for c,d in enumerate((0,45,90,135,180)):
        i=Image.open(f'out/look-{k}-{d}.png'); s.paste(i,(c*S,r*S),i)
s.save('out/look.png')
m=s.resize((S*5*88//190,S*2*88//190),Image.LANCZOS);m.save('out/look-s.png')
