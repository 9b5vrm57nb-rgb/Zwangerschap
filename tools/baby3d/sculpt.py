import numpy as np, sys, json, struct, gzip, time
from skimage.measure import marching_cubes
import fast_simplification
F=np.float32
v3=lambda *a:np.array(a,F)
def ln(a): return np.sqrt((a*a).sum(-1))
def smin(a,b,k):
    h=np.clip(.5+.5*(b-a)/k,0,1); return b+(a-b)*h-k*h*(1-h)
def smax(a,b,k): return -smin(-a,-b,k)
def ell(p,c,r,M=None):
    q=p-v3(*c)
    if M is not None: q=q@M          # M: kolommen = lokale assen
    r=v3(*r); k0=ln(q/r); k1=ln(q/(r*r)); return k0*(k0-1)/np.maximum(k1,1e-6)
def cap(p,a,b,ra,rb):
    a,b=v3(*a),v3(*b); d=b-a; t=np.clip(((p-a)@d)/(d@d),0,1); return ln(p-a-t[...,None]*d)-(ra+(rb-ra)*t)
def rotz(d): c,s=np.cos(np.radians(d)),np.sin(np.radians(d)); return np.array([[c,-s,0],[s,c,0],[0,0,1]],F)
def nrm(a): a=np.asarray(a,F); return a/np.linalg.norm(a)
def basis(x,y): x=nrm(x); y=np.asarray(y,F); y=nrm(y-(y@x)*x); return np.stack([x,y,np.cross(x,y)],1)

def hand(p,o,fw,up,s,curl,side):
    """o: pols; fw: richting vingers; up: rug van de hand; side: +1/-1 kant van de duim"""
    B=basis(fw,up); X,Y,Z=B.T; o=np.asarray(o,F)
    d=ell(p,o+X*.17*s,(.19*s,.085*s,.155*s),B)
    for i,(z,l) in enumerate(((.105,.88),(.037,1.),(-.034,.95),(-.1,.78))):
        z*=side; a=o+X*.29*s+Z*z*s; j=curl*(1+.12*i)
        x1=X*np.cos(j)-Y*np.sin(j); b=a+x1*.13*s*l; x2=X*np.cos(2*j)-Y*np.sin(2*j); c=b+x2*.10*s*l; x3=X*np.cos(2.7*j)-Y*np.sin(2.7*j); e=c+x3*.075*s*l
        f=np.minimum(np.minimum(cap(p,a,b,.047*s,.043*s),cap(p,b,c,.043*s,.04*s)),cap(p,c,e,.04*s,.034*s)); d=smin(d,f,.025*s)
    a=o+X*.1*s+Z*.11*s*side; b=a+(X*.6+Z*.62*side-Y*.35)*.15*s; c=b+(X*.9+Z*.1*side-Y*.4)*.12*s
    return smin(d,np.minimum(cap(p,a,b,.058*s,.05*s),cap(p,b,c,.05*s,.038*s)),.035*s)
def foot(p,o,fw,up,s,side):
    B=basis(fw,up); X,Y,Z=B.T; o=np.asarray(o,F)
    d=smin(ell(p,o-X*.06*s-Y*.05*s,(.15*s,.14*s,.12*s),B),ell(p,o+X*.2*s-Y*.075*s,(.27*s,.10*s,.145*s),B),.1*s)
    for i in range(5):
        z=(.105-.05*i)*side; r=(.056,.043,.04,.037,.034)[i]
        a=o+X*(.40-.018*i*i*.6)*s+Z*z*s-Y*.085*s; d=smin(d,cap(p,a,a+X*.055*s,r*s,r*s*.95),.02*s)
    return d

def baby(p,P):
    fat,lt,bs=P['fat'],P['limb'],P['body']
    # ---- hoofd, eigen assen (x = gezicht, y = kruin)
    H=v3(*P['head']); R=rotz(P['tilt']); q=(p-H)@R/1.0
    qa=q.copy(); qa[...,2]=np.abs(q[...,2])
    cr=smin(ell(q,(-.10,.10,0),(1.02,.86,.80)),ell(q,(.36,.12,0),(.60,.66,.64)),.22)
    face=ell(q,(.42,-.42,0),(.47,.47,.50))
    d=smin(cr,face,.24); d=smin(d,cap(q,(-.38,-.35,0),(-.40,-.85,0),.50,.42),.3)
    ch=.27+.09*fat
    d=smin(d,ell(qa,(.60,-.47,.30),(ch*.92,ch,ch*.86)),.16)
    d=smin(d,ell(q,(.68,-.80,0),(.19,.15,.20)),.12)                       # kin
    d=smin(d,ell(q,(.42,-.86,0),(.34,.16,.30)),.18*fat+.03)                # onderkin
    # oogkas en oogbol
    ed=P['eyez']; ex=.80-.1*(ed-.31)/.1
    d=smax(d,-ell(qa,(ex+.18,-.13,ed),(.17,.12,.18)),.13)
    lid=ell(qa,(ex-.015,-.165,ed),(.165*P['eye'],.135*P['eye'],.175*P['eye'])); d=smin(d,lid,.035)
    # sluitlijn van het ooglid
    ql=qa-v3(ex+.12,-.215,ed); w=ql[...,2]; near=(np.abs(w)<.2)&(np.abs(ql[...,0])<.22)&(d<.2)
    hgt=np.abs(ql[...,1]-1.5*w*w); fade=np.clip((.16-np.abs(w))/.05,0,1)
    seam=np.where(near,hgt,1); d=d+np.where(near,.020*np.exp(-(hgt/.017)**2)*fade,0)            # zachte vouw
    crease=np.where(near,np.abs(ql[...,1]-.115+1.6*w*w),1); d=d+.007*np.exp(-(crease/.016)**2)*fade*near
    # neus
    n=smin(cap(q,(.90,-.13,0),(1.0,-.33,0),.045,.075),ell(q,(1.01,-.355,0),(.088,.078,.09)),.05)
    n=smin(n,ell(qa,(.955,-.375,.082),(.068,.056,.055)),.035); d=smin(d,n+(1-P['nose'])*.07,.07)
    d=smax(d,-ell(qa,(1.02,-.425,.042),(.034,.03,.024)),.018)
    # mond
    muz=ell(q,(.83,-.555,0),(.17,.15,.21)); d=smin(d,muz,.1)
    ul=smin(ell(qa,(.985,-.535,.05),(.052,.036,.085)),ell(qa,(.955,-.553,.12),(.045,.024,.07)),.03); ll=ell(q,(.97,-.61,0),(.052,.04,.115))
    lips=np.minimum(ul,ll); d=smin(d,lips,.028)
    d=smax(d,-ell(q,(1.05,-.573,0),(.075,.0095,.165)),.014)
    d=smax(d,-cap(q,(1.03,-.44,0),(1.035,-.49,0),.017,.02),.03)
    # oor
    E=basis((.93,.30,.0),(-.25,1,.0)); ec=v3(-.10,-.24+P['eardrop'],.768)
    # vooraan vast aan het hoofd, achterrand iets naar buiten; bovenkant licht naar achter
    ux=nrm((.93,.16,-.36)); vy=nrm(np.array((-.20,1,-.02))-ux*np.dot(ux,(-.20,1,-.02))); qe=(qa-ec)@np.stack([ux,vy,np.cross(ux,vy)],1)
    es=P['ear']; u,vv,wz=qe[...,0]/es,qe[...,1]/es,qe[...,2]/es
    # omtrek: boven breed, naar de oorlel smaller
    wd=.128+.034*np.clip((vv+.05)/.2,-1.2,1)-.0; uu=u+.018*np.clip(vv/.2,-1,1); rad=np.sqrt((uu/wd)**2+((vv-.005)/.222)**2+1e-9)
    ang=np.arctan2(vv,uu)                                          # 0 = voorkant
    sm=lambda x:(lambda t:t*t*(3-2*t))(np.clip(x,0,1))
    plate=smax((rad-1)*.13,np.abs(wz+.012-.045*np.clip(rad,0,1)**2)-.027,.02)          # schaaltje
    g_=lambda r0,s0:np.exp(-((rad-r0)/s0)**2)
    front=sm((uu/wd-.1)/.8)
    helix=.022*g_(.88,.15)*(1-.8*front)*sm((vv+.20)/.12); anti=.016*g_(.50,.14)*sm((-uu+.05)/.08)*sm((vv+.17)/.10)
    concha=.030*np.exp(-(((uu-.020)/.048)**2+((vv+.03)/.080)**2)**1.)
    ear=np.where(rad<1.7,plate-helix-anti+concha,ell(qe/es,(0,0,0),(.15,.235,.06)))
    # vulling erachter, zodat de schelp vastzit en nergens doorschijnt
    ear=smin(ear,ell(qe/es,(.030,-.02,-.066),(.118,.200,.066)),.02)
    ear=smin(ear,cap(qe/es,(.098,.105,-.012),(.080,-.165,-.012),.024,.026),.03)                 # voorrand, vast aan het hoofd
    ear=smin(ear,ell(qe/es,(.030,-.185,-.004),(.058,.055,.036)),.03)                           # oorlel
    ear=smin(ear,ell(qe/es,(.092,-.050,.012),(.026,.040,.024)),.025)*es*.85                      # voorste knobbeltje
    if es<.6: ear=np.full(d.shape,9,F)
    head=smin(d,ear,.035)
    # ---- romp: keten langs een gebogen rug
    N=H+R@v3(-.32,-.62,0)          # aanhechting nek
    T=lambda x,y,z=0:(N[0]+x*bs,N[1]+y*bs,z*bs)
    g=.80+.24*fat
    tor=cap(p,T(.02,.12),T(-.16,-.42),.40*g*bs**.5,.46*g*bs)
    tor=smin(tor,ell(p,T(-.10,-.80),(.66*bs*g,.60*bs,.66*bs*g)),.25*bs)
    tor=smin(tor,ell(p,T(.10,-1.40),(.70*bs*g,.66*bs,.66*bs*g)),.3*bs)
    tor=smin(tor,ell(p,T(.36,-1.92),(.62*bs*g,.52*bs,.62*bs*g)),.3*bs)
    pa=p.copy(); pa[...,2]=np.abs(p[...,2])
    tor=smin(tor,ell(pa,T(.18,-2.14,.27),(.44*bs*g,.40*bs*g,.36*bs*g)),.12*bs)     # billen
    # ruggengraat, zichtbaar bij weinig vet
    if P['spine']>0:
        for i in range(13):
            t=i/12; y=-.35-1.75*t; x=-.70*g-.05*np.sin(t*3.14)+.50*t*t
            tor=smin(tor,ell(p,T(x+.02,y),(.06*bs,.05*bs,.055*bs)),.07*bs*P['spine']+.01)
    body=smin(head,tor,.16)
    out=[body]; ks=[]
    L=lt; ll=P['ll']
    for sd in (1,-1):
        f=lambda x,y,z:T(x,y,z*sd)
        a=.0 if sd==1 else 1.
        # arm
        sh=f(-.04,-.52,.60*g); el=f(.52+.06*a,-1.28+.10*a,.86*g-.05*a); wr=np.array(P['wr1'] if sd==1 else P['wr2'],F); wr=np.array(T(wr[0],wr[1],wr[2]*sd) if P['chest'] else (wr[0],wr[1],wr[2]*sd),F); sv=np.array(sh,F); wr=sv+(wr-sv)*ll; el=tuple(sv+(np.array(el,F)-sv)*ll)
        arm=smin(cap(p,sh,el,.262*L*bs,.205*L*bs),cap(p,el,wr,.203*L*bs,.128*L*bs),.05*bs)
        if fat>.55:
            m=np.array(el,F)*.45+wr*.55; ax=nrm(wr-np.array(el,F)); r=np.sqrt(np.maximum(((p-m)**2).sum(-1)-((p-m)@ax)**2,0))
            groove=np.sqrt((r-.158*L*bs)**2+((p-m)@ax)**2)-.012; arm=smax(arm,-groove,.05*fat)
        fw=np.array(P['hf1'] if sd==1 else P['hf2'],F)*v3(1,1,sd); up=np.array(P['hu1'] if sd==1 else P['hu2'],F)*v3(1,1,sd)
        hs=P['hand']*bs; arm=smin(arm,hand(p,wr,fw,up,hs,P['curl1'] if sd==1 else P['curl2'],-1),.05*bs)
        arm=smin(arm,ell(p,sh,(.30*L*bs,.30*L*bs,.27*L*bs)),.06*bs)
        # been
        hp=f(.46,-1.98,.36*g); kn=f(1.36-.08*a,-1.42-.14*a,.60*g+.04*a); an=f(1.12+.20*a,-2.34-.04*a,(.10 if sd==1 else .30)); hv=np.array(hp,F); kn=tuple(hv+(np.array(kn,F)-hv)*ll); an=tuple(hv+(np.array(an,F)-hv)*ll)
        leg=smin(cap(p,hp,kn,.36*L*bs*g,.235*L*bs),cap(p,kn,an,.225*L*bs,.13*L*bs),.05*bs)
        ax=nrm(np.array(an,F)-np.array(kn,F)); mid=np.array(kn,F)+ax*.32*bs
        leg=smin(leg,ell(p,mid-v3(.06*bs,0,0),(.19*L*bs,.27*L*bs,.18*L*bs)),.08*bs)
        fo=foot(p,an,(.80,-.42,-.12*sd),(.45,.86,.12*sd),P['hand']*1.12*bs,1*sd*1)
        leg=smin(leg,fo,.06*bs)
        S=lambda c,r:np.exp(-(((p-np.array(c,F))/r)**2).sum(-1)); out+=[arm,leg]; ks+=[.045*bs+.20*bs*S(sh,.42*bs),.05*bs+.16*bs*S(hp,.40*bs)]
    d=out[0]
    for o_,k_ in ((out[1],ks[0]),(out[3],ks[2]),(out[2],ks[1]),(out[4],ks[3])): d=smin(d,o_,k_)
    # navelstreng
    c=1e3; nb=np.array(T(.74,-1.44,0),F); pts=[]
    ctl=[nb-v3(.15,0,0),nb+v3(.25,.02,.06)*bs,nb+v3(.75,-.02,.02)*bs,nb+v3(1.25,-.35,-.15)*bs,nb+v3(1.35,-1.0,-.35)*bs,nb+v3(.75,-1.5,-.45)*bs,nb+v3(-.2,-1.6,-.35)*bs,nb+v3(-1.0,-1.35,-.1)*bs]
    ctl=[ctl[0]]+ctl+[ctl[-1]]
    for i in range(len(ctl)-3):
        a0,a1,a2,a3=ctl[i:i+4]
        for t in np.linspace(0,1,9,endpoint=False): pts.append(.5*((2*a1)+(-a0+a2)*t+(2*a0-5*a1+4*a2-a3)*t*t+(-a0+3*a1-3*a2+a3)*t**3))
    pts.append(ctl[-1]); pts=np.array(pts,F)
    cr_=.062*bs*P['cord']; lo,hi=pts.min(0)-.3,pts.max(0)+.3
    sel=np.all((p>lo)&(p<hi),-1); cord=np.full(p.shape[:-1],9,F)
    if sel.any():
        ps=p[sel]; best=np.full(len(ps),9,F); acc=0; U=nrm((.1,.2,1))
        for i in range(len(pts)-1):
            a_,b_=pts[i],pts[i+1]; dd=b_-a_; le=np.linalg.norm(dd); X=dd/le; U=nrm(U-(U@X)*X); V=np.cross(X,U)
            t=np.clip(((ps-a_)@dd)/(le*le),0,1); rel=ps-a_-t[:,None]*dd; u,v,w=rel@U,rel@V,rel@X; ph=(acc+t*le)*7/bs
            for k in (0,np.pi):
                best=np.minimum(best,(np.sqrt((u-np.cos(ph+k)*cr_*.55)**2+(v-np.sin(ph+k)*cr_*.55)**2+w*w)-cr_*.72))
            acc+=le
        cord[sel]=best*.75
    iscord=cord<d
    d=smin(d,cord,.05)
    return d,dict(seam=np.where(fade>.1,seam,1),lips=lips,lid=lid,q=q,qa=qa,ear=ear,cord=iscord&(cord<.05))

BASE=dict(head=(0,0,0),tilt=-24,fat=1.,limb=1.,body=.92,eyez=.33,eye=1.,ear=1.,eardrop=0.,spine=0.,cord=1.,ll=1.,nose=1.,hand=1.0,
 chest=0,wr1=(.62,-1.34,.70),hf1=(.32,.93,-.05),hu1=(.35,-.1,.93),curl1=.30,
 wr2=(.62,-1.52,.40),hf2=(.62,.55,-.50),hu2=(.62,-.62,.45),curl2=.55)
def make(name,P,step,target):
    baby=embryo if P.get('w') else globals()['baby']
    t=time.time(); P={**BASE,**P}
    lo=np.array([-2.0,-4.7,-1.45],F); hi=np.array([2.4,1.25,1.45],F)
    # grof zoeken waar het oppervlak ligt, dan alleen daar fijn rekenen
    ax=[np.arange(l,h,step,dtype=F) for l,h in zip(lo,hi)]; n=[len(a)//8*8+1 for a in ax]; ax=[lo[i]+step*np.arange(n[i],dtype=F) for i in range(3)]
    c8=[a[::8] for a in ax]; g=np.stack(np.meshgrid(*c8,indexing='ij'),-1); dc,_=baby(g,P)
    vol=np.full(n,1,F)
    from scipy.ndimage import zoom
    near=np.abs(dc)<step*8*1.9
    m=np.zeros([k-1 for k in dc.shape],bool)
    for i in (0,1):
        for j in (0,1):
            for k in (0,1): m|=near[i:near.shape[0]-1+i,j:near.shape[1]-1+j,k:near.shape[2]-1+k]
    sg=dc[:-1,:-1,:-1]; vol[:]=np.repeat(np.repeat(np.repeat(np.sign(dc),8,0),8,1),8,2)[:n[0],:n[1],:n[2]]
    full=np.zeros(n,bool); idx=np.argwhere(m)
    for a,b,c in idx: full[a*8:a*8+9,b*8:b*8+9,c*8:c*8+9]=True
    pi=np.argwhere(full); pp=np.stack([ax[i][pi[:,i]] for i in range(3)],-1).astype(F)
    val=np.concatenate([baby(x,P)[0] for x in np.array_split(pp,max(1,len(pp)//300000))]); vol[tuple(pi.T)]=val
    V,Fc,_,_=marching_cubes(vol,0,spacing=(step,)*3); V=(V+lo).astype(F); n0=len(Fc)
    # grootste samenhangende deel
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    _,lab=connected_components(coo_matrix((np.ones(len(Fc)*2),(np.r_[Fc[:,0],Fc[:,1]],np.r_[Fc[:,1],Fc[:,2]])),shape=(len(V),)*2)); big=np.bincount(lab).argmax(); Fc=Fc[lab[Fc[:,0]]==big]
    V,Fc=fast_simplification.simplify(V,Fc.astype(np.int32),target_count=target,agg=4); V=V.astype(F)
    used=np.unique(Fc); re=np.zeros(len(V),int); re[used]=np.arange(len(used)); V=V[used]; Fc=re[Fc]
    e=.006; f=lambda q:np.concatenate([baby(x,P)[0] for x in np.array_split(q,max(1,len(q)//200000))])
    G=np.stack([f(V+v3(*(e*np.eye(3)[i])))-f(V-v3(*(e*np.eye(3)[i]))) for i in range(3)],-1); Nn=G/np.maximum(ln(G),1e-9)[:,None]
    ao=np.zeros(len(V),F); w=0
    for h,k in ((.05,1),(.12,.8),(.25,.6),(.45,.4)): ao+=k*np.clip(f(V+Nn*h)/h,0,1); w+=k
    ao/=w
    _,M=baby(V,P)
    return V,Fc,Nn,ao,M,P,time.time()-t,n0
def colour(V,Nn,ao,M,P):
    q,qa=M['q'],M['qa']; base=v3(*P.get('skin',(.93,.70,.60))); C=np.tile(base,(len(V),1)); mix=lambda C,c,w:C*(1-w[:,None])+v3(*c)*w[:,None]
    g=lambda c,s:np.exp(-(((qa-v3(*c))/v3(*s))**2).sum(-1))
    C=mix(C,(.90,.50,.45),.45*g((.82,-.42,.38),(.35,.24,.24))); C=mix(C,(.88,.52,.47),.35*g((1.05,-.36,0),(.12,.12,.12)))
    C=mix(C,(.80,.40,.38),np.clip(1-np.maximum(M['lips']+.004,0)/.02,0,1)*.75)
    C=mix(C,(.86,.52,.50),np.clip(1-np.maximum(M['lid'],0)/.05,0,1)*(.25+P.get('eyedark',0)))
    if P.get('eyedark',0): C=mix(C,(.25,.16,.20),np.clip(1-np.maximum(M['lid'],0)/.02,0,1)*P['eyedark'])
    C=mix(C,(.42,.22,.22),np.exp(-(M['seam']/.016)**2)*P.get('lash',.75))
    C=mix(C,(.88,.50,.45),np.clip(1-np.maximum(M['ear'],0)/.03,0,1)*.3)
    C=mix(C,(.86,.74,.76),M['cord'].astype(F)*.8)
    C=C*(1-.18*(1-ao)[:,None]*v3(.2,1,1))
    return np.clip(C,0,1)
def save(path,V,Fc,Nn,ao,C):
    c=(V.max(0)+V.min(0))/2; s=np.abs(V-c).max(); q=np.round((V-c)/s*32767).astype('<i2'); nn=np.round(Nn*127).astype('i1'); col=np.round(np.c_[C,ao]*255).astype('u1')
    # volgorde van hoekpunten naar eerste gebruik: comprimeert beter
    assert len(V)<65536
    head=struct.pack('<4sIIf',b'BABY',len(V),len(Fc),float(s)); pad=b'\0'*((4-(len(V)*6)%4)%4); p2=np.c_[nn,np.zeros(len(V),'i1')]
    raw=head+q.tobytes()+pad+p2.tobytes()+col.tobytes()+Fc.astype('<u2').tobytes(); open(path,'wb').write(gzip.compress(raw,9)); return len(raw)

def embryo(p,P):
    """Week 5 tot 7: gekromd, met staartje, knopjes voor armen en benen."""
    w=P['w']; k=(w-5)/2.
    th=np.radians(np.linspace(62,300+(-14)*k,30)); cx=np.stack([.74*np.cos(th),.80*np.sin(th),0*th],1); t=np.linspace(0,1,30)
    rad=np.interp(t,[0,.12,.3,.55,.75,.9,1],[.40,.40,.37,.40,.26,.12,.05])
    cx[:,0]+=np.interp(t,[0,.8,1],[0,0,.10])
    d=np.full(p.shape[:-1],9,F)
    for i in range(29): d=smin(d,cap(p,cx[i],cx[i+1],rad[i],rad[i+1]),.08)
    pa=p.copy(); pa[...,2]=np.abs(p[...,2])
    hs=.9+.28*k
    d=smin(d,ell(p,(.36,.74,0),(.50*hs,.46*hs,.44*hs)),.16)          # hersenen
    d=smin(d,ell(p,(.72,.42,0),(.34*hs,.34*hs,.32*hs)),.14)          # voorhoofd
    d=smin(d,ell(p,(-.12,.98,0),(.30*hs,.26*hs,.30)),.14)
    for i in range(3): d=smin(d,cap(pa,(.50-.13*i,.10-.05*i,.10),(.36-.13*i,.20-.02*i,.33),.085-.012*i,.075),.03)  # kieuwbogen
    d=smin(d,ell(p,(.22,-.12,0),(.34,.27,.30)),.07)                   # hart en lever
    d=smin(d,ell(p,(.02,-.30,0),(.40,.36,.27)),.12); d=smin(d,ell(p,(-.12,.02,0),(.34,.34,.24)),.12)
    e=ell(pa,(.70,.42,.285*hs),(.105,.105,.055)); d=smin(d,e,.03); d=d+.014*np.exp(-((ln(pa[...,:2]-v3(.70,.42))-.055)/.02)**2)*(pa[...,2]>.2)*(d<.2)
    ol=.10+.20*k
    a0=v3(-.42,-.02,.33); a1=a0+nrm((.70,-.35,.62))*(ol+.06); arm=smin(cap(pa,a0,a1,.13,.10),ell(pa,a1+nrm((.75,-.35,.3))*.06,(.13,.12,.07)),.05); d=smin(d,arm,.05)
    b0=v3(-.06,-.66,.22); b1=b0+nrm((.85,.10,.45))*(ol*.8); leg=smin(cap(pa,b0,b1,.12,.09),ell(pa,b1+nrm((.8,.1,.3))*.05,(.11,.10,.065)),.05); d=smin(d,leg,.05)
    for i in range(16):                                               # somieten
        j=9+i*1.15; q0=int(j); f=j-q0; c=cx[q0]*(1-f)+cx[min(q0+1,29)]*f; n=nrm(c); r_=np.interp(j/29,t,rad)
        d=smin(d,ell(pa,c+n*r_*.95+v3(0,0,r_*.26),(.052,.045,.06)*np.array(1.*min(1,r_/.25+.3))),.03)
    nb=v3(.30,-.50,0); ctl=[nb,nb+v3(.35,-.10,.03),nb+v3(.75,-.35,.05),nb+v3(.75,-.85,-.05),nb+v3(.15,-1.10,-.1),nb+v3(-.55,-1.05,0)]; ctl=[ctl[0]]+ctl+[ctl[-1]]; pts=[]
    for i in range(len(ctl)-3):
        z0,z1,z2,z3=ctl[i:i+4]
        for u in np.linspace(0,1,8,endpoint=False): pts.append(.5*((2*z1)+(-z0+z2)*u+(2*z0-5*z1+4*z2-z3)*u*u+(-z0+3*z1-3*z2+z3)*u**3))
    c=np.full(p.shape[:-1],9,F)
    for a,b in zip(pts,pts[1:]): c=np.minimum(c,cap(p,a,b,.105,.105))
    isc=c<d; d=smin(d,c,.07)
    far=np.full(d.shape,9,F)
    return d,dict(seam=far,lips=far,lid=e,q=p+9,qa=pa+9,ear=far,cord=isc&(c<.05))
