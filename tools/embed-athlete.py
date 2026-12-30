#!/usr/bin/env python3
"""Replace the generated packed mesh between the renderer's two markers."""
import pathlib,sys,json
p=pathlib.Path(sys.argv[1]);data=pathlib.Path(sys.argv[2]).read_text().strip()
json.loads(data)
s=p.read_text()
start='/* ATHLETE_DATA_BEGIN */';end='/* ATHLETE_DATA_END */'
assert s.count(start)==s.count(end)==1
a,b=s.split(start);_,c=b.split(end)
p.write_text(a+start+data+end+c)
