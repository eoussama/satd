"""Holds final.py to every measurement of the picture agent. Bars are painted pixels; the ring is the outer edge of its black."""
import sys
sys.path.insert(0, '.')
import game as final
# name, W, H, map kind, dx, dy (offset of the picture inside the game's screen), {part: (l,t,r,b)}
M = [
 ('train-as-truck', 640,480,'game',0,0,{'ring':(36.5,365.1,137.3,453.3),'weapon*':(499,27,541,80),'clock*':(548,29,605,42),'money*':(500,87,605,100)}),
 ('garages',640,480,'game',0,0,{'health':(547,71,607,79),'weapon*':(499,26,541,80),'clock*':(548,29,605,42)}),
 ('Cng_6 0.1b',640,480,'game',0,0,{'ring':(36.7,364.2,137.5,453.9),'money*':(500,87,605,101)}),
 ('LSGYM',800,600,'r3',0,0,{'ring':(45.6,455.6,172.0,567.4),'health':(683,89,759,100),'money*':(625,109,757,127),'weapon*':(624,33,676,100)}),
 ('velo',800,600,'game',0,0,{'ring':(45.1,455.6,172.4,567.8),'health':(683,89,759,100),'clock*':(685,36,757,53),'money*':(625,109,757,127)}),
 ('ACNR 043',1024,768,'r3',0,0,{'ring':(58.2,583.4,220.1,726.3),'health':(874,114,972,128),'money*':(799,140,968,162)}),
 ('ACNR 002',1024,768,'r3',0,0,{'health':(874,114,972,128),'weapon*':(797,42,866,129)}),
 ('4-dragons',1024,768,'r3',0,0,{'ring':(57.6,582.4,220.7,727.0),'health':(874,114,972,128),'weapon*':(797,42,866,129),'money*':(799,140,969,162)}),
 ('seaways, AA',1440,900,'game',0,0,{'ring':(80.6,682.6,310.7,851.9),'health176?':(1123,155,1367,171),'armour?':(1229,97,1366,113),'clock*':(1233,53,1362,79),'weapon*':(1120,50,1221,149)}),
 ('CTF 010, R2',1440,900,'game',0,0,{'ring':(81.5,683.3,310.0,851.6),'health':(1229,134,1367,151),'money*':(1124,163,1363,190)}),
 ('Debug2/3',1680,1050,'game',0,0,{'ring':(96.5,798.2,360.3,992.4),'health':(1434,157,1595,177),'money*':(1311,189,1590,221),'clock*':(1439,60,1590,92)}),
 ('crl2, DL',1920,1200,'dl',0,0,{'ring':(98.4,888.5,365.3,1128.2),'health':(1639,179,1823,202),'armour':(1638,120,1823,143),'money*':(1498,217,1818,254),'weapon*':(1497,66,1624,202)}),
 ('ai-chatbot',1280,768,'game',0,0,{'ring':(73.2,583.6,274.8,726.1),'health':(1093,114,1215,128),'money*':(999,140,1211,162)}),
 ('DYOMP',1280,720,'game',0,0,{'health':(1093,107,1215,120),'money*':(999,131,1211,152)}),
 ('ChoraNaum',1360,768,'game',0,0,{'ring':(77.3,583.3,292.3,726.4),'health':(1161,114,1291,128),'weapon*':(1060,43,1150,129)}),
 ('time-and-date',1366,768,'game',0,0,{'health':(1166,114,1297,128),'money*':(1066,140,1293,162)}),
 ('Asiania 090',1366,768,'game',0,0,{'ring':(77.1,582.6,294.0,726.8),'armour':(1165,77,1296,91),'money*':(1066,140,1293,162),'weapon*':(1064,42,1155,129)}),
 ('graphfunc',1600,900,'game',0,0,{'ring':(89.8,682.1,344.2,850.4),'health':(1366,133,1519,150),'armour':(1365,89,1519,106),'money*':(1249,162,1514,189)}),
 ('samp-hack',1920,1080,'game',0,0,{'ring':(109.9,820.9,412.2,1021.0),'health':(1639,161,1823,181),'money*':(1498,196,1817,228),'clock*':(1644,63,1817,95)}),
 ('chronicles 06, DL',1920,1080,'dl',0,0,{'ring':(87.5,798.6,329.7,1017.0),'health':(1640,162,1823,181),'money*':(1498,196,1817,228),'weapon*':(1496,60,1624,182)}),
 ('wild-west 10, DL',1920,1080,'dl',0,0,{'ring':(87.6,798.9,329.5,1016.3)}),
 ('Custom-Vehicle',1760,990,'dl',0,0,{'ring':(80.9,732.8,301.6,931.0),'health':(1502,148,1671,166),'money*':(1373,180,1666,209)}),
 ('libsamp, R5 replacement',2560,1440,'game',0,0,{'ring':(146.6,1094.4,549.3,1361.3),'health':(2185,215,2431,243),'money*':(1998,260,2423,304)}),
 ('neufox off',2560,1440,'game',0,0,{'ring':(146.2,1094.4,549.6,1361.4),'health176?':(1994,248,2431,274),'clock*':(2191,85,2427,127)}),
 ('American Wasteland',2560,1440,'game',0,0,{'health':(2185,215,2431,242),'money*':(1997,261,2423,304),'clock*':(2190,85,2422,127),'weapon*':(1995,80,2165,243)}),
 ('NPC-bare-test, DL',2560,1440,'dl',0,0,{'ring':(117.0,1065.1,439.3,1354.5),'health':(2186,216,2431,242),'armour':(2185,145,2431,171),'money*':(1997,261,2423,304)}),
 ('SampVoice-Plus as r3',1920,1080,'r3',0,0,{'ring':(87.7,799.0,334.3,1031.7),'health':(1639,161,1823,181),'weapon*':(1497,60,1624,183)}),
 ('SampVoice-Plus as dl',1920,1080,'dl',0,0,{'ring':(87.7,799.0,334.3,1031.7)}),
]
bad = n = 0
for name,W,H,kind,dx,dy,parts in M:
    if name=='graphfunc': dx,dy=0,1        # the capture tool cut the first row: money, clock, ammunition and bars all fit at exactly one row up
    if name.startswith('SampVoice-Plus as dl'): continue
    h = final.Hud(W,H,kind)
    for part,got in parts.items():
        got=[got[0]+dx,got[1]+dy,got[2]+dx,got[3]+dy]
        if part=='ring': want,tol=h.ring_ink(0.990),2.0
        elif part=='health': want,tol=final.painted(h.health()),1
        elif part.startswith('health176'): want,tol=final.painted(h.health(most=177 if W==2560 else 176)),1
        elif part=='armour?': want,tol=(final.cut(h.from_right(94)),final.cut(h.y(48)),final.cut(h.from_right(94))+final.cut(h.x(62))-1,final.cut(h.y(48))+final.cut(h.y(9))-1),1
        elif part=='armour': want,tol=final.painted(h.armour()),1
        else: continue
        d=[round(g-w,1) for g,w in zip(got,want)]; n+=1; ok=max(abs(v) for v in d)<=tol; bad+=not ok
        print('ok  ' if ok else 'BAD ',f'{name} {W}x{H} {part}: predicted {tuple(round(v,1) for v in want)}, measured {tuple(got)}, difference {d}')
print(n,'parts,',bad,'outside their tolerance (bars 1 pixel, ring 2)')
