import sys,numpy as np,struct,gzip
from PIL import Image
from scipy.ndimage import gaussian_filter as G, distance_transform_edt as EDT
w=int(sys.argv[1]); d=np.load(f'out/b{w}.npz'); col,lit,nor,mask=[d[k].astype('f4') for k in('col','lit','nor','mask')]; m=(mask>.5)
L=np.load(f'out/l{w}.npz'); uv,vi,co,N=d['uv'],d['vi'],d['co'],d['N']
# ruis weg uit het licht, details (kleur) blijven scherp
irr=lit/np.maximum(col,.02); hi=np.percentile(irr[m],99.7); irr=np.clip(irr,0,hi)
mm=m.astype('f4'); s=2.6; w0=G(mm,s)+1e-6; irr=np.stack([G(irr[...,i]*mm,s)/w0 for i in range(3)],-1)
irr[...,0]=np.maximum(irr[...,0],1.30*irr[...,1]); irr[...,2]=np.maximum(irr[...,2],.86*irr[...,1])   # dunne delen niet grauw
out=irr*col
idx=EDT(~m,return_indices=True)[1]; out=out[idx[0],idx[1]]; nor=nor[idx[0],idx[1]]
E=1.0; img=np.sqrt(np.clip(out*E/2.2,0,1)); T=img.shape[0]          # wortel, bereik tot 2,2
Image.fromarray((img*255+.5).astype('u1')).save(f'web/{w}.webp',quality=84,method=6)
Image.fromarray((nor*255+.5).clip(0,255).astype('u1')).save(f'web/{w}n.webp',quality=78,method=6)
key=np.c_[vi,np.round(uv*65535).astype('i8')]; u,first,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); inv=inv.ravel()
F=inv.reshape(-1,3); order=np.full(len(u),-1); k=0
for i in F.ravel():
    if order[i]<0: order[i]=k;k+=1
back=np.argsort(order); u=u[back]; F=order[F]; V=co[u[:,0]]; n=N[u[:,0]]; assert len(V)<65536,len(V)
P=np.round(V/np.abs(V).max()*32767).astype('<i2')
raw=struct.pack('<4sIIf',b'BAB2',len(V),len(F),1.); pad=lambda b:b+b'\0'*(-len(b)%4)
raw=raw+pad(P.tobytes())+np.c_[np.round(n*127),np.round(np.clip(L['ao'][u[:,0]],0,1)*127)].astype('i1').tobytes()+u[:,1:].clip(0,65535).astype('<u2').tobytes()+F.astype('<u2').tobytes()
open(f'web/{w}.bin','wb').write(gzip.compress(raw,9,mtime=0))
import os; print(w,len(V),len(F),[os.path.getsize(f'web/{w}{e}')//1024 for e in('.bin','.webp','n.webp')],'licht',np.percentile(out[m],[5,50,95]).round(3))
