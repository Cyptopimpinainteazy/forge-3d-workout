#!/usr/bin/env python3
"""Generate original silent joint-motion reference videos. No external media or captured likeness."""
import json, math, os, subprocess
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT=Path(__file__).resolve().parent.parent
os.chdir(ROOT)
catalog=json.loads(subprocess.check_output(["node","-e","const E=require('./calisthenics-engine.js');console.log(JSON.stringify(E.exercises.map(e=>({name:e.name,id:e.id,files:E.videos(e.id)})).filter(e=>e.files.length)))"],text=True))
W,H=320,200
FONT=ImageFont.load_default()
def between(a,b,t): return tuple(x+(y-x)*t for x,y in zip(a,b))
def pose(head,shoulder,hip,elbow,hand,knee,foot,other=None):
    return dict(head=head,shoulder=shoulder,hip=hip,elbow=elbow,hand=hand,knee=knee,foot=foot,other=other)
def blend(a,b,t):
    return {k:between(a[k],b[k],t) if a[k] is not None and b[k] is not None else a[k] or b[k] for k in a}
def stand():return pose((158,46),(158,69),(158,115),(165,93),(164,117),(159,144),(160,170))
def push(variant):
    if variant=='wall':
        return pose((186,53),(180,68),(154,116),(203,80),(238,70),(133,143),(113,170)),pose((217,66),(208,82),(171,117),(210,109),(238,70),(141,145),(113,170)),[(238,40,244,174)]
    if variant=='incline':
        return pose((227,63),(210,78),(159,113),(222,103),(246,120),(111,140),(68,170)),pose((233,94),(215,103),(160,129),(199,131),(246,120),(112,150),(68,170)),[(233,121,274,170)]
    if variant=='decline':
        return pose((226,61),(207,78),(145,78),(217,121),(232,170),(95,85),(57,93)),pose((241,118),(218,124),(151,103),(192,149),(232,170),(101,93),(57,93)),[(40,94,84,170)]
    if variant=='knee':
        return pose((226,66),(207,81),(145,122),(218,121),(231,170),(91,170),(55,153)),pose((235,122),(215,131),(148,148),(192,153),(231,170),(91,170),(55,153)),[]
    if variant=='pike':
        return pose((206,70),(191,82),(132,53),(210,122),(235,170),(90,111),(62,170)),pose((235,132),(218,135),(132,53),(192,155),(235,170),(90,111),(62,170)),[]
    if variant=='hindu':
        return pose((206,74),(191,82),(132,53),(210,122),(235,170),(90,111),(62,170)),pose((245,76),(229,92),(143,146),(217,130),(235,170),(99,156),(62,170)),[]
    if variant=='ring':
        return pose((225,71),(209,87),(144,116),(220,118),(237,138),(99,145),(62,170)),pose((231,113),(212,126),(146,142),(191,144),(237,138),(97,155),(62,170)),[(237,27,239,138)]
    if variant=='archer':
        return pose((160,62),(160,82),(160,116),(209,107),(252,150),(111,148),(105,170),(209,148)),pose((119,88),(126,105),(160,126),(215,119),(252,150),(111,148),(105,170),(209,148)),[]
    return pose((235,64),(215,83),(151,111),(227,126),(243,170),(105,141),(63,170)),pose((241,118),(220,132),(151,148),(198,150),(243,170),(105,160),(63,170)),[]
def dip(kind):
    if kind=='bench':
        return pose((130,50),(137,73),(149,120),(112,94),(95,119),(198,147),(222,170)),pose((143,83),(148,105),(151,152),(108,137),(95,119),(200,155),(222,170)),[(65,119,100,170)]
    support=kind=='support'
    top=pose((156,46),(156,66),(157,115),(164,93),(169,120),(160,142),(164,165))
    low=pose((156,76),(156,94),(157,139),(136,119),(169,120),(171,153),(172,170))
    return top,top if support else low,[(144,120,194,125),(169,125,173,170)]
def movement(name):
    n=name.lower()
    if 'prone' in n:
        base=pose((217,151),(194,160),(137,160),(217,168),(243,170),(92,162),(51,169))
        high=pose((217,151),(194,160),(137,160),(221,139),(250,124),(92,162),(51,169))
        if 'reverse fly' in n: high=pose((217,151),(194,160),(137,160),(194,133),(165,111),(92,162),(51,169))
        if 'lat sweep' in n: high=pose((217,151),(194,160),(137,160),(173,143),(141,151),(92,162),(51,169))
        return base,high,[]
    if 'pull-up' in n or 'chin-up' in n or 'scapular pull' in n or 'supported hang' in n:
        hang=pose((158,85),(158,104),(158,142),(164,70),(168,35),(160,158),(160,170))
        top=pose((158,27),(158,49),(158,99),(188,77),(168,35),(161,133),(160,155))
        if 'scapular' in n: top=pose((158,76),(158,95),(158,133),(165,65),(168,35),(160,151),(160,170))
        if 'hang' in n: top=hang
        return (top,hang,[(98,31,222,36)]) if 'negative' in n else (hang,top,[(98,31,222,36)])
    if 'ring row' in n or 'inverted row' in n:
        a=pose((214,115),(195,126),(141,144),(209,87),(229,57),(100,160),(63,170))
        b=pose((230,69),(212,83),(150,122),(196,109),(229,57),(104,151),(63,170))
        return a,b,[(225,28,230,57)] if 'ring' in n else [(170,52,255,57)]
    if 'nordic' in n:
        return pose((123,56),(123,75),(123,124),(145,107),(166,106),(123,169),(193,169)),pose((61,133),(80,141),(103,154),(62,157),(44,170),(123,169),(193,169)),[(185,157,208,169)]
    if 'kickback' in n:
        return pose((230,98),(210,111),(152,111),(215,140),(219,170),(150,170),(117,170)),pose((230,98),(210,111),(152,111),(215,140),(219,170),(98,102),(59,95)),[]
    if 'single-leg bridge' in n:
        return pose((85,145),(110,154),(160,155),(133,165),(158,165),(207,110),(235,170),(192,114)),pose((85,145),(110,154),(160,118),(133,165),(158,165),(207,110),(235,170),(180,80)),[]
    if 'wall sit' in n:
        a=pose((137,66),(137,85),(137,133),(166,106),(185,121),(190,133),(190,170))
        return a,a,[(127,38,132,173)]
    if 'pistol squat' in n:
        return stand(),pose((163,75),(153,93),(125,138),(184,94),(211,102),(168,141),(175,170),(192,144)),[(103,150,137,170)]
    if 'step-up' in n or 'box jump' in n:
        return stand(),pose((204,19),(204,36),(204,84),(225,62),(238,50),(207,113),(208,139)),[(190,141,260,170)]
    if 'skater jump' in n:
        return pose((113,67),(126,85),(135,122),(91,104),(69,126),(102,148),(89,170),(180,154)),pose((207,67),(194,85),(185,122),(229,104),(251,126),(218,148),(231,170),(140,154)),[]
    if 'push-up' in n:
        v=next((x for x in ['wall','knee','incline','decline','pike','hindu','ring','archer'] if x in n),'normal')
        return push(v)
    if 'dip' in n or 'bar support' in n:return dip('bench' if 'bench' in n else 'support' if 'support' in n else 'dip')
    if 'lunge' in n or 'split squat' in n:return stand(),pose((153,68),(154,87),(151,131),(180,109),(192,126),(205,139),(217,170),(92,150)),[]
    if 'heel raise' in n:return stand(),pose((158,35),(158,58),(158,104),(165,82),(164,106),(159,133),(160,157)),[]
    if 'arm circles' in n:return pose((158,46),(158,69),(158,115),(199,69),(230,69),(159,144),(160,170),(125,144)),pose((158,46),(158,69),(158,115),(186,40),(208,25),(159,144),(160,170),(125,144)),[]
    if 'knee lift' in n or 'marching' in n:return stand(),pose((158,46),(158,69),(158,115),(181,87),(207,80),(207,115),(200,143),(160,144)),[]
    if 'climber' in n:return pose((232,54),(215,72),(155,113),(229,93),(249,116),(108,142),(68,170)),pose((232,54),(215,72),(155,113),(229,93),(249,116),(201,130),(161,153)),[(239,118,275,170)]
    if 'shoulder taps' in n:return push('normal')[0],pose((235,64),(215,83),(151,111),(194,108),(219,88),(105,141),(63,170)),[]
    if 'squat' in n:return stand(),pose((181,77),(170,96),(127,137),(195,101),(219,106),(184,146),(174,170)),[]
    if 'burpee' in n:return stand(),pose((236,119),(215,133),(151,146),(197,150),(240,170),(105,159),(63,170)),[]
    if 'step jack' in n or 'jumping jack' in n:return stand(),pose((158,46),(158,69),(158,115),(208,47),(242,24),(197,145),(228,170),(117,145)),[]
    if 'plank jack' in n:return push('normal')[0],pose((235,64),(215,83),(151,111),(227,126),(243,170),(110,142),(47,170),(132,154)),[]
    if 'plank' in n:return pose((230,94),(210,111),(151,129),(225,158),(251,164),(105,150),(63,170)),pose((230,94),(210,111),(151,129),(225,158),(251,164),(105,150),(63,170)),[]
    if 'glute bridge' in n:return pose((85,145),(110,154),(160,156),(133,165),(158,165),(207,110),(235,170)),pose((85,145),(110,154),(160,118),(133,165),(158,165),(207,110),(235,170)),[]
    if 'calf stretch' in n:return pose((200,64),(190,83),(156,116),(209,98),(240,86),(190,145),(204,170),(104,145)),pose((200,64),(190,83),(156,116),(209,98),(240,86),(190,145),(204,170),(104,145)),[(239,40,245,174)]
    if 'hip hinge' in n:return stand(),pose((210,86),(187,100),(140,115),(201,131),(207,153),(166,145),(160,170)),[]
    return stand(),stand(),[]
def motion_frames(name,a,b):
    n=name.lower()
    squat=pose((181,77),(170,96),(127,137),(195,101),(219,106),(184,146),(174,170))
    crouch=pose((191,117),(175,132),(141,144),(202,150),(225,170),(178,153),(169,170))
    if 'burpee' in n:
        plank=push('normal')[0]
        return [stand(),squat,crouch,plank,plank,crouch,squat,stand()]
    if 'jump squat' in n:
        flight={k:((v[0],v[1]-18) if v else None) for k,v in stand().items()}
        return [stand(),squat,flight,squat,stand()]
    return [a,b,a]
def draw(name,p,supports,variant):
    im=Image.new('RGB',(W,H),'#101416');d=ImageDraw.Draw(im)
    for x in range(12,W,22):d.line((x,31,x,178),fill='#1c2529')
    for y in range(38,179,22):d.line((10,y,W-10,y),fill='#1c2529')
    d.line((14,175,W-14,175),fill='#5f7379',width=2)
    def pt(v):return (W-v[0],v[1]) if variant%2 else v
    for x1,y1,x2,y2 in supports:
        q=pt((x1,y1));r=pt((x2,y2));d.rectangle((min(q[0],r[0]),y1,max(q[0],r[0]),y2),fill='#55666c')
    h,s,hip,e,hand,k,f=[pt(p[x]) for x in ('head','shoulder','hip','elbow','hand','knee','foot')]
    def limb(a,b,w,col):
        d.line((a,b),fill='#090c0d',width=w+4);d.line((a,b),fill=col,width=w)
        for x,y in (a,b):d.ellipse((x-w/2,y-w/2,x+w/2,y+w/2),fill=col)
    if p['other']:limb(hip,pt(p['other']),9,'#52646d');limb(pt(p['other']),(pt(p['other'])[0]-(-12 if variant%2 else 12),170),8,'#52646d')
    limb(f,k,10,'#829399');limb(k,hip,13,'#a5b0b5');limb(hip,s,19,'#758890');limb(s,e,10,'#ff8a46');limb(e,hand,8,'#afb9bc');limb(s,h,8,'#b3bec3')
    x,y=h;d.ellipse((x-12,y-12,x+12,y+12),fill='#b8c4c9',outline='#101416',width=2)
    for x,y in [hip,s,e,k,hand,f]:d.ellipse((x-3,y-3,x+3,y+3),fill='#ffb17a')
    d.rectangle((0,0,W,29),fill='#121619');d.text((10,6),name[:45],font=FONT,fill='#f2f4f5');d.text((10,185),'FORGE / SCHEMATIC MOTION REFERENCE',font=FONT,fill='#aeb8bd')
    return im
for item in catalog:
    a,b,supports=movement(item['name']); frames=motion_frames(item['name'],a,b)
    for i,file in enumerate(item['files']):
        # Alias filenames are retained; mirrored variants provide an alternate schematic view.
        out=ROOT/file
        cmd=['ffmpeg','-hide_banner','-loglevel','error','-y','-f','rawvideo','-pixel_format','rgb24','-video_size',f'{W}x{H}','-framerate','12','-i','-','-threads','1','-an','-c:v','libx264','-profile:v','baseline','-pix_fmt','yuv420p','-crf','30','-movflags','+faststart',str(out)]
        p=subprocess.Popen(cmd,stdin=subprocess.PIPE)
        for f in range(36):
            position=f*(len(frames)-1)/36; j=min(len(frames)-2,int(position)); t=(1-math.cos(math.pi*(position-j)))/2
            p.stdin.write(draw(item['name'],blend(frames[j],frames[j+1],t),supports,i).tobytes())
        p.stdin.close()
        if p.wait():raise SystemExit('ffmpeg failed: '+file)
        print(file,out.stat().st_size)
