from PIL import Image
d=dict(idle=6,walk=8,run=8,atk=6,skill=8,hit=2,die=6,win=6,level=6)
rows=[["idle","hit"],["walk"],["run"],["atk"],["skill"],["die"],["win"],["level"]]
W,H=200,215
s=Image.new('RGB',(W*8,H*8),(150,178,120))
for r,ns in enumerate(rows):
    c=0
    for n in ns:
        for i in range(d[n]):
            im=Image.open(f'out/st-{n}{i}.png').crop((28,0,228,215)); s.paste(im,(c*W,r*H),im); c+=1
s.save('out/strip.png')
