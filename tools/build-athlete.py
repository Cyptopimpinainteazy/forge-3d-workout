#!/usr/bin/env python3
"""Build the static FORGE athlete from CC0 MakeHuman assets (see assets/PROVENANCE.md).
Requires NumPy at build time only; browser has no dependencies.
"""
import argparse, base64, json, math, pathlib, collections, hashlib
import numpy as np
P=argparse.ArgumentParser()
P.add_argument('source',type=pathlib.Path)
P.add_argument('output',type=pathlib.Path)
a=P.parse_args()
src=a.source
manifest=json.loads((pathlib.Path(__file__).resolve().parent.parent/'assets/makehuman-sources.json').read_text())
for entry in manifest:
    raw=(src/entry['p']).read_bytes()
    sha=hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()
    if sha!=entry['sha']:raise ValueError('Source hash mismatch: '+entry['p'])
vertices=[]; groups=collections.defaultdict(list)
group=''
for line in (src/'base.obj').read_text().splitlines():
    if line.startswith('v '): vertices.append([float(x) for x in line.split()[1:]])
    elif line.startswith('g '): group=line[2:]
    elif line.startswith('f '): groups[group].append([int(x.split('/')[0])-1 for x in line.split()[1:]])
v=np.array(vertices,dtype=np.float64)
targets={
    'macrodetails/african-male-young.target':1/3,
    'macrodetails/asian-male-young.target':1/3,
    'macrodetails/caucasian-male-young.target':1/3,
    'macrodetails/universal-male-young-maxmuscle-averageweight.target':.75,
    'macrodetails/universal-male-young-maxmuscle-minweight.target':.25,
    'torso/torso-muscle-pectoral-incr.target':.55,
    'torso/torso-muscle-dorsi-incr.target':.42,
    'stomach/stomach-tone-incr.target':.85,
    'armslegs/l-upperarm-muscle-incr.target':.43,
    'armslegs/r-upperarm-muscle-incr.target':.43,
    'armslegs/l-upperarm-shoulder-muscle-incr.target':.45,
    'armslegs/r-upperarm-shoulder-muscle-incr.target':.45,
    'armslegs/l-upperleg-muscle-incr.target':.3,
    'armslegs/r-upperleg-muscle-incr.target':.3,
}
for path,factor in targets.items():
    for line in (src/'targets'/path).read_text().splitlines():
        if not line or line.startswith('#'): continue
        i,*xyz=line.split();v[int(i)]+=np.array(xyz,dtype=float)*factor
skel=json.loads((src/'rigs/default.mhskel').read_text())
weights=json.loads((src/'rigs/default_weights.mhw').read_text())['weights']
def joint(name): return v[skel['joints'][name]].mean(0)
def descendants(root):
    names={root}
    while True:
        more={k for k,b in skel['bones'].items() if b['parent'] in names}
        if more<=names:return names
        names|=more
def weight_sum(names):
    arr=np.zeros(len(v))
    for n in sorted(names):
        for i,w in weights.get(n,[]):arr[i]+=w
    return np.clip(arr,0,1)
arm_w={}; shoulder={}; elbow={}; wrist={}
pose=v.copy()
for suffix,sign in [('L',1),('R',-1)]:
    names=descendants('upperarm01.'+suffix)
    arm_w[sign]=weight_sum(names)
    shoulder[sign]=joint('upperarm01.'+suffix+'____head')
    elbow[sign]=joint('lowerarm01.'+suffix+'____head')
    wrist[sign]=joint('lowerarm02.'+suffix+'____tail')
    # Existing mesh is already in a relaxed A-pose; close shoulder angle ~16 degrees.
    angle=-sign*math.radians(16); c,s=math.cos(angle),math.sin(angle)
    R=np.array([[c,-s,0],[s,c,0],[0,0,1]])
    rotated=(v-shoulder[sign])@R.T+shoulder[sign]
    pose+=(rotated-v)*arm_w[sign][:,None]
body_indices=sorted({i for f in groups['body'] for i in f})
lo=pose[body_indices].min(0); hi=pose[body_indices].max(0)
# Normalize to a centered height 1.78 and remove source coordinate offset.
center=np.array([0,(hi[1]+lo[1])/2,(hi[2]+lo[2])/2*.22])
p=(pose-center)*1.78/(hi[1]-lo[1])
print('height',hi[1]-lo[1],'bounds',lo,hi,'shoulder',shoulder[1],'elbow',elbow[1],'wrist',wrist[1])
# Semantic groups are an approximate skin surface map, not segmented medical tissue.
REGIONS=['skin','chest','front-delts','side-delts','rear-delts','traps','lats','lower-back','biceps','triceps','forearms','abs','glutes','quads','hamstrings','calves','shorts','eye']
def region(face,group):
    if group!='body':return 'eye'
    x,y,z=v[face].mean(0);ax=abs(x);sign=1 if x>=0 else -1
    sh,el,wr=shoulder[sign],elbow[sign],wrist[sign]
    aw=arm_w[sign][face].mean()
    # Shoulder blends into upper arm based on rig weights and projection.
    axis=el-sh; t=np.dot(np.array([x,y,z])-sh,axis)/np.dot(axis,axis)
    if aw>.27 and ax>abs(sh[0])-.34:
        if t<.30:
            dz=z-sh[2]
            return 'front-delts' if dz>.26 else 'rear-delts' if dz<-.23 else 'side-delts'
        if t<.92:
            mid=sh+np.clip(t,0,1)*axis
            return 'biceps' if z>mid[2] else 'triceps'
        # Hands are neutral; include forearm to wrist without fingers.
        fa=wr-el; ft=np.dot(np.array([x,y,z])-el,fa)/np.dot(fa,fa)
        if ft<.90:return 'forearms'
        return 'skin'
    yn=(y-lo[1])/(hi[1]-lo[1])
    if yn>.865:return 'skin'
    if yn>.76:
        if z<.12:return 'traps'
        if ax>.47 and z>.23:return 'chest'
        return 'skin'
    if yn>.63:
        if z>.35:return 'chest' if yn>.70 else 'abs'
        if z<.05:return 'lats' if ax>.70 or yn>.71 else 'lower-back'
        return 'lats' if ax>1.09 else 'abs'
    if yn>.55:
        return 'lower-back' if z<.04 else 'abs'
    if yn>.45:
        # Matte, fitted shorts; glutes remain selectable through the fabric.
        return 'glutes' if z<.12 and ax>.22 else 'shorts'
    if yn>.25:
        return 'quads' if z>.12 else 'hamstrings'
    if yn>.09:
        return 'calves' if z<.43 else 'skin'
    return 'skin'
# Render body and the separate CC0 eye surfaces, not anatomical helper genital mesh.
triangles=[]
for group in ('body','helper-l-eye','helper-r-eye'):
    for f in groups[group]:
        label=REGIONS.index(region(f,group))
        # keep actual body surface, including the hip; visually cover it with shorts material
        for i in range(1,len(f)-1): triangles.append((f[0],f[i],f[i+1],label))
# Smooth area weighted normals across material regions. MakeHuman OBJ uses outward winding.
normals=np.zeros_like(p)
influence=np.zeros((len(p),len(REGIONS)),dtype=float)
neighbors=collections.defaultdict(set)
for i,j,k,label in triangles:
    n=np.cross(p[j]-p[i],p[k]-p[i]);normals[[i,j,k]]+=n
    influence[[i,j,k],label]+=1
    for q,r,t in ((i,j,k),(j,i,k),(k,i,j)):neighbors[q].update((r,t))
influence/=np.maximum(influence.sum(1,keepdims=True),1e-10)
# One topology-neighbor smoothing pass avoids jagged recovery bands; picking still
# uses each face's discrete muscle ID.
smooth=influence.copy()
for q,ns in neighbors.items():smooth[q]=.6*influence[q]+.4*influence[sorted(ns)].mean(0)
normals/=np.maximum(np.linalg.norm(normals,axis=1,keepdims=True),1e-10)
# Indexed geometry keyed by source ID and region, preserving normals at boundaries.
keys={}; rows=[]; inds=[]; counts=collections.Counter()
for i,j,k,label in triangles:
    counts[REGIONS[label]]+=1
    for idx in (i,j,k):
        key=(idx,label)
        if key not in keys:
            keys[key]=len(rows)
            top=np.argsort(smooth[idx])[-2:][::-1]; w=smooth[idx][top]
            mix=round(255*w[0]/max(w.sum(),1e-9))
            rows.append([*np.round(np.clip(p[idx],-1,1)*32767).astype(int),*np.round(normals[idx]*32767).astype(int),label,int(top[0]),int(top[1]),mix,255-mix])
        inds.append(keys[key])
assert len(rows)<65536
assert all(counts[x]>0 for x in REGIONS)
packed=np.empty(len(rows),dtype=[('main','<i2',(7,)),('blend','u1',(4,))])
packed['main']=np.array(rows)[:,:7]
packed['blend']=np.array(rows)[:,7:]
raw=packed.tobytes(); idx=np.array(inds,dtype='<u2').tobytes()
out={'regions':REGIONS,'vertices':base64.b64encode(raw).decode(),'indices':base64.b64encode(idx).decode(),'triangleCount':len(triangles),'vertexCount':len(rows),'regionCounts':dict(counts)}
a.output.write_text(json.dumps(out,separators=(',',':'))+'\n')
print('triangles',len(triangles),'vertices',len(rows),'binary bytes',len(raw)+len(idx),'regions',dict(counts))
