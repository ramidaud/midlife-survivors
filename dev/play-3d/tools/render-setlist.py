"""Original 16-bar Office Band arrangements. Offline only: NumPy + ffmpeg.
Time in sixteenths, pitch in MIDI. All arrangements share the live 120 bpm A minor clock.
Wrap notes and room reflections around the loop so the downbeat has a natural tail.
"""
from pathlib import Path
import subprocess
import numpy as np

DEST = Path(__file__).resolve().parents[3] / 'assets/audio/music'
SR = 32000
STEP = 60 / 120 / 4
N = int(SR * STEP * 16 * 16)
pi, sin, exp = np.pi, np.sin, np.exp
mix = np.zeros((N, 2))
rng = np.random.default_rng(452)

def time(seconds):
    return np.arange(round(seconds * SR)) / SR

def band(x, lo, hi):
    f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(np.fft.rfft(x) / (1 + (lo / np.maximum(1, f))**4) /
                        (1 + (f / hi)**6), n=len(x))

def put(beat, signal, volume, pan=0, lag=0):
    i = round((STEP * beat + lag) * SR) % N
    a = (pi / 4) * (1 + pan)
    y = (signal * volume)[:, None] * [np.cos(a), sin(a)]
    length = min(len(y), N - i)
    mix[i:i+length] += y[:length]
    mix[:len(y)-length] += y[length:]

def gate(t, length, attack, tail):
    return (1-exp(-t/attack)) * exp(-np.maximum(0, t-length)/tail)

def noise(t, lo, hi):
    return band(rng.normal(size=len(t)), lo, hi)

def drum(at, kind, vol=1, pan=0):
    t = time({'k':.46, 's':.42, 'h':.14, 'o':.55, 'c':1.9, 't':.55}[kind])
    if kind == 'k':
        x = sin(2*pi*(51*t+1.45*(1-exp(-t*75))+.38*(1-exp(-t*620))))
        x = 1.14*np.tanh(1.9*x)*exp(-t*10) + .49*noise(t,1700,6000)*exp(-t*270)
    elif kind == 's':
        x = .64*sin(2*pi*(185*t+.55*(1-exp(-100*t))))*exp(-22*t)
        x += .28*sin(2*pi*332*t)*exp(-t*27)
        x += noise(t,850,10400)*(.5*exp(-t*15)+.28*exp(-t*64))
        x += noise(t,1200,4300)*.45*exp(-abs(t-.019)*57)
    elif kind == 't':
        x = sin(2*pi*((128-44*pan)*t+.7*(1-exp(-t*50))))*exp(-t*8)
        x += .4*noise(t,600,3200)*exp(-t*85)
    else:
        decay = {'h':48,'o':11,'c':2.9}[kind]
        x = noise(t,5100,13500)*.26+noise(t,8500,15000)*.08
        x += .019*sum(sin(2*pi*f*t) for f in [4233,5509,7324,9763,11070])
        x *= exp(-t*decay)
    put(at, x*gate(t,t[-1]-.016,.0006,.003), vol, pan, rng.uniform(-.004,.005) if kind!='k' else 0)

def play(at, pitch, beats, v, voice, pan=0, detune=0, lag=0):
    life = beats*STEP
    attack, release = {'bass':(.003,.016),'chop':(.002,.018),'organ':(.016,.055),
        'horn':(.024,.032),'tine':(.004,.19),'pad':(.09,.28),'lead':(.023,.13),
        'arp':(.003,.085)}[voice]
    t = time(life+release*6)
    hz = 440*2**((pitch-69+detune)/12)
    p = 2*pi*hz*t
    if voice=='bass':
        p += .18*(1-exp(-100*t))
        x = sin(p) + (.34+.42*exp(-18*t))*sin(2*p) + .18*sin(3*p)+.12*sin(4*p)
        x += exp(-22*t)*(.22*sin(6*p)+.19*sin(9*p)+.25*noise(t,650,3400))
        x = np.tanh(1.65*x)*(.66+.45*exp(-9*t))
    elif voice=='chop':
        x = sum(sin(k*p)*sin(k*1.34)*exp(-t*k*2.2)/k**.68 for k in range(1,14))
        x = band(np.tanh(2.3*x+.37*noise(t,800,5900)*exp(-83*t)),360,4700)*exp(-7*t)
    elif voice=='tine':
        x = sin(p+1.3*sin(2*p)*exp(-9*t)+.4*sin(7*p)*exp(-24*t))*exp(-1.7*t)
    elif voice=='organ':
        x = (.7*sin(p)+.38*sin(2*p)+.22*sin(3*p)+.08*sin(6*p))*(.9+.1*sin(32*t))
    elif voice=='horn':
        p += 2*pi*hz*(.0022*exp(-38*t)) + .14*sin(31*t)
        x = np.tanh(1.35*(sin(p)+.52*sin(2*p)+.28*sin(3*p)+.17*sin(5*p)))
        x += noise(t,700,2500)*.1
    elif voice=='pad':
        x = sum(sin(k*p*ratio+.22*k)*exp(-.19*k)/k for k in range(1,7)
                for ratio in [.994,1.004])/1.55
    elif voice=='lead':
        p += .14*sin(32*t)
        x = sin(p)+.31*sin(2*p)+.27*sin(p*1.008)+.19*sin(3*p)
    else:
        x = (sin(p)+.32*sin(2*p)+.18*sin(4*p))*exp(-7*t)
    put(at, x*gate(t,life,attack,release), v, pan, lag)

def guitar(at, note, beats, vol, palm=False):
    # Double-tracked root, fifth and octave. Drive the notes together, then filter as a cabinet.
    for side in [-1,1]:
        t=time(STEP*beats+.18)
        hz=440*2**((note-69+side*.035)/12)
        x=noise(t,900,6000)*.25*exp(-90*t)
        for j,ratio in enumerate([1,1.499,2.002]):
            u=np.maximum(t-j*.004,0)
            p=2*pi*ratio*hz*(u+.0005*(1-exp(-55*u)))+.07*sin(29*u)
            x += (sin(p)+.42*sin(2*p)+.28*sin(3*p)+.13*sin(6*p))*(1-exp(-u*540))*(1-.18*j)
        if palm:
            x*=exp(-18*t)
        x = np.tanh(x*3.8)
        x = band(x,135,4550)+1.32*band(x,970,3450)
        put(at, x*gate(t,STEP*beats,.002,.026),vol,side*.72,side*.006)

def kit(b, feel):
    at=b*16
    last=b%4==3
    chorus=8<=b<14
    kicks = {'funk':[0,3,7,10,14] if b%2==0 else [0,6,8,11],
             'rock':[0,2,6,8,10,11,14] if not chorus else [0,3,6,8,11,14],
             'dream':[0,4,8,12] if chorus else [0,7,10]}[feel]
    for i in kicks:
        drum(at+i,'k',.91 if i%4==0 else .74)
    for i in ([8] if feel=='dream' and not chorus else [4,12]):
        drum(at+i,'s',{'funk':.68,'rock':.84,'dream':.53}[feel])
    if feel=='funk':
        for i in [2,9,15]:
            drum(at+i+.065,'s',.16)
    for i in range(0,16,2):
        if not (last and i>=12):
            opened = i==14 or (feel=='rock' and i%4==0)
            drum(at+i,'o' if opened else 'h',(.51 if i%4==0 else .35)*(.69 if feel=='dream' else 1),-.29)
        if feel=='funk' and i in [2,6,12]:
            drum(at+i+1.09,'h',.23,-.24)
    if b%4==0:
        drum(at,'c',.51 if feel=='rock' else .29,.32)
    if feel=='rock' and b%2:
        drum(at+4,'t',.46,-.34)
        drum(at+12,'t',.63,.41)
    if last:
        for i in range(3):
            drum(at+13+i,'t' if feel=='rock' else 's',(.34+i*.17)*(.5 if feel=='dream' else 1),i*.34-.3)

def fun(b):
    # Dry guitar answers the bass on the last sixteenth of each beat.
    at=b*16
    r=[33,33,38,33,33,36,38,40,41,43,33,33,38,38,36,40][b]
    riff=[(0,0,2.4),(3,12,.86),(5,0,.8),(6,7,1.6),(9,10,1),(10,12,1.7),(14,7,.9),(15,3,.8)]
    if b%2:
        riff=[(0,0,3),(4,12,.66),(6,10,1.4),(8,7,1.4),(11,0,1),(13,7,.75),(14,10,.7)]
    for i,n,d in riff:
        if b%4==3 and i>11:continue
        play(at+i,r+n,d,.65 if n==0 else .48,'bass')
    chord={33:[60,64,67,71],38:[60,65,69,72],36:[59,64,67],40:[62,67,71],
           41:[60,64,69],43:[59,62,69]}[r]
    for i in ([2,3,7,10,15] if b%2==0 else [2,6,9,11,14]):
        for j,n in enumerate(chord):
            play(at+i+.05,n,.61 if i%2 else 1.05,.18 if i!=3 else .093,'chop',-.48,lag=.006*j)
    for i in ([0,6,12] if b>=8 else [4,12]):
        for n in chord:
            play(at+i,n-12,1.75,.092,'tine',.41)
    hook=[[(0,64,2),(3,67,1),(6,69,3),(10,72,1),(12,69,1.8)],
          [(2,67,1),(4,64,2),(7,62,1),(9,60,2)],
          [(0,62,2),(3,65,1),(6,69,3),(10,72,1),(12,74,2)],
          [(2,72,1),(5,69,1.5),(7,67,1),(10,64,3)]][b%4]
    if b not in [5,7,14]:
        for i,n,d in hook:
            play(at+i,n,d,.214,'horn',.19)
            if b>=8:play(at+i,n-12,d,.15,'horn',-.16,-.06,.012)

def apocalypse(b):
    at=b*16
    r=[33,33,29,31,33,36,38,28,29,31,33,36,29,38,31,28][b]
    riff=[(0,0,2.6),(3,0,.8),(5,0,.7),(6,7,1.7),(8,0,1),(10,0,.76),(12,3,2),(14,5,1.5)]
    if b%2:riff=[(0,0,3.6),(4,0,.66),(6,0,.78),(8,7,2.6),(11,5,.7),(12,3,2.7)]
    if 8<=b<14:riff=[(0,0,5.8),(6,0,1.4),(8,0,2.65),(11,7,2.7),(14,0,1.65)]
    if b in [7,15]:riff=[(0,0,5),(6,0,1.45),(8,0,3),(12,7,1.7)]
    for i,n,d in riff:
        if n==3 and r in (29,31,36): n=4
        guitar(at+i,r+n+12,d,.34,d<=1)
        play(at+i,r+n,d,.54,'bass')
    for i,n in enumerate([r+24,r+31,r+36]):
        play(at,n,14,.088,'organ',.35-i*.31)
    melody=[[(0,69,5),(6,72,1.6),(8,76,4),(13,74,2)],
            [(0,72,6),(7,71,1),(8,67,5)],
            [(0,69,4),(5,72,2),(8,77,4),(12,76,2)],
            [(0,74,6),(7,72,1.6),(10,71,2),(12,67,2)]][b%4]
    if b%2 or b>=4:
        for i,n,d in melody:
            play(at+i,n,d,.217,'organ',.12)
            if b>=8:play(at+i,n-12,d,.148,'lead',-.11,-.05)

def coffee(b):
    at=b*16
    r,notes=[(33,[55,60,64,71]),(41,[57,60,64,67]),(36,[55,60,64,72]),(31,[55,59,62,69]),
             (38,[57,60,65,69]),(33,[55,60,64,69]),(41,[57,60,64,72]),(31,[55,59,62,69])][b%8]
    for i in range(0,16,2):
        pitch=r+(12 if i in (6,14) else 7 if i==10 else 0)
        play(at+i,pitch,1.58,.39 if i%4 else .48,'bass')
    for j,n in enumerate(notes):
        play(at,n,15.5,.127,'pad',(-1)**j*.6)
        play(at+.09*j,n,6,.175,'tine',-.21)
        play(at+9+.065*j,n,3,.114,'tine',.32)
    for i,k in enumerate([0,2,1,3,2,1,0,2]):
        n=notes[k]+12
        play(at+2*i+.05,n,1.05,.118,'arp',.52*(-1)**i)
        play(at+2*i+3.05,n,.88,.055,'arp',-.52*(-1)**i)
    hook=[[(0,76,5),(6,72,2.8),(10,69,5)],[(2,67,3),(6,69,6)],
          [(0,64,3),(3,67,2),(6,72,6),(13,74,2)],[(0,71,6),(8,67,5)],
          [(0,69,3),(4,72,2),(7,77,6)],[(0,76,5),(6,72,2),(9,69,5)],
          [(0,67,4),(5,69,2),(8,72,6)],[(0,74,6),(8,71,5)]][b%8]
    for i,n,d in hook:
        play(at+i,n,d,.214,'lead',-.07)
        play(at+i+3,n,d,.057,'lead',.62,.07)
        if 8<=b<15:play(at+i,n-12,d,.154,'lead',-.41,-.09)

def after_hours(b):
    # A short piano answer to the distorted octave riff. The rhythm section
    # anticipates each chord change. Beat four of the eighth bar is silent.
    at = b*16
    chorus = 8 <= b < 14
    turn = b in (7,15)
    stop = 12 if b==7 else 16
    changes = [
        (33,[55,59,60,64]), (38,[60,64,65,69]), (31,[59,62,64,69]), (36,[55,59,62,64]),
        (29,[57,60,64,67]), (40,[55,59,62,67]), (38,[53,57,60,64]), (40,[56,59,62,65]),
        (29,[57,60,64,67]), (31,[55,59,62,64]), (40,[55,59,62,67]), (33,[55,59,60,64]),
        (38,[53,57,60,64]), (31,[55,59,64,69]), (36,[55,59,62,64]), (40,[56,59,62,65])
    ]
    bass, chord = changes[b]
    next_bass = changes[(b+1)%16][0]
    # Behind-the-beat snare, short ghost notes, shaker and an open hat on the pickup.
    for i in ([0,3,6,10,14] if chorus else [0,6,9,14] if b%2 else [0,3,7,10]):
        if i < stop: drum(at+i,'k',.94 if not i%4 else .71)
    for i in (4,12):
        if i < stop: drum(at+i+.07,'s',.66)
    for i in (3,7,11):
        drum(at+i+.08,'s',.12)
    for i in range(stop):
        off = (i%2)*.06
        drum(at+i+off,'o' if i==14 and b%2 else 'h',[.33,.13,.45,.19][i%4],-.32)
        if i%2:
            t=time(.077)
            put(at+i+.08,noise(t,6200,12800)*sin(pi*t/.077)**3,.061,.55)
    if b in (0,8,12): drum(at,'c',.31,.5)
    if b in (3,7,11,15):
        for j in range(3):
            drum(at+stop-3+j,'t',.32+.135*j,.4*j-.4)

    # Fingerstyle bass with octave jumps and a chromatic pickup into the next root.
    pattern = [(0,0,2.6),(3,7,.75),(5,12,.9),(6,12,1.6),(9,7,.8),(10,0,2.8)]
    if b%2: pattern = [(0,0,3.4),(4,7,.65),(6,12,2.5),(9,10,.8),(11,7,1.8)]
    for i,n,d in pattern:
        if n==10 and bass==36: n=11
        pitch=bass+n
        if pitch>51: pitch-=12
        play(at+i,pitch,min(d,stop-i-.2),.57 if not n else .43,'bass')
    if not turn:
        play(at+14,next_bass-1,.75,.33,'bass')
        play(at+15,next_bass,.87,.44,'bass')

    # Hammer and tine, with the guitar on the other side of the stereo image.
    for i,d in ([(0,2.4),(5,.82),(7,1.38),(12,1.6)] if b%2 else [(0,1.4),(3,.98),(6,2.6),(11,.93),(14,1.1)]):
        if i>=stop: continue
        for j,n in enumerate(chord):
            play(at+i,n,d,.134,'tine',-.24,lag=.004*j)
            play(at+i,n,d,.074,'chop',-.28,.035,.004*j)
    for i in ([2,6,10,13] if b%2 else [2,5,9,13,15]):
        if i>=stop: continue
        for j,n in enumerate(chord[1:]):
            play(at+i+.05,n+12,.75,.132,'chop',.55,lag=.006*j)
    if chorus or b in (2,3):
        for j,n in enumerate(chord):
            play(at,n,12,.083,'pad',.52*(-1)**j)

    # The heavy guitar answers the piano, then takes the downbeat in the second half.
    root=bass+12 if bass<38 else bass
    if chorus:
        guitar(at,root,2.8,.197)
        guitar(at+6,root,1.67,.16)
        guitar(at+10,root+7,1.25,.115,True)
    elif b not in (4,5,6,7):
        guitar(at+6,root,1.4,.138)
        guitar(at+10,root,1.3,.122,True)
    if turn:
        guitar(at+8,root,2.6,.22)
        if b==15: guitar(at+13,root+7,1.4,.184)
    phrases = [
        [(1,76,2),(4,72,1.4),(6,71,2.7),(10,69,2.7)],
        [(0,65,1.7),(3,69,1.5),(6,72,4.2),(13,69,1.8)],
        [(0,67,2.3),(4,64,1.6),(7,62,2.1),(10,64,3.9)],
        [(2,67,1.6),(5,71,2.6),(9,72,4.8)],
        [(1,69,2),(4,72,1.3),(6,76,4.1),(12,74,2)],
        [(0,71,3.6),(5,67,1.8),(9,64,3.2)],
        [(2,65,1.45),(5,69,2.7),(9,72,1.65),(12,74,2.7)],
        [(0,71,3),(4,68,1.35),(6,65,1.5),(8,64,2.25)]
    ]
    for i,n,d in phrases[b%8]:
        if b in (4,5,14): continue
        play(at+i,n,d,.187,'horn',.1,.015)
        play(at+i,n+12,d,.067,'tine',.36)
        if chorus: play(at+i,n-12,d,.137,'organ',-.34,-.035)
        if i+d+3<stop:
            play(at+i+3,n,d,.041,'horn',-.55)


def render(name, feel, arrange):
    mix.fill(0)
    for b in range(16):
        if feel: kit(b,feel)
        arrange(b)
    # Short stereo room. Circular convolution preserves the downbeat at the seam.
    dry=mix.copy()
    for side in [0,1]:
        t=time(.95)
        ir=noise(t,240,6200)*exp(-t*(6 if feel=='dream' else 10))*(t>.018)
        ir/=np.linalg.norm(ir)
        response=np.fft.irfft(np.fft.rfft(ir,N)*np.fft.rfft(dry[:,side]))
        mix[:,side] += response*(.26 if feel=='dream' else .16)
    mix[:] = np.tanh(mix*1.24)
    mix[:] *= .176 / np.sqrt(np.mean(mix**2))
    assert np.abs(mix).max()<.96
    print(name,round(np.abs(mix).max(),3),flush=True)
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-',
                    '-c:a','libmp3lame','-b:a','144k',str(DEST/(name+'.mp3'))],
                   input=mix.astype('<f4').tobytes(),check=True)

if __name__=='__main__':
    render('mandatory-fun','funk',fun)
    render('quarterly-apocalypse','rock',apocalypse)
    render('existential-coffee-break','dream',coffee)
    rng = np.random.default_rng(453)
    render("after-hours",None,after_hours)
