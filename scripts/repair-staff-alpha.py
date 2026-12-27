#!/usr/bin/env python3
"""修復員工 sprite sheet 透明洞：白底 key 圖時衫褲被食出封閉透明洞。
逐格 flood-fill 外部透明區；其餘封閉透明像素以最近不透明像素顏色 inpaint。
肢體之間同外部連通嘅空隙唔會填。用法: repair-staff-alpha.py <sheet> <cell_w> <cell_h>"""
import sys
from collections import deque
from PIL import Image

def repair(path, cw, ch):
    im = Image.open(path).convert('RGBA')
    px = im.load(); W,H = im.size; filled=0
    for cy in range(0,H,ch):
        for cx in range(0,W,cw):
            # exterior transparent flood fill within cell
            seen=set(); dq=deque()
            for x in range(cw):
                for y in (0,ch-1):
                    if px[cx+x,cy+y][3]<128 and (x,y) not in seen:
                        seen.add((x,y)); dq.append((x,y))
            for y in range(ch):
                for x in (0,cw-1):
                    if px[cx+x,cy+y][3]<128 and (x,y) not in seen:
                        seen.add((x,y)); dq.append((x,y))
            while dq:
                x,y=dq.popleft()
                for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)):
                    nx,ny=x+dx,y+dy
                    if 0<=nx<cw and 0<=ny<ch and (nx,ny) not in seen and px[cx+nx,cy+ny][3]<128:
                        seen.add((nx,ny)); dq.append((nx,ny))
            holes=[(x,y) for x in range(cw) for y in range(ch)
                   if px[cx+x,cy+y][3]<128 and (x,y) not in seen]
            if not holes: continue
            # multi-source BFS from opaque pixels into holes (nearest colour)
            hole_set=set(holes); dq=deque(); assigned={}
            for x in range(cw):
                for y in range(ch):
                    if px[cx+x,cy+y][3]>=128:
                        dq.append((x,y)); assigned[(x,y)]=px[cx+x,cy+y][:3]
            while dq and hole_set:
                x,y=dq.popleft()
                for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)):
                    n=(x+dx,y+dy)
                    if n in hole_set:
                        hole_set.discard(n); assigned[n]=assigned[(x,y)]; dq.append(n)
            for (x,y) in holes:
                r,g,b=assigned.get((x,y),(200,200,200))
                px[cx+x,cy+y]=(r,g,b,255); filled+=1
    im.save(path)
    print(path,'filled enclosed transparent px:',filled)

if __name__=='__main__':
    repair(sys.argv[1], int(sys.argv[2]), int(sys.argv[3]))
