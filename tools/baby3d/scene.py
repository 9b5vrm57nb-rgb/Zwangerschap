import sys; sys.path.insert(0,'../blend')
import bpy,numpy as np,math,time
from mathutils import Vector,Euler
w,yaw=int(sys.argv[1]),-.75
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
d=np.load(f'out/l{w}.npz'); V,F=d['V'],d['F']; c=(V.max(0)+V.min(0))/2; s=np.abs(V-c).max(); V=(V-c)/s
def mesh(name,V,F,attrs):
    m=bpy.data.meshes.new(name); m.vertices.add(len(V)); m.vertices.foreach_set('co',V[:,[0,2,1]].astype('f4')@np.diag([1,-1,1]).astype('f4').ravel().reshape(3,3) if False else np.c_[V[:,0],-V[:,2],V[:,1]].astype('f4').ravel())
    n=len(F); m.loops.add(n*3); m.loops.foreach_set('vertex_index',F.astype('i4').ravel()); m.polygons.add(n); m.polygons.foreach_set('loop_start',np.arange(0,n*3,3,dtype='i4')); m.update(calc_edges=True)
    m.polygons.foreach_set('use_smooth',np.ones(n,bool))
    for k,v in attrs.items():
        a=m.attributes.new(k,'FLOAT_COLOR' if v.ndim==2 else 'FLOAT','POINT'); a.data.foreach_set('color' if v.ndim==2 else 'value',(np.c_[v,np.ones(len(v))] if v.ndim==2 else v).astype('f4').ravel())
    o=bpy.data.objects.new(name,m); sc.collection.objects.link(o); return o
baby=mesh('baby',V,F,dict(col=d['C']**2.2,cordw=d['cord'].astype('f4'),ao=d['ao'],lash=d['lash'],lips=d['lips'],ear=d['ear']))
root=bpy.data.objects.new('r',None); sc.collection.objects.link(root); baby.parent=root; root.rotation_euler=Euler((0,-.2,yaw),'ZYX')
class NT:
    def __init__(s,mat): mat.use_nodes=True; s.t=mat.node_tree; s.t.nodes.clear()
    def n(s,ty,inp={},**p):
        x=s.t.nodes.new(ty)
        for k,v in p.items(): setattr(x,k,v)
        for k,v in inp.items():
            if isinstance(v,bpy.types.NodeSocket): s.t.links.new(v,x.inputs[k])
            else: x.inputs[k].default_value=v
        return x
    def m(s,op,a,b=0,clamp=False): return s.n('ShaderNodeMath',{0:a,1:b},operation=op,use_clamp=clamp).outputs[0]
    def mix(s,f,a,b,mode='MIX'):
        x=s.n('ShaderNodeMix',data_type='RGBA',blend_type=mode)
        for i,v in ((0,f),(6,a),(7,b)):
            if isinstance(v,bpy.types.NodeSocket): s.t.links.new(v,x.inputs[i])
            else: x.inputs[i].default_value=v
        return x.outputs[2]
    def ramp(s,f,a,b): return s.n('ShaderNodeMapRange',{0:f,1:a,2:b,3:0.,4:1.},clamp=True).outputs[0]
def skin():
    mat=bpy.data.materials.new('huid'); N=NT(mat); co=N.n('ShaderNodeTexCoord').outputs['Object']; at=lambda k,o='Fac':N.n('ShaderNodeAttribute',attribute_name=k).outputs[o]
    noise=lambda sc_,det=4,rough=.55,dist=0.,v=co:N.n('ShaderNodeTexNoise',{'Vector':v,'Scale':sc_,'Detail':det,'Roughness':rough,'Distortion':dist}).outputs
    warp=N.n('ShaderNodeVectorMath',{0:co,1:N.n('ShaderNodeVectorMath',{0:noise(3.2,3)[1],1:(.22,.22,.22)},operation='MULTIPLY').outputs[0]},operation='ADD').outputs[0]
    def veins(sc_,wd): e=N.n('ShaderNodeTexVoronoi',{'Vector':warp,'Scale':sc_},feature='DISTANCE_TO_EDGE').outputs[0]; return N.m('SUBTRACT',1.,N.ramp(e,0.,wd))
    base=N.mix(.55,at('col','Color'),(.82,.53,.48,1))
    blot=N.ramp(noise(5,5,.6)[0],.35,.7); base=N.mix(N.m('MULTIPLY',blot,.34),base,(.60,.20,.16,1))
    fine=N.ramp(noise(38,3)[0],.4,.75); base=N.mix(N.m('MULTIPLY',fine,.16),base,(.55,.10,.09,1))
    msk=N.ramp(noise(2.3,2)[0],.42,.62); notc=N.m('SUBTRACT',1.,at('cordw'))
    vs=max(0.,min(1. if w>19 else .38,(34-w)/12))
    v1=N.m('MULTIPLY',N.m('MULTIPLY',veins(3.6,.035),msk),notc); v2=N.m('MULTIPLY',N.m('MULTIPLY',veins(8.5,.05),msk),notc)
    base=N.mix(N.m('MULTIPLY',v1,.42*vs),base,(.26,.05,.10,1)); base=N.mix(N.m('MULTIPLY',v2,.30*vs),base,(.50,.05,.06,1))
    # vernix: wit laagje in plooien
    vx=N.m('MULTIPLY',N.ramp(noise(7,6,.65)[0],.54,.68),N.ramp(at('ao'),.85,.45)); base=N.mix(N.m('MULTIPLY',vx,.45 if w>19 else 0.),base,(.86,.74,.66,1))
    base=N.mix(N.m('MULTIPLY',at('lash'),.7),base,(.10,.035,.03,1))
    base=N.mix(N.m('MULTIPLY',at('ear'),.75),base,(.70,.27,.23,1))
    base=N.mix(N.m('MULTIPLY',at('lips'),.45),base,(.66,.20,.18,1))
    # navelstreng: blauwwit met vaten
    base=N.mix(at('cordw'),base,N.mix(N.ramp(noise(6,3)[0],.4,.65),(.72,.50,.50,1),(.42,.22,.34,1)))
    # plooitjes en porien
    cr=N.n('ShaderNodeTexVoronoi',{'Vector':N.n('ShaderNodeVectorMath',{0:warp,1:(1.,1.,2.6)},operation='MULTIPLY').outputs[0],'Scale':26.},feature='DISTANCE_TO_EDGE').outputs[0]
    hgt=N.m('ADD',N.m('MULTIPLY',N.ramp(cr,0.,.25),.30),N.m('ADD',N.m('MULTIPLY',noise(75,4,.6)[0],.5),N.m('MULTIPLY',noise(11,5,.6)[0],1.5)))
    hgt=N.m('SUBTRACT',hgt,N.m('MULTIPLY',v1,-.5*vs))
    bump=N.n('ShaderNodeBump',{'Strength':.30,'Distance':.006,'Height':hgt}).outputs[0]
    b=N.n('ShaderNodeBsdfPrincipled',{'Base Color':base,'Roughness':N.m('ADD',.33,N.m('MULTIPLY',noise(20,3)[0],.25)),'Subsurface Weight':1.,'Subsurface Radius':(1.,.52,.42),'Subsurface Scale':.030 if w>30 else .042,'Subsurface Anisotropy':.7,'Coat Weight':.22,'Coat Roughness':.28,'Normal':bump})
    N.n('ShaderNodeOutputMaterial',{'Surface':b.outputs[0]}); return mat
baby.data.materials.append(skin())
# baarmoeder: binnenkant van een grote, geplooide bol
bpy.ops.mesh.primitive_uv_sphere_add(segments=192,ring_count=96,radius=3.1); wo=bpy.context.object; wo.scale=(1.05,1.5,1.); wo.location=(0,.5,0)
for p in wo.data.polygons: p.use_smooth=True
m=bpy.data.materials.new('wand'); N=NT(m); co=N.n('ShaderNodeTexCoord').outputs['Object']
n1=N.n('ShaderNodeTexNoise',{'Vector':co,'Scale':1.3,'Detail':6.,'Distortion':.6}).outputs[0]
wv=N.n('ShaderNodeVectorMath',{0:co,1:N.n('ShaderNodeVectorMath',{0:N.n('ShaderNodeTexNoise',{'Vector':co,'Scale':1.1}).outputs[1],1:(.9,.9,.9)},operation='MULTIPLY').outputs[0]},operation='ADD').outputs[0]
ve=N.m('SUBTRACT',1.,N.ramp(N.n('ShaderNodeTexVoronoi',{'Vector':wv,'Scale':1.0},feature='DISTANCE_TO_EDGE').outputs[0],0.,.11)); ve2=N.m('SUBTRACT',1.,N.ramp(N.n('ShaderNodeTexVoronoi',{'Vector':wv,'Scale':2.7},feature='DISTANCE_TO_EDGE').outputs[0],0.,.05))
col=N.mix(N.ramp(n1,.3,.7),(.20,.042,.040,1),(.42,.135,.105,1)); col=N.mix(N.m('MULTIPLY',ve,.40),col,(.17,.008,.016,1)); col=N.mix(N.m('MULTIPLY',ve2,.16),col,(.24,.01,.015,1))
b=N.n('ShaderNodeBsdfPrincipled',{'Base Color':col,'Roughness':.5,'Emission Color':col,'Emission Strength':.16,'Normal':N.n('ShaderNodeBump',{'Strength':.5,'Distance':.1,'Height':N.m('ADD',n1,N.m('MULTIPLY',ve,.6))}).outputs[0]}); N.n('ShaderNodeOutputMaterial',{'Surface':b.outputs[0]}); wo.data.materials.append(m)
def area(loc,size,power,col,aim=(0,0,0)):
    l=bpy.data.lights.new('l','AREA'); l.size=size; l.energy=power; l.color=col; o=bpy.data.objects.new('l',l); o.location=loc; o.rotation_euler=(Vector(aim)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(o); o.visible_camera=False
area((-1.2,-1.5,2.2),.9,58,(1.,.84,.72)); area((2.1,1.0,.8),.8,60,(1.,.62,.52)); area((-2.0,1.2,-.2),.9,40,(1.,.56,.48)); area((1.6,-1.9,-.8),1.6,16,(1.,.74,.74))
