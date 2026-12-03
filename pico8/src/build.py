# genera ../xolotl.p8 a partir de xolotl.lua + sonidos y musica
import re, os
here=os.path.dirname(os.path.abspath(__file__))
code=open(os.path.join(here,'xolotl.lua')).read()

NOTE={'c':0,'c#':1,'d':2,'d#':3,'e':4,'f':5,'f#':6,'g':7,'g#':8,'a':9,'bb':10,'b':11}
def pit(n):  # "d5" -> pitch, c5=36
    m=re.match(r'([a-g]#?b?)(\d)',n)
    return NOTE[m.group(1)]+12*(int(m.group(2))-2)

def sfxline(notes,speed,ls=0,le=0):
    # notes: list of (pitch,wave,vol,fx) or None
    out='%02x%02x%02x%02x'%(0,speed,ls,le)
    notes=(notes+[None]*32)[:32]
    for n in notes:
        if n is None: out+='00000'
        else:
            p,w,v,f=n
            out+='%02x%x%x%x'%(max(0,min(63,p)),w,v,f)
    return out

def melody(s,wave,vol):
    # tokens: note, "." holds previous, "-" rest
    res=[];cur=None
    for t in s.split():
        if t=='-': cur=None; res.append(None)
        elif t=='.': res.append(cur)
        else: cur=(pit(t),wave,vol,0); res.append(cur)
    return res

sfx={}
# efectos
sfx[0]=sfxline([(50,3,3,0)],1)                      # texto
sfx[1]=sfxline([(45,4,3,0),(52,4,2,5)],2)          # mover cursor
sfx[2]=sfxline([(48,4,4,0),(55,4,4,0),(60,4,3,5)],3) # aceptar
sfx[3]=sfxline([(36,6,7,3),(30,2,6,3),(24,6,5,5),(20,6,3,5)],3) # dano
sfx[4]=sfxline([(50-i*4,6,7-i//2,1) for i in range(8)],2)     # tajo
sfx[5]=sfxline([(48,0,5,0),(52,0,5,0),(55,0,5,0),(60,0,5,0),(64-1,0,3,5)],4) # curar
sfx[6]=sfxline([(40,7,3,2)]*8,4)                   # aviso rayo
sfx[7]=sfxline([(24,6,7,0),(22,2,7,0),(20,6,6,0),(18,6,5,5),(16,6,3,5),(14,6,2,5)],4) # rayo
sfx[8]=sfxline([(44-i*2,2,6 if i<12 else 3,2) for i in range(16)]+[(10,6,4,5)],6) # muerte jefe
sfx[9]=sfxline([(30,3,4,1),(38,3,3,1),(44,3,2,5)],2) # salto
sfx[10]=sfxline([(45,3,6,0),None,None,(33,6,7,3),(30,6,5,5),(28,6,3,5)],6) # alma rota
sfx[11]=sfxline([(26,2,4,0),(26,2,2,5)],2)         # voz de xolotl

def bass(root,patt,vol=5,wave=1):
    r=pit(root)
    return [(r+o,wave,vol,0) if o is not None else None for o in patt]

def drums(p):
    m={'k':(14,6,6,3),'s':(34,6,5,5),'h':(60,6,2,5),'.':None}
    return [m[c] for c in p]

# fase 1: re menor, sib, do, la
b1=[0,None,12,None,0,None,12,None,0,None,12,None,7,None,10,None]*2
sfx[16]=sfxline(bass('d2',b1),14)
sfx[17]=sfxline(bass('bb1',b1),14)
sfx[18]=sfxline(bass('c2',b1),14)
sfx[19]=sfxline(bass('a1',b1),14)
mw,mv=4,4
sfx[20]=sfxline(melody('d5 . . . a4 . d5 . f5 . . . e5 . d5 . c5 . d5 . . . . . a4 . . . . . . -',mw,mv),14)
sfx[21]=sfxline(melody('d5 . . . bb4 . d5 . f5 . . . g5 . f5 . e5 . d5 . . . . . f5 . . . . . . -',mw,mv),14)
sfx[22]=sfxline(melody('e5 . . . c5 . e5 . g5 . . . a5 . g5 . f5 . e5 . . . . . c5 . . . . . . -',mw,mv),14)
sfx[23]=sfxline(melody('c#5 . . . a4 . c#5 . e5 . . . g5 . f5 . e5 . . . d5 . . . c#5 . . . . . . -',mw,mv),14)
sfx[24]=sfxline(drums('k.h.s.h.k.k.s.hhk.h.s.h.k.k.s.sh'),14)

# fase 2: mas rapido
b2=[0,0,12,0]*8
sfx[32]=sfxline(bass('d2',b2,5,2),10)
sfx[33]=sfxline(bass('bb1',b2,5,2),10)
sfx[34]=sfxline(bass('c2',b2,5,2),10)
sfx[35]=sfxline(bass('a1',b2,5,2),10)
mw,mv=3,4
sfx[36]=sfxline(melody('a5 . g5 . f5 . e5 . f5 . . . d5 . . . d5 . e5 . f5 . a5 . d6 . . . c6 . a5 .',mw,mv),10)
sfx[37]=sfxline(melody('bb5 . a5 . g5 . f5 . g5 . . . d5 . . . d5 . f5 . bb5 . d6 . f6 . . . e6 . d6 .',mw,mv),10)
sfx[38]=sfxline(melody('e6 . d6 . c6 . g5 . c6 . . . e6 . . . g6 . . . f6 . e6 . c6 . . . g5 . . .',mw,mv),10)
sfx[39]=sfxline(melody('c#6 . . . e6 . . . a5 . . . c#6 . e6 . a6 . . . . . . . g6 . f6 . e6 . c#6 .',mw,mv),10)
sfx[40]=sfxline(drums('k.hhs.hkk.hhs.hhk.hhs.hkk.hss.ss'),10)

lines=[]
empty=sfxline([],16)
for i in range(64): lines.append(sfx.get(i,empty))

def mus(flag,a,b,c):
    return '%02x %02x%02x%02x%02x'%(flag,a,b,c,0x44)
E='00 41424344'
music=[mus(1,16,20,24),mus(0,17,21,24),mus(0,18,22,24),mus(2,19,23,24),E,E,E,E,
       mus(1,32,36,40),mus(0,33,37,40),mus(0,34,38,40),mus(2,35,39,40)]

out='pico-8 cartridge // http://www.pico-8.com\nversion 41\n__lua__\n'+code.rstrip()+'\n'
out+='__sfx__\n'+'\n'.join(lines)+'\n'
out+='__music__\n'+'\n'.join(music)+'\n\n'
open(os.path.join(here,'..','xolotl.p8'),'w').write(out)

# conteo aproximado de tokens de pico-8
src=re.sub(r'--[^\n]*','',code)
toks=re.findall(r'"(?:\\.|[^"\\])*"|0x[0-9a-fA-F.]+|\d+\.?\d*|[A-Za-z_]\w*|==|~=|!=|<=|>=|\.\.|[-+*/%^#<>=(){}\[\],.:;]',src)
free={',', '.', ':', ';', ')', ']', '}', 'end', 'local'}
n=sum(1 for t in toks if t not in free)
print('tokens aprox:',n,' caracteres:',len(code))
