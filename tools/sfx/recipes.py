import sys; sys.path.insert(0,'/tmp/build')
from mix import *
R=K+'rpgaudio/Audio/'; I=K+'impactsounds/Audio/'; CA=K+'casinoaudio/Audio/'
G=V+'Glockenspiel/'; HB=V+'Hand Bells, Nepalese/'
import glob
def glock(note, semis=0, dyn='medium', dur=0.8): return L(sorted(glob.glob(G+f'glock_{dyn}_{note}_*.wav'))[0], semis=semis, dur=dur)
OLD=dict(l.split() for l in open('/tmp/build/old_means.txt'))
def T(n): return float(OLD[n])
only=sys.argv[1:]
def want(n): return not only or n in only

if want('door-open'):
    S('door-open')
    a=mix([(L(R+'metalLatch.ogg'),0,0),(L(R+'doorOpen_2.ogg'),0.07,-1),(L(R+'creak2.ogg',dur=0.8),0.22,-7),
           (L(HB+'HB_1.wav',dur=1.45,af='highpass=f=500'),0.16,-1),(L(HB+'HB_2.wav',dur=1.2,af='highpass=f=500'),0.27,-6)],1.62)
    save('door-open',a,T('door-open'),fout=0.35)
if want('door-close'):
    S('door-close')
    a=mix([(L(R+'doorClose_2.ogg'),0,0),(L(R+'metalLatch.ogg',af='lowpass=f=5000'),0.30,-9),
           (L(HB+'HB_2.wav',dur=1.0,af='highpass=f=500'),0.03,-9)],1.23)
    save('door-close',a,T('door-close'),fout=0.3)
if want('bell'):
    S('bell')
    a=mix([(L(HB+'HB_1.wav',dur=1.44,af='highpass=f=400'),0,0),(L(HB+'HB_2.wav',dur=1.2,af='highpass=f=400'),0.11,-4)],1.44)
    save('bell',a,T('bell'),fout=0.5)
if want('poof'):
    S('poof')
    a=mix([(fade(L(VO+'Ocean Drum/OceanDrum_Sus_2_Mid.wav',ss=2.0,dur=0.55,norm=-3,trim=False,af='highpass=f=300'),0.08,0.35),0,-4),
           (L(R+'cloth1.ogg',semis=3),0.0,-2),(L(V+'Shaker, Small/Mid_Shaker_Slap_rr1.wav'),0.02,-8),
           (L(V+'Bell Tree/Individual/BellTree_Hit_E5_rr1_Mid.wav',dur=0.5,norm=-6),0.05,-14)],0.65)
    save('poof',a,T('poof'),fout=0.25)
if want('blip'):
    S('blip')
    a=fade(L(VP+'Kalimba, Kenya/Mbira6_Normal_MainSpirit_A4_k1_vl3_rr2.wav',dur=0.072),0.002,0.03)
    save('blip',a,T('blip'),fout=0.02)
if want('coins'):
    S('coins'); a=mix([(L(R+'handleCoins.ogg'),0,0)],0.91); save('coins',a,T('coins'),fout=0.12)
if want('coin'):
    S('coin')
    a=mix([(L(R+'handleCoins2.ogg'),0,0),(L(V+'Finger Cymbals/Fing_Cymb.wav',dur=0.7,norm=-3,af='highpass=f=2000'),0.01,-16)],0.72)
    save('coin',a,T('coin'),fout=0.3)
if want('register'):
    S('register')
    a=mix([(L(R+'metalClick.ogg'),0,-3),(L(C+'cabinet/4cabinet.wav'),0.06,0),
           (L(V+'Bell Tree/Individual/BellTree_Hit_C5_rr1_Mid.wav',dur=0.85,norm=-3),0.04,-6),
           (L(R+'handleCoins2.ogg'),0.32,-5)],0.94)
    save('register',a,T('register'),fout=0.25)
if want('glass'):
    S('glass'); a=mix([(L(I+'impactGlass_light_001.ogg'),0,0)],0.5); save('glass',a,T('glass'),fout=0.15)
if want('place'):
    S('place'); a=mix([(L(I+'impactWood_light_002.ogg',dur=0.15),0,0)],0.144); save('place',a,T('place'),fout=0.05)
if want('page'):
    S('page'); a=mix([(L(R+'bookFlip1.ogg',dur=0.58),0,0)],0.576); save('page',a,T('page'),fout=0.15)
if want('book-close'):
    S('book-close'); a=mix([(L(R+'bookClose.ogg'),0,0)],0.24); save('book-close',a,T('book-close'),fout=0.06)
if want('splash'):
    S('splash')
    a=mix([(L(C+'water/3water.wav',trim=False,ss=0.9,dur=0.62),0,0),(L(C+'fizzypop/1fizzypop.wav',norm=-3),0.36,-6)],0.72)
    save('splash',a,T('splash'),fout=0.15)
if want('rise'):
    S('rise')
    a=mix([(fade(L(VF+'Fast/glass4_D5_Fast_1_Main.wav',dur=1.4,norm=-3),0.5,0.4),0,-3),
           (L(V+'Bell Tree/Stroke/BellTree_Stroke_6_Mid.wav',dur=1.3,norm=-3),0.1,-8),
           (glock('C7',2,'soft',0.9),0.75,-12)],1.39)
    save('rise',a,T('rise'),fout=0.4)
# timing tiers: perfect > great > good, all in D major so they sit with the rise
if want('perfect'):
    S('perfect')
    a=mix([(glock('C6',2),0,-2),(glock('C6',6),0.06,-2),(glock('G6',2),0.12,0),(glock('C7',2),0.18,-2),
           (L(V+'Bell Tree/Stroke/BellTree_Stroke_3_Mid.wav',dur=0.6,norm=-3),0.05,-10)],0.6)
    save('perfect',a,T('perfect'),fout=0.25)
if want('great'):
    S('great')
    a=mix([(glock('G5',2),0,-1),(glock('C6',2),0.08,0)],0.74)
    save('great',a,T('great'),fout=0.35)
if want('good'):
    S('good')
    a=mix([(L(V+'Marimba/Marimba_hit_Outrigger_C4_med_01.wav',semis=2,dur=0.45),0,0)],0.43)
    save('good',a,T('good'),fout=0.2)
if want('bubble'):
    S('bubble'); a=mix([(L(C+'fizzypop/3fizzypop.wav',dur=0.17),0,0)],0.168); save('bubble',a,T('bubble'),fout=0.05)
if want('miss'):
    S('miss')
    a=mix([(L(V+'Slit Drum/LogDrumLo_MedM_v2_rr1_Sum.wav',semis=-2,dur=0.5),0,0),
           (L(V+'Slit Drum/LogDrumLo_MedM_v1_rr1_Sum.wav',semis=-5,dur=0.45),0.13,-3)],0.58)
    save('miss',a,T('miss'),fout=0.2)
if want('confetti'):
    S('confetti')
    a=mix([(L(V+'Claps/SoloClap_vl3.wav'),0,0),(L(V+'Sleigh Bells/sleighbell1_shake1.wav',dur=1.0),0.02,-6),
           (L(V+'Bell Tree/Stroke/BellTree_Stroke_6_Mid.wav',dur=1.6,norm=-3),0.04,-6),
           (L(V+'Shaker, Small/Mid_Shaker_Roll_Fast_rr1.wav',dur=0.6),0.05,-10)],1.63)
    save('confetti',a,T('confetti'),fout=0.6)
if want('click'):
    S('click'); a=mix([(L(C+'ovenknob/2ovenknob.wav',dur=0.048),0,0)],0.048); save('click',a,T('click'),fout=0.015)
if want('hover'):
    S('hover'); a=mix([(L(V+'Woodblock/wood_click_pp_rr1.wav',semis=5,dur=0.048),0,0)],0.048); save('hover',a,T('hover'),fout=0.02)
if want('whoosh'):
    S('whoosh')
    a=mix([(fade(L(VO+'Ocean Drum/OceanDrum_Sus_3_Mid.wav',ss=3.0,dur=0.27,trim=False,norm=-3,af='highpass=f=250'),0.12,0.12),0,0),
           (fade(L(R+'cloth3.ogg',dur=0.26),0.03,0.1),0,-6)],0.264)
    save('whoosh',a,T('whoosh'),fout=0.08)
if want('fanfare'):
    S('fanfare')
    a=mix([(L(V+'Marimba/Marimba_hit_Outrigger_C4_loud_01.wav',semis=2,dur=0.3),0,-3),
           (glock('G5',-1),0.0,-4),(glock('G5',2),0.08,-3),(glock('C6',2),0.16,-2),(glock('C6',2),0.24,0),(glock('C7',2),0.24,-6),
           (L(V+'Sleigh Bells/Sleighbells_Hit_rr1_Mid.wav'),0.24,-9),
           (L(VM+'Timpani 1/Hit/Timpani3_Hit_v3_rr1_Sum.wav',dur=0.4),0.24,-6)],0.55)
    save('fanfare',a,T('fanfare'),fout=0.2)
if want('gong'):
    S('gong'); a=mix([(L(V+'Gong 1/gong_f.wav',dur=1.34),0,0)],1.33); save('gong',a,T('gong'),fout=0.6)
if want('thud'):
    S('thud')
    a=mix([(L(VM+'Bass Drum 1/BDrumNew_hit_v5_rr1_Sum.wav',dur=0.62),0,0),(L(VM+'Timpani 1/Hit/Timpani1_Hit_v3_rr3_Sum.wav',dur=0.6),0.0,-5)],0.62)
    save('thud',a,T('thud'),fout=0.25)
if want('slam'):
    S('slam')
    a=mix([(L(R+'doorClose_3.ogg'),0,0),(L(I+'impactWood_heavy_001.ogg'),0.0,-3),
           (L(VM+'Bass Drum 1/BDrumNew_hit_v7_rr1_Sum.wav',dur=2.2),0.0,-2),(L(R+'metalLatch.ogg'),0.05,-8),
           (L(V+'Gong 1/gong_p.wav',dur=2.2,af='lowpass=f=900'),0.0,-14)],2.25)
    save('slam',a,T('slam'),fout=1.0,peak=-0.5)
if want('rumble'):
    S('rumble')
    a=mix([(fade(L(VM+'Timpani 1/Roll/Timpani2_Roll_v5_rr1_Sum.wav',ss=1,dur=2.53,trim=False,af='lowpass=f=600'),0.3,0.8),0,0),
           (fade(L(VM+'Timpani 1/Roll/Timpani1_Roll_v5_rr1_Sum.wav',ss=1,dur=2.53,trim=False,semis=-5,af='lowpass=f=400'),0.4,0.8),0,-2),
           (L(V+'Gong 1/gong_scrape_mf.wav',dur=2.5,af='lowpass=f=700'),0.2,-8)],2.53)
    save('rumble',a,T('rumble'),fout=0.8,peak=-0.9)
if want('thunder'):
    S('thunder')
    a=mix([(L(V+'Clash Cymbals 1/cymbal_crash1_ff2.wav',dur=2.9,af='lowpass=f=2500'),0,-4),
           (L(VM+'Bass Drum 1/BDrumNew_hit_v7_rr2_Sum.wav',dur=2.9),0,0),
           (L(V+'Gong 1/gong_fff.wav',dur=2.9,semis=-7,af='lowpass=f=1500'),0.02,-5),
           (fade(L(VM+'Timpani 1/Roll/Timpani3_Roll_v5_rr1_Sum.wav',ss=1,dur=2.7,trim=False,semis=-5,af='lowpass=f=500'),0.05,1.6),0.15,-1),
           (L(VM+'Bass Drum 1/BDrumNew_hit_v5_rr2_Sum.wav',dur=2),0.45,-6)],2.95)
    save('thunder',a,T('thunder'),fout=1.2,peak=-1.0)
if want('riser'):
    S('riser')
    cy=L(V+'Suspended Cymbal 1/susCymb1_cresc_4s.wav',trim=False)
    i=int(np.argmax(np.convolve(abs(cy),np.ones(2205),'same'))) # loudest point = end of crescendo
    cy=fade(cy[max(0,i-int(2.2*SR)):i],1.0,0)
    tr=fade(L(VM+'Timpani 1/Roll/Timpani2_Roll_v5_rr1_Sum.wav',ss=1,dur=2.22,trim=False,af='lowpass=f=900'),2.0,0.02)
    a=mix([(cy,0,0),(tr,0,-4)],2.22)
    save('riser',a,T('riser'),fout=0.03,peak=-1.0)
import json
old=json.load(open('/tmp/build/used.json')) if os.path.exists('/tmp/build/used.json') else {}
old.update({k:sorted(v) for k,v in USED.items()}); json.dump(old,open('/tmp/build/used.json','w'),indent=1)
