# Joins film-new-arms.js's frames (each held until the next, by its screencast time) and its sound into an MP4.
#   python3 tools/flashpoint-concepts/film-join.py OUTDIR OUT.mp4   GPL-2.0-or-later.
import json,sys,subprocess,os
d=sys.argv[1]; t=json.load(open(d+'/times.json')); fr=t['frames']
with open(d+'/list.txt','w') as f:
    for i,ts in enumerate(fr):
        f.write(f"file 'frames/{i:06d}.jpg'\n")
        dur=(fr[i+1]-ts) if i+1<len(fr) else 0.5
        f.write(f"duration {max(dur,0.001):.4f}\n")
    f.write(f"file 'frames/{len(fr)-1:06d}.jpg'\n")
off=t['audioAt']-fr[0]; print('audio offset',off)
cmd=['ffmpeg','-y','-loglevel','error','-f','concat','-safe','0','-i',d+'/list.txt']
if t['audioAt']: cmd+=['-i',d+'/audio.webm','-filter_complex',f"[1:a]adelay={int(off*1000)}|{int(off*1000)},apad[a]",'-map','0:v','-map','[a]','-shortest','-c:a','aac','-b:a','192k']
cmd+=['-vf','fps=30,format=yuv420p','-c:v','libx264','-preset','veryfast','-crf','20','-movflags','+faststart',sys.argv[2]]
subprocess.run(cmd,check=True)
