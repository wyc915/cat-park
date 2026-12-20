import csv,math,json
P=[tuple(map(float,r[:2])) for r in csv.reader(open('dl/suzuka.csv')) if r and not r[0].startswith('#')]
P=P[::3];n=len(P);S=480/5803
G=[[x*S,-y*S] for x,y in P]  # screen-ish: y down
X1,X2=508//3,984//3
def nearX(i):return min(abs(i-X1),abs(i-X2))<6
MIN=8.0
for it in range(300):
  F=[[0,0] for _ in G]
  for i in range(n):
    for j in range(i+30,n):
      if n-(j-i)<30:continue
      if nearX(i) and nearX(j):continue
      dx=G[i][0]-G[j][0];dy=G[i][1]-G[j][1];d=math.hypot(dx,dy)
      if d<MIN and d>1e-6:
        f=(MIN-d)/d*0.25
        F[i][0]+=dx*f;F[i][1]+=dy*f;F[j][0]-=dx*f;F[j][1]-=dy*f
  for _ in range(6):
    F=[[(F[i-1][0]+2*F[i][0]+F[(i+1)%n][0])/4,(F[i-1][1]+2*F[i][1]+F[(i+1)%n][1])/4] for i in range(n)]
  for i in range(n):G[i][0]+=F[i][0]*1.5;G[i][1]+=F[i][1]*1.5
L=sum(math.dist(G[i],G[(i+1)%n]) for i in range(n))
mind=min(math.dist(G[i],G[j]) for i in range(n) for j in range(i+30,n) if n-(j-i)>=30 and not(nearX(i) and nearX(j)))
xs=[p[0] for p in G];ys=[p[1] for p in G]
print('len',round(L),'mind',round(mind,1),'w',round(max(xs)-min(xs)),'h',round(max(ys)-min(ys)))
json.dump(G,open('game_track.json','w'))
def svgpath(Q):
  xs=[p[0] for p in Q];ys=[p[1] for p in Q];s=min(560/(max(xs)-min(xs)),290/(max(ys)-min(ys)))
  ox=60+(560-(max(xs)-min(xs))*s)/2;oy=60+(290-(max(ys)-min(ys))*s)/2
  T=[(round(ox+(x-min(xs))*s,1),round(oy+(y-min(ys))*s,1)) for x,y in Q]
  return T,s
T,s=svgpath(G)
json.dump({'pts':T,'s':s,'X1':X1,'X2':X2},open('game_svg.json','w'))
print('px per unit',round(s,2))
