#!/usr/bin/env python3
"""Native EGL/GLES2 shader & packed-mesh verification. Not a browser integration test.
Requires Mesa EGL/GLES2, numpy and Pillow. Run: python tools/verify-athlete-gl.py anatomy.js output-directory
"""
import os, ctypes as C, pathlib, re, json, base64, math, sys, time
import numpy as np
from PIL import Image
os.environ.setdefault('EGL_PLATFORM','surfaceless')
E=C.CDLL('libEGL.so.1'); G=C.CDLL('libGLESv2.so.2')
I=C.c_int; U=C.c_uint; F=C.c_float; P=C.c_void_p; S=C.c_char_p
def fn(lib,name,restype,*args):
    f=getattr(lib,name);f.restype=restype;f.argtypes=list(args);return f
def egl(name,restype,*args):return fn(E,'egl'+name,restype,*args)
def gl(name,restype,*args):return fn(G,'gl'+name,restype,*args)
display=egl('GetDisplay',P,P)(None);ma=I();mi=I()
assert egl('Initialize',U,P,P,P)(display,C.byref(ma),C.byref(mi)), 'EGL initialization failed'
assert egl('BindAPI',U,U)(0x30A0)
attrs=(I*15)(0x3033,1,0x3040,4,0x3024,8,0x3023,8,0x3022,8,0x3021,8,0x3025,24,0x3038)
cfg=P();num=I();assert egl('ChooseConfig',U,P,P,P,I,P)(display,attrs,C.byref(cfg),1,C.byref(num)) and num.value
W,H=tuple(map(int,sys.argv[3:5])) if len(sys.argv)>4 else (720,880)
surface=egl('CreatePbufferSurface',P,P,P,P)(display,cfg,(I*5)(0x3057,W,0x3056,H,0x3038));assert surface
ctx=egl('CreateContext',P,P,P,P,P)(display,cfg,None,(I*3)(0x3098,2,0x3038));assert ctx
assert egl('MakeCurrent',U,P,P,P,P)(display,surface,surface,ctx)
print('GL renderer:',gl('GetString',S,U)(0x1F01).decode(),'GL version:',gl('GetString',S,U)(0x1F02).decode())
source=pathlib.Path(sys.argv[1]).read_text();out=pathlib.Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
data=json.loads(source.split('/* ATHLETE_DATA_BEGIN */')[1].split('/* ATHLETE_DATA_END */')[0])
vs,fs=[re.search(r'const '+key+r'=\x60([\s\S]+?)\x60;',source)[1] for key in ('VERTEX_SOURCE','FRAGMENT_SOURCE')]
def shader(typ,code):
    s=gl('CreateShader',U,U)(typ);b=S(code.encode())
    gl('ShaderSource',None,U,I,P,P)(s,1,C.byref(b),None);gl('CompileShader',None,U)(s)
    result=I();gl('GetShaderiv',None,U,U,P)(s,0x8B81,C.byref(result))
    if not result.value:
        log=C.create_string_buffer(4096);gl('GetShaderInfoLog',None,U,I,P,P)(s,4096,None,log);raise AssertionError(log.value)
    return s
program=gl('CreateProgram',U)()
for typ,code in [(0x8B31,vs),(0x8B30,fs)]:gl('AttachShader',None,U,U)(program,shader(typ,code))
gl('LinkProgram',None,U)(program);res=I();gl('GetProgramiv',None,U,U,P)(program,0x8B82,C.byref(res));assert res.value,'link failed'
gl('UseProgram',None,U)(program)
def buffer(target,raw):
    b=U();gl('GenBuffers',None,I,P)(1,C.byref(b));gl('BindBuffer',None,U,U)(target,b)
    c=C.create_string_buffer(raw);gl('BufferData',None,U,C.c_ssize_t,P,U)(target,len(raw),c,0x88E4)
buffer(0x8892,base64.b64decode(data['vertices']));buffer(0x8893,base64.b64decode(data['indices']))
for name,size,norm,offset in [('aPosition',3,1,0),('aNormal',3,1,6),('aRegion',1,0,12),('aBlend',4,0,14)]:
    loc=gl('GetAttribLocation',I,U,S)(program,name.encode());assert loc>=0
    gl('EnableVertexAttribArray',None,U)(loc);gl('VertexAttribPointer',None,U,I,U,C.c_ubyte,I,P)(loc,size,0x1401 if name=='aBlend' else 0x1402,norm,18,P(offset))
uniform=lambda k:gl('GetUniformLocation',I,U,S)(program,k.encode())
rotation=uniform('uRotation');scale=uniform('uScale');colors=uniform('uColors[0]');pick=uniform('uPick')
assert min(rotation,scale,colors,pick)>=0
gl('Enable',None,U)(0x0B71);gl('Disable',None,U)(0x0BD0)
def render(yaw,mode,read=True):
    gl('Viewport',None,I,I,I,I)(0,0,W,H)
    gl('ClearColor',None,F,F,F,F)(.045,.055,.065,1 if mode!='pick' else 0)
    gl('Clear',None,U)(0x4000|0x0100)
    gl('Uniform4f',None,I,F,F,F,F)(rotation,math.cos(yaw),math.sin(yaw),1,0)
    s=min(H*.84/1.78,W*.86/1.12);gl('Uniform2f',None,I,F,F)(scale,2*s/W,2*s/H)
    palette=[]
    for i,region in enumerate(data['regions']):
        col=[94,104,114] if region=='eye' else [142,151,160]
        if mode=='recovery' and i in range(1,16):
            col=[(252,72,53),(255,187,69),(54,209,145)][i%3]
        palette.extend(x/255 for x in col)
    vals=(F*len(palette))(*palette);gl('Uniform3fv',None,I,I,P)(colors,len(palette)//3,vals);gl('Uniform1i',None,I,I)(pick,int(mode=='pick'))
    gl('DrawElements',None,U,I,U,P)(4,data['triangleCount']*3,0x1403,None)
    if not read:return
    raw=(C.c_ubyte*(W*H*4))();gl('ReadPixels',None,I,I,I,I,U,U,P)(0,0,W,H,0x1908,0x1401,raw)
    assert gl('GetError',U)()==0
    return np.ctypeslib.as_array(raw).reshape(H,W,4)[::-1].copy()
seen=set()
for name,yaw in [('front',0),('quarter',math.pi/4),('side',math.pi/2),('back',math.pi),('other-side',-math.pi/2)]:
    p=render(yaw,'pick');ids={int(x) for x in np.unique(p[:,:,0][p[:,:,3]>0])};seen|=ids
    print(name,'visible regions:',[data['regions'][i-1] for i in sorted(ids) if 1<=i<=len(data['regions'])])
    if name in ('front','quarter','back'):
        for mode in ('neutral','recovery'):
            Image.fromarray(render(yaw,mode),'RGBA').convert('RGB').save(out/(name+'-'+mode+'.png'))
assert set(range(1,19))<=seen, 'missing projected region(s)'
# Measure full GPU completion (including rasterization, not browser FPS).
runs=30;start=time.perf_counter()
for i in range(runs):
    render(i*.08,'neutral',False);gl('Finish',None)()
ms=(time.perf_counter()-start)/runs*1000
print(f'PASS: all 18 material/region IDs visible; 15 muscle IDs; GL shader compile/link, depth rendering and color-ID pixels. Native {W}x{H}, {ms:.2f} ms/frame ({1000/ms:.1f} render-only FPS).')
