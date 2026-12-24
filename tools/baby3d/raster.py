import numpy as np
def raster(uv,F,vals,T,chunk=4000):
    """vals per hoekpunt -> beeld; geeft ook hoe vaak een texel geraakt wordt"""
    out=np.zeros((T,T),'f4'); cnt=np.zeros((T,T),'i4'); p=uv*T-.5
    for a,b,c,va,vb,vc in zip(p[F[:,0]],p[F[:,1]],p[F[:,2]],vals[F[:,0]],vals[F[:,1]],vals[F[:,2]]):
        x0,x1=int(np.ceil(min(a[0],b[0],c[0]))),int(np.floor(max(a[0],b[0],c[0]))); y0,y1=int(np.ceil(min(a[1],b[1],c[1]))),int(np.floor(max(a[1],b[1],c[1])))
        if x1<x0 or y1<y0: continue
        X,Y=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1)); d=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
        if abs(d)<1e-9: continue
        l=((b[1]-c[1])*(X-c[0])+(c[0]-b[0])*(Y-c[1]))/d; m=((c[1]-a[1])*(X-c[0])+(a[0]-c[0])*(Y-c[1]))/d; n=1-l-m; i=(l>1e-4)&(m>1e-4)&(n>1e-4)
        ys,xs=Y[i].clip(0,T-1),X[i].clip(0,T-1); out[ys,xs]=(l*va+m*vb+n*vc)[i]; cnt[ys,xs]+=1
    return out,cnt
if __name__=='__main__':
    import sys
    for w in sys.argv[1:]:
        d=np.load(f'out/b{w}.npz'); uv=d['uv']; F=np.arange(len(uv)).reshape(-1,3); _,c=raster(uv,F,np.zeros(len(uv)),1024); print(w,'overlap texels',(c>1).sum(),'van',(c>0).sum(),flush=True)
