pico-8 cartridge // http://www.pico-8.com
version 41
__lua__
-- xolotl: la batalla final
-- combate rpg con esquiva de balas
-- mover: wasd o flechas
-- aceptar: z / j / espacio
-- cancelar: x / k (mantener = lento)

-- teclas sdl para el teclado devkit
sc={w=26,a=4,s=22,d=7,j=13,k=14,sp=44}

function _init()
 poke(0x5f2d,1)
 kd={} kn={}
 newgame()
 st="title"
end

function newgame()
 php,phpmax=60,60
 bhp,bhpmax=400,400
 phase=1 turn=0 calm=0
 acts={0,0,0,0}
 tired=false finaldone=false
 items={{"taco",20},{"tamal",30},{"elote",25},{"pan de muerto",99}}
 bx0,by0,bx1,by1=6,62,121,98
 setbox(6,62,121,98)
 sx,sy=64,80 vy=0 blue=false
 inv=0 shake=0 bflash=0 bshk=0
 buls={} parts={} pops={}
 sel=1 cur=1 fr=0 et=0
 bossgone=false said4=false insoul=false
 newflav()
 music(-1)
end

function setbox(a,b,c,d)
 tx0,ty0,tx1,ty1=a,b,c,d
end

----------------------------
-- entrada
----------------------------
function updkeys()
 for k,v in pairs(sc) do
  local d=stat(28,v)
  kn[k]=d and not kd[k]
  kd[k]=d
 end
 while stat(30) do stat(31) end
end

dk={"a","d","w","s"}
function hold(i) return btn(i) or kd[dk[i+1]] end
function press(i) return btnp(i) or kn[dk[i+1]] end
function ok() return btnp(4) or kn.j or kn.sp end
function no() return btnp(5) or kn.k end
function slow() return btn(5) or kd.k end

----------------------------
-- texto
----------------------------
function wrap(s,w)
 local out,ln={},""
 for wd in all(split(s," ",false)) do
  if wd=="/" then
   add(out,ln) ln=""
  elseif #ln>0 and #ln+#wd+1>w then
   add(out,ln) ln=wd
  elseif #ln>0 then
   ln=ln.." "..wd
  else
   ln=wd
  end
 end
 add(out,ln)
 return out
end

-- lineas con "@" las dice xolotl
function talk(t,f)
 msgs=t mi=1 nxt=f st="msg"
 prepmsg()
end

function prepmsg()
 local s=msgs[mi]
 mboss=sub(s,1,1)=="@"
 if mboss then s=sub(s,2) end
 mlines=wrap(s,mboss and 9 or 26)
 mlen=0
 for l in all(mlines) do mlen=mlen+#l end
 tc=0
end

function upd_msg()
 if tc<mlen then
  tc=tc+0.5
  if tc%2==0 then sfx(mboss and 11 or 0,3) end
  if ok() then tc=mlen end
 elseif ok() then
  mi=mi+1
  if mi>#msgs then nxt() else prepmsg() end
 end
end

function drawlines(ls,x,y,n,c)
 for l in all(ls) do
  if n<=0 then return end
  print(sub(l,1,n),x,y,c)
  n=n-#l y=y+8
 end
end

flavs={
 "* xolotl arde en silencio.",
 "* el lago hierve a tu alrededor.",
 "* huele a ceniza y a flores / de cempasuchil.",
 "* la corona de xolotl brilla.",
 "* sientes el calor en tu alma."}
flavs2={
 "* las llamas tocan el cielo.",
 "* el agua del lago se evapora.",
 "* xolotl ruge. el suelo tiembla."}

function newflav()
 local s
 if spareable() then
  s="* xolotl ya no quiere pelear."
 elseif phase==2 then
  s=rnd(flavs2)
 else
  s=rnd(flavs)
 end
 flav=wrap(s,26) ftc=0
end

function spareable() return calm>=4 or tired end

----------------------------
-- bucle principal
----------------------------
function _update60()
 updkeys()
 fr=fr%7200+1
 -- caja animada
 bx0=lerp(bx0,tx0) by0=lerp(by0,ty0)
 bx1=lerp(bx1,tx1) by1=lerp(by1,ty1)
 if shake>0 then shake=shake-1 end
 if bflash>0 then bflash=bflash-1 end
 if bshk>0 then bshk=bshk-1 end
 if inv>0 then inv=inv-1 end
 updparts()
 if st=="title" then
  if ok() then
   sfx(2,3)
   st="none"
   music(0,0,7)
   talk({"@asi que / llegaste / hasta aqui.",
    "@soy xolotl. / guardian / del lago.",
    "@nadie / cruza mi / fuego.",
    "@prepara / tu alma!"},tomenu)
  end
 elseif st=="menu" then upd_menu()
 elseif st=="cur" then upd_sub()
 elseif st=="msg" then upd_msg()
 elseif st=="aim" then upd_aim()
 elseif st=="slash" then upd_slash()
 elseif st=="atk" then upd_atk()
 elseif st=="dead" then
  et=et+1
  if et>120 and ok() then newgame() music(0,0,7) tomenu() end
 elseif st=="dust" then
  et=et+1
  if et==90 then endtxt() end
 elseif st=="end" then
  et=et+1
  if et>60 and ok() then newgame() st="title" end
 end
end

function lerp(a,b)
 if abs(a-b)<0.5 then return b end
 return a+(b-a)*0.2
end

----------------------------
-- menu principal
----------------------------
btns={"luchar","actuar","objeto","piedad"}

function tomenu()
 st="menu" blue=false insoul=false
 buls={}
 setbox(6,62,121,98)
 newflav()
end

function upd_menu()
 ftc=ftc+0.5
 if press(0) then sel=(sel+2)%4+1 sfx(1,3) end
 if press(1) then sel=sel%4+1 sfx(1,3) end
 if ok() then
  sfx(2,3)
  if sel==1 then
   st="aim" ax=bx0+3
  elseif sel==4 then
   opts={"perdonar","huir"}
   st="cur" cur=1
  elseif sel==2 then
   opts={"revisar","hablar","cantar","acariciar"}
   st="cur" cur=1
  else
   opts={}
   for it in all(items) do add(opts,it[1]) end
   if #opts==0 then
    talk({"* no te quedan objetos."},tomenu)
   else
    st="cur" cur=1
   end
  end
 end
end

function upd_sub()
 if press(2) then cur=(cur-2)%#opts+1 sfx(1,3) end
 if press(3) then cur=cur%#opts+1 sfx(1,3) end
 if no() then st="menu" sfx(1,3) return end
 if ok() then
  sfx(2,3)
  if sel==2 then doact(cur)
  elseif sel==3 then doitem(cur)
  else domercy(cur) end
 end
end

function doact(i)
 local n=acts[i]+1
 acts[i]=n
 local t
 if i==1 then
  t={"* xolotl - atq 12 def 8",
   "* el ultimo guardian del / lago. su fuego nunca se / apaga."}
 elseif i==2 then
  if n==1 then
   calm=calm+1
   t={"* le dices que no quieres / pelear.",
    "@palabras. / todos / dicen eso."}
  elseif n==2 then
   calm=calm+1
   t={"* le hablas del lago, de / las flores y del agua / fria.",
    "@el lago... / lo / recuerdo."}
  else
   t={"* ya no sabes que mas / decirle."}
  end
 elseif i==3 then
  if n==1 then
   calm=calm+1
   t={"* cantas una cancion de / cuna del lago.",
    "@esa / cancion... / mi madre / la cantaba."}
  else
   t={"* tu voz tiembla. / no pasa nada."}
  end
 else
  if calm==3 then
   calm=calm+1
   t={"* acaricias sus branquias. / estan tibias.",
    "@...", "@hace mil / anos que / nadie me / tocaba."}
  elseif calm>3 then
   t={"* acaricias sus branquias. / xolotl sonrie."}
  else
   t={"* intentas acercarte, pero / el fuego te lo impide."}
  end
 end
 if calm==4 and not said4 then
  said4=true
  add(t,"* xolotl ya no quiere / pelear.")
 end
 talk(t,enemyturn)
end

function doitem(i)
 local it=items[i]
 deli(items,i)
 local h=min(it[2],phpmax-php)
 php=php+h
 sfx(5,3)
 local s="* recuperas "..h.." hp."
 if php==phpmax then s="* tus hp estan al maximo!" end
 talk({"* te comes el "..it[1]..".",s},enemyturn)
end

function domercy(i)
 if i==2 then
  talk({"* no hay a donde huir."},enemyturn)
 elseif spareable() then
  music(-1)
  talk({"* perdonas a xolotl.",
   "@...",
   "@por que? / te hice / tanto dano.",
   "@gracias. / por fin / puedo / descansar."},
   function() ending=1 st="end" et=0 sfx(5,3) end)
 else
  talk({"* xolotl no acepta tu / piedad.",
   "@piedad? / primero / sobrevive!"},enemyturn)
 end
end

----------------------------
-- luchar
----------------------------
function upd_aim()
 ax=ax+1.8
 if ok() or ax>bx1-3 then
  local c=(bx0+bx1)/2
  local d=abs(ax-c)
  local h=(bx1-bx0)/2
  dmg=flr((1-d/h)*34+rnd(4))
  if d<3 then dmg=55 end
  if ax>bx1-3 or dmg<3 then dmg=0 end
  st="slash" et=0
  sfx(4,3)
 end
end

function upd_slash()
 et=et+1
 if et==30 then
  if dmg>0 then
   bhp=max(0,bhp-dmg)
   bflash=20 bshk=30
   add(pops,{x=64,y=20,s=""..dmg,c=8,t=0})
   sfx(3,3)
  else
   add(pops,{x=56,y=20,s="fallo",c=6,t=0})
  end
 end
 if et>=100 then
  if bhp<=0 then
   music(-1)
   talk({"@asi que... / este es / el fin.",
    "@el lago... / es tuyo."},
    function()
     st="dust" et=0 bossgone=true sfx(8,3)
     for i=1,120 do
      add(parts,{x=40+rnd(48),y=4+rnd(52),
       vx=rnd(1)-0.5,vy=-rnd(1)-0.2,
       c=rnd({7,6,5,14}),l=60+rnd(80)})
     end
    end)
  elseif phase==1 and bhp<=bhpmax/2 then
   phase=2
   music(-1)
   shake=30
   talk({"@basta de / juegos.",
    "@ahora / veras mi / verdadero / fuego!"},
    function() music(8,0,7) enemyturn() end)
  else
   enemyturn()
  end
 end
end

----------------------------
-- turno enemigo
----------------------------
lines1={"@el fuego / no / perdona.","@sigues / de pie?",
 "@baila / entre las / llamas!","@el lago / es mio.",
 "@salta, / pequena / alma!"}
lines2={"@ardera / todo!","@no / puedes / ganar!",
 "@siente / mi furia!","@mas / rapido!","@arde! / arde!"}

function enemyturn()
 turn=turn+1
 local a,l
 if phase==2 and bhp<=bhpmax*0.25 and not finaldone then
  a=11 l="@este es / mi ultimo / fuego!!"
  finaldone=true
 elseif phase==1 then
  local i=(turn-1)%5+1
  a=i l=lines1[i]
 else
  local i=(turn-1)%5+1
  a=i+5 l=lines2[i]
 end
 if spareable() and not tired then l="@..." end
 atk=atks[a]
 local b=atk.box
 setbox(b[1],b[2],b[3],b[4])
 sx=(b[1]+b[3])/2 sy=(b[2]+b[4])/2
 if atk.soul then sy=b[4]-6 end
 blue=atk.blue vy=0 insoul=true
 talk({l},startatk)
end

function startatk()
 st="atk" et=0 buls={}
end

function upd_atk()
 et=et+1
 movesoul()
 local d=phase==1 and 1 or 1.35
 if et<atk.dur then atk.f(et,d) end
 updbuls()
 if et>=atk.dur+60 and st=="atk" then
  if atk==atks[11] then
   tired=true
   talk({"* xolotl apenas se sostiene.",
    "@ya... / no puedo / mas..."},tomenu)
  else
   tomenu()
  end
 end
end

function movesoul()
 local s=slow() and 0.5 or 1.1
 local dx,dy=0,0
 if hold(0) then dx=-s end
 if hold(1) then dx=s end
 if blue then
  local fl=by1-4
  vy=vy+0.13
  if sy>=fl and hold(2) then vy=-2.9 sfx(9,3) end
  if vy<-0.6 and not hold(2) then vy=-0.6 end
  dy=vy
 else
  if hold(2) then dy=-s end
  if hold(3) then dy=s end
 end
 sx=mid(bx0+4,sx+dx,bx1-4)
 sy=mid(by0+4,sy+dy,by1-4)
 if blue and (sy>=by1-4 or sy<=by0+4) then vy=max(vy,0) end
 if blue and sy>=by1-4 then vy=0 end
end

----------------------------
-- balas
----------------------------
function orb(x,y,vx,vy,r)
 return add(buls,{k=0,x=x,y=y,vx=vx,vy=vy,r=r or 2,t=0,l=900})
end
function bar(x,y,w,h,vx,vy)
 return add(buls,{k=1,x=x,y=y,w=w,h=h,vx=vx,vy=vy or 0,t=0,l=900})
end
function laser(p,hz)
 sfx(6,3)
 return add(buls,{k=2,x=p,y=p,hz=hz,vx=0,vy=0,t=0,l=62,wn=42,th=3})
end

function updbuls()
 for i=#buls,1,-1 do
  local b=buls[i]
  b.t=b.t+1
  if b.hm and b.t<b.hm then
   local dx,dy=sx-b.x,sy-b.y
   local m=dist(dx,dy)+0.01
   b.vx=b.vx*0.97+dx/m*0.05
   b.vy=b.vy*0.97+dy/m*0.05
  end
  if b.ay then b.vy=b.vy+b.ay end
  b.x=b.x+b.vx b.y=b.y+b.vy
  if b.k==2 and b.t==b.wn then sfx(7,3) shake=4 end
  if b.t>b.l or b.x<-40 or b.x>168 or b.y<-40 or b.y>168 then
   deli(buls,i)
  elseif hit(b) then
   hurt(phase==1 and 4 or 6)
   if st~="atk" then return end
  end
 end
end

function dist(dx,dy)
 local a,b=dx/8,dy/8
 return sqrt(a*a+b*b)*8
end

function hit(b)
 if b.k==0 then
  local r=b.r+1.5
  local dx,dy=b.x-sx,b.y-sy
  return abs(dx)<r and abs(dy)<r and dx*dx+dy*dy<r*r
 elseif b.k==1 then
  return sx+2>b.x and sx-2<b.x+b.w and sy+2>b.y and sy-2<b.y+b.h
 elseif b.t>b.wn then
  if b.hz then return abs(sy-b.y)<b.th+1.5 end
  return abs(sx-b.x)<b.th+1.5
 end
 return false
end

function hurt(n)
 if inv>0 then return end
 php=max(0,php-n)
 inv=60 shake=8
 sfx(3,3)
 if php<=0 then
  st="dead" et=0 music(-1) sfx(10,3)
  buls={}
  for i=1,6 do
   add(parts,{x=sx,y=sy,vx=rnd(2)-1,vy=-rnd(2),
    c=8,l=200,g=0.05,sh=true})
  end
 end
end

----------------------------
-- ataques
----------------------------
function boxw() return bx1-bx0 end

-- lluvia de fuego
function a_rain(t,d)
 if t%flr(9/d)==0 then
  local b=orb(bx0+4+rnd(boxw()-8),by0-4,rnd(0.4)-0.2,0.5*d+rnd(0.5))
  b.ay=0.006
 end
end

-- espiral desde el centro
function a_spiral(t,d)
 local cx,cy=(bx0+bx1)/2,(by0+by1)/2-6
 if t>40 and t%flr(7/d)==0 then
  for k=0,2 do
   local a=t/230*d+k/3
   orb(cx,cy,cos(a)*0.7*d,sin(a)*0.7*d)
  end
 end
end

-- muros con hueco
function a_walls(t,d)
 local p=flr(46/d)
 if t%p==0 then
  local g=12+(d>1 and 0 or 4)
  local gy=by0+6+rnd(by1-by0-12-g)
  local fromr=(t/p)%2==1 and d>1
  local x,v=bx0-6,0.8*d
  if fromr then x,v=bx1+1,-v end
  bar(x,by0-20,5,gy-by0+20,v)
  bar(x,gy+g,5,by1-gy-g+20,v)
 end
end

-- rayos de los ojos
function a_lasers(t,d)
 local p=flr(56/d)
 if t%p==10 then
  local hz=(t/p)%2<1
  laser(hz and sy or sx,hz)
  if d>1 then laser(hz and sx or sy, not hz) end
 end
 if t%40==0 then orb(bx0+rnd(boxw()),by0-4,0,0.6) end
end

-- alma azul: huesos de ceniza
function a_bones(t,d)
 local p=flr(52/d)
 if t%p==0 then
  local h=5+rnd(9)
  bar(bx1+2,by1-h,4,h+1,-0.9*d)
  if d>1 and rnd()<0.5 then
   bar(bx1+30,by0,4,10,-0.9*d)
  end
 end
end

-- orbes que te persiguen
function a_hunt(t,d)
 a_rain(t,d*0.6)
 if t%90==1 then
  local b=orb(rnd({bx0+4,bx1-4}),by0+4,0,0,3)
  b.hm=150
 end
end

-- ultimo fuego: de todo un poco
function a_final(t,d)
 if t<400 then a_spiral(t,0.9)
 else a_walls(t,1.2) end
 if t>200 then a_lasers(t,1) end
 if t%25==0 then orb(bx0+rnd(boxw()),by0-4,0,0.7) end
end

sq={34,60,94,100}
wide={14,64,114,100}
low={14,72,114,100}
atks={
 {f=a_rain,dur=420,box=sq},
 {f=a_spiral,dur=440,box=sq,soul=true},
 {f=a_walls,dur=420,box=wide},
 {f=a_lasers,dur=420,box=sq},
 {f=a_bones,dur=460,box=low,blue=true},
 {f=a_hunt,dur=480,box=sq},
 {f=a_spiral,dur=460,box=sq,soul=true},
 {f=a_walls,dur=460,box=wide},
 {f=a_lasers,dur=460,box=sq},
 {f=a_bones,dur=480,box=low,blue=true},
 {f=a_final,dur=900,box=wide,soul=true}}

----------------------------
-- particulas
----------------------------
function updparts()
 for i=#parts,1,-1 do
  local p=parts[i]
  p.x=p.x+p.vx p.y=p.y+p.vy
  p.vy=p.vy+(p.g or 0)
  p.l=p.l-1
  if p.l<=0 then deli(parts,i) end
 end
 for i=#pops,1,-1 do
  local p=pops[i]
  p.t=p.t+1
  if p.t>70 then deli(pops,i) end
 end
 -- chispas de fuego en fase 2
 if phase==2 and not bossgone and fr%3==0 and st~="end" then
  add(parts,{x=34+rnd(60),y=44+rnd(10),vx=rnd(0.4)-0.2,
   vy=-0.4-rnd(0.6),c=rnd({8,9,10}),l=40})
 end
end

----------------------------
-- dibujo
----------------------------
function _draw()
 cls(0)
 local ox=0
 if shake>0 then ox=rnd(4)-2 camera(ox,rnd(4)-2) end
 if st=="title" then drawtitle() camera() return end
 if st=="end" then drawend() camera() return end
 if st=="dead" then drawdead() camera() return end
 if not bossgone then drawboss() end
 drawparts()
 drawbox()
 drawhud()
 -- burbuja de dialogo
 if st=="msg" and mboss then
  rectfill(86,6,126,48,7)
  line(84,26,86,24,7) line(84,26,86,28,7)
  drawlines(mlines,89,9,flr(tc),0)
 end
 for p in all(pops) do
  local y=p.y-min(p.t,10)
  print(p.s,p.x-#p.s*2+1,y+1,0)
  print(p.s,p.x-#p.s*2,y,p.c)
  if p.c==8 then
   rectfill(44,y+8,84,y+11,8)
   rectfill(44,y+8,44+40*bhp/bhpmax,y+11,11)
  end
 end
 camera()
end

function drawparts()
 for p in all(parts) do
  if p.sh then
   rectfill(p.x,p.y,p.x+1,p.y+1,p.c)
  else
   pset(p.x,p.y,p.c)
  end
 end
end

function heart(x,y,c)
 local hs={"0110110","1111111","1111111","0111110","0011100","0001000"}
 for j=1,6 do
  for i=1,7 do
   if sub(hs[j],i,i)=="1" then pset(x+i-4,y+j-4,c) end
  end
 end
end

function drawbox()
 rectfill(bx0,by0,bx1,by1,0)
 rect(bx0,by0,bx1,by1,7)
 rect(bx0-1,by0-1,bx1+1,by1+1,7)
 if st=="menu" then
  drawlines(flav,bx0+5,by0+5,flr(ftc),7)
 elseif st=="cur" then
  for i=1,#opts do
   local c=7
   if sel==4 and i==1 and spareable() then c=10 end
   print("* "..opts[i],bx0+16,by0+2+i*7,c)
  end
  heart(bx0+9,by0+4+cur*7,8)
 elseif st=="msg" and not mboss then
  drawlines(mlines,bx0+5,by0+5,flr(tc),7)
 elseif st=="aim" or st=="slash" then
  drawaim()
 end
 if insoul then
  clip(bx0+1,by0+1,bx1-bx0-1,by1-by0-1)
  drawbuls()
  clip()
  if inv==0 or fr%8<4 then
   heart(sx,sy,blue and 12 or 8)
  end
 end
end

function drawaim()
 local c=(bx0+bx1)/2
 local y0,y1=by0+6,by1-6
 for i=bx0+4,bx1-4,4 do
  local d=abs(i-c)/(bx1-bx0)
  local col=d<0.08 and 11 or d<0.25 and 3 or d<0.4 and 9 or 2
  line(i,y0+abs(i-c)/6,i,y1-abs(i-c)/6,col)
 end
 local cc=7
 if st=="slash" and et%6<3 then cc=0 end
 rectfill(ax-1,y0-2,ax+1,y1+2,cc)
 rect(ax-2,y0-3,ax+2,y1+3,0)
 if st=="slash" and et<30 then
  -- tajo sobre el jefe
  local k=et/30
  line(50,10+k*30,78,10+k*30-28*(1-k),8)
  line(51,10+k*30,79,10+k*30-28*(1-k),9)
 end
end

function drawbuls()
 for b in all(buls) do
  if b.k==0 then
   local c=({8,9,10})[flr(b.t/4)%3+1]
   if b.hm then c=fr%4<2 and 14 or 2 end
   circfill(b.x,b.y,b.r,c)
   pset(b.x,b.y-1,7)
  elseif b.k==1 then
   rectfill(b.x,b.y,b.x+b.w-1,b.y+b.h-1,7)
   rect(b.x,b.y,b.x+b.w-1,b.y+b.h-1,6)
  else
   local w,c=0,(b.t%6<3) and 10 or 9
   if b.t>b.wn then w=b.th+(b.t%4<2 and 1 or 0) c=7 end
   if b.hz then
    rectfill(0,b.y-w,127,b.y+w,c)
    if w>0 then line(0,b.y-w,127,b.y-w,9) line(0,b.y+w,127,b.y+w,9) end
   else
    rectfill(b.x-w,0,b.x+w,127,c)
    if w>0 then line(b.x-w,0,b.x-w,127,9) line(b.x+w,0,b.x+w,127,9) end
   end
  end
 end
end

function drawhud()
 print("tu   nv 20",4,106,7)
 print("hp",48,106,7)
 rectfill(58,105,58+40,111,8)
 if php>0 then rectfill(58,105,58+40*php/phpmax,111,10) end
 print(php.."/"..phpmax,102,106,7)
 for i=1,4 do
  local x=(i-1)*32
  local on=(st=="menu" or st=="cur") and sel==i
  local c=on and 10 or 9
  rect(x,114,x+31,124,c)
  if on then heart(x+4,119,8) print(btns[i],x+8,117,c)
  else print(btns[i],x+5,117,c) end
 end
end

function drawboss()
 local cx=64
 if bshk>0 then cx=cx+sin(bshk/6)*3 end
 local cy=26+sin(fr/180)*2
 local p2=phase==2
 if bflash>0 and fr%4<2 then for i=1,15 do pal(i,7) end end
 -- aura
 if p2 then
  for i=0,5 do
   local a=fr/120+i/6
   circfill(cx+cos(a)*24,cy+6+sin(a)*10,5+sin(fr/30+i)*2,2)
  end
 end
 -- cuerpo y brazos
 ovalfill(cx-11,cy+8,cx+11,cy+30,2)
 ovalfill(cx-10,cy+8,cx+10,cy+28,14)
 ovalfill(cx-5,cy+14,cx+5,cy+26,15)
 circfill(cx-13,cy+20,3,14)
 circfill(cx+13,cy+20,3,14)
 if p2 then
  for s=-1,1,2 do
   local fx=cx+s*14
   circfill(fx,cy+15,3,8)
   circfill(fx,cy+14,2,9)
   pset(fx,cy+12-fr%3,10)
  end
 end
 -- branquias
 for s=-1,1,2 do
  for g=0,2 do
   local ang=0.04+g*0.11
   local px,py=cx+s*13,cy-4+g*4
   for k=1,5 do
    local w=sin(fr/40+g*0.3+k*0.1)*1.5
    local gx=cx+s*(13+k*3.2*cos(ang))
    local gy=cy-4+g*4-k*3.2*sin(ang)+w
    local c=k>2 and 8 or 2
    if p2 then c=({8,9,10})[(flr(fr/5)+k+g)%3+1] end
    line(px,py,gx,gy,c)
    line(px,py-1,gx,gy-1,c)
    pset(gx,gy-2,k>2 and 14 or 8)
    pset(gx+s,gy+1,k>2 and 14 or 8)
    px,py=gx,gy
   end
   circfill(px,py,1,p2 and 10 or 8)
  end
 end
 -- cabeza
 ovalfill(cx-19,cy-12,cx+19,cy+13,2)
 ovalfill(cx-18,cy-12,cx+18,cy+11,14)
 ovalfill(cx-14,cy-11,cx+10,cy-5,15)
 -- corona
 rectfill(cx-9,cy-15,cx+9,cy-12,10)
 for i=-1,1 do
  line(cx+i*7-2,cy-15,cx+i*7,cy-20,10)
  line(cx+i*7+2,cy-15,cx+i*7,cy-20,10)
  line(cx+i*7-1,cy-15,cx+i*7+1,cy-15,10)
 end
 pset(cx,cy-14,p2 and 8 or 12)
 -- ojos
 for s=-1,1,2 do
  local ex=cx+s*9
  if spareable() then
   line(ex-2,cy-1,ex,cy-3,0) line(ex,cy-3,ex+2,cy-1,0)
  else
   circfill(ex,cy-1,3,0)
   if p2 then
    circfill(ex,cy-1,1,8+flr(fr/8)%2)
   else
    pset(ex-1,cy-2,7)
   end
  end
  pset(ex+s*2,cy+3,8)
 end
 -- boca
 if st=="msg" and mboss and tc<mlen and fr%10<5 then
  ovalfill(cx-5,cy+3,cx+5,cy+8,0)
  line(cx-3,cy+7,cx+3,cy+7,8)
 else
  line(cx-7,cy+4,cx-3,cy+6,0)
  line(cx-3,cy+6,cx+3,cy+6,0)
  line(cx+3,cy+6,cx+7,cy+4,0)
 end
 pal()
end

function drawtitle()
 drawboss()
 drawparts()
 local s=chr(6).."w"..chr(6).."t".."xolotl"
 print(s,41,71,2)
 print(s,40,70,8)
 print("la batalla final",32,86,9)
 if fr%60<40 then print("pulsa z o espacio",30,100,7) end
 print("mover: wasd/flechas",26,112,6)
 print("z/espacio: aceptar  x: volver",6,120,5)
end

function drawdead()
 if et<60 then
  if et<30 then heart(sx,sy,8)
  else
   heart(sx,sy,8)
   line(sx,sy-2,sx-1,sy,0) line(sx-1,sy,sx+1,sy+1,0)
  end
 else
  drawparts()
 end
 if et>100 then
  local s=chr(6).."w"..chr(6).."t".."game over"
  print(s,28,40,7)
  print("no te rindas...",34,70,6)
  print("el lago te necesita.",24,80,6)
  if fr%60<40 then print("z: intentar de nuevo",24,100,7) end
 end
end

function endtxt()
 ending=2 st="end" et=0
end

function drawend()
 if ending==1 then
  rectfill(0,0,127,127,1)
  drawboss()
  print("final pacifico",36,72,10)
  print("perdonaste a xolotl.",24,84,7)
  print("ganaste 0 exp... y un amigo.",8,94,7)
 else
  drawparts()
  heart(64,40,8)
  print("final de fuego",36,72,8)
  print("el guardian se hizo ceniza.",10,84,7)
  print("el lago quedo en silencio.",12,94,6)
 end
 if et>60 and fr%60<40 then print("z: volver a jugar",30,112,6) end
end
__sfx__
000100003233000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000
000200002d43034425000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000
0003000030440374403c4350000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000
00030000246731e263186551463500000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000
00020000326712e6712a66126661226511e6511a64116641000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000
000400003005034050370503c0503f035000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000
000400002873228732287322873228732287322873228732000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000
0004000018670162701466012655106350e6250000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000
000600002c2622a26228262262622426222262202621e2621c2621a26218262162621423212232102320e2320a645000000000000000000000000000000000000000000000000000000000000000000000000000
000200001e341263312c3250000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000
000600002d3600000000000216731e6551c6350000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000
000200001a2401a225000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000
001000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000
001000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000
001000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000
001000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000
000e000002150000000e1500000002150000000e1500000002150000000e1500000009150000000c1500000002150000000e1500000002150000000e1500000002150000000e1500000009150000000c15000000
000e000000150000000a1500000000150000000a1500000000150000000a150000000515000000081500000000150000000a1500000000150000000a1500000000150000000a1500000005150000000815000000
000e000000150000000c1500000000150000000c1500000000150000000c1500000007150000000a1500000000150000000c1500000000150000000c1500000000150000000c1500000007150000000a15000000
000e00000015000000091500000000150000000915000000001500000009150000000415000000071500000000150000000915000000001500000009150000000015000000091500000004150000000715000000
000e00002644026440264402644021440214402644026440294402944029440294402844028440264402644024440244402644026440264402644026440264402144021440214402144021440214402144000000
000e00002644026440264402644022440224402644026440294402944029440294402b4402b440294402944028440284402644026440264402644026440264402944029440294402944029440294402944000000
000e000028440284402844028440244402444028440284402b4402b4402b4402b4402d4402d4402b4402b44029440294402844028440284402844028440284402444024440244402444024440244402444000000
000e00002544025440254402544021440214402544025440284402844028440284402b4402b440294402944028440284402844028440264402644026440264402544025440254402544025440254402544000000
000e00000e663000003c6250000022655000003c625000000e663000000e6630000022655000003c6253c6250e663000003c6250000022655000003c625000000e663000000e663000002265500000226553c625
001000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000
001000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000
001000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000
001000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000
001000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000
001000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000
001000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000
000a000002250022500e2500225002250022500e2500225002250022500e2500225002250022500e2500225002250022500e2500225002250022500e2500225002250022500e2500225002250022500e25002250
000a000000250002500a2500025000250002500a2500025000250002500a2500025000250002500a2500025000250002500a2500025000250002500a2500025000250002500a2500025000250002500a25000250
000a000000250002500c2500025000250002500c2500025000250002500c2500025000250002500c2500025000250002500c2500025000250002500c2500025000250002500c2500025000250002500c25000250
000a00000025000250092500025000250002500925000250002500025009250002500025000250092500025000250002500925000250002500025009250002500025000250092500025000250002500925000250
000a00002d3402d3402b3402b3402934029340283402834029340293402934029340263402634026340263402634026340283402834029340293402d3402d3403234032340323403234030340303402d3402d340
000a00002e3402e3402d3402d3402b3402b34029340293402b3402b3402b3402b34026340263402634026340263402634029340293402e3402e34032340323403534035340353403534034340343403234032340
000a00003434034340323403234030340303402b3402b34030340303403034030340343403434034340343403734037340373403734035340353403434034340303403034030340303402b3402b3402b3402b340
000a000031340313403134031340343403434034340343402d3402d3402d3402d3403134031340343403434039340393403934039340393403934039340393403734037340353403534034340343403134031340
000a00000e663000003c6253c62522655000003c6250e6630e663000003c6253c62522655000003c6253c6250e663000003c6253c62522655000003c6250e6630e663000003c6252265522655000002265522655
001000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000
001000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000
001000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000
001000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000
001000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000
001000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000
001000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000
001000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000
001000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000
001000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000
001000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000
001000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000
001000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000
001000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000
001000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000
001000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000
001000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000
001000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000
001000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000
001000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000
001000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000
001000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000
001000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000
__music__
01 10141844
00 11151844
00 12161844
02 13171844
00 41424344
00 41424344
00 41424344
00 41424344
01 20242844
00 21252844
00 22262844
02 23272844

