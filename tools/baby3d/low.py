# gaas voor de app: vereenvoudigd, met kleuren per punt
import sys; W=int(sys.argv[1]); sys.argv=['x']
import stages; from sculpt import *
P=stages.params(W); V,Fc,Nn,ao,M,P,t,n=make('l',P,.015 if W>15 else .013,44000)
np.savez(f'out/l{W}.npz',V=V,F=Fc,N=Nn,ao=ao,C=colour(V,Nn,ao,M,P),cord=M['cord'],ear=np.clip(1-np.maximum(M['ear'],0)/.02,0,1)*np.clip((np.abs(M['q'][:,2])-.62)/.05,0,1),lash=np.exp(-(M['seam']/.02)**2),lips=np.clip(1-np.maximum(M['lips'],0)/.02,0,1)); print(W,len(V),round(t))
