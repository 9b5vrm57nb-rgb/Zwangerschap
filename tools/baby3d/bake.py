exec(open('scene.py').read())
import os; T=int(sys.argv[2]); SPP=int(sys.argv[3]); t0=time.time()
sc.render.engine='CYCLES'; cy=sc.cycles; cy.max_bounces=5; cy.use_adaptive_sampling=False; cy.sample_clamp_indirect=4; cy.sample_clamp_direct=8
bpy.ops.object.select_all(action='DESELECT'); baby.select_set(True); bpy.context.view_layer.objects.active=baby
# vaste richting van het oppervlak uit de beeldhouwformule: gladder dan het gaas
baby.data.normals_split_custom_set_from_vertices(np.c_[d['N'][:,0],-d['N'][:,2],d['N'][:,1]].tolist())
from raster import raster
def unwrap(angle):
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(angle),island_margin=.004,area_weight=.4); bpy.ops.object.mode_set(mode='OBJECT')
    m=baby.data; u=np.empty(len(m.loops)*2,'f4'); m.uv_layers.active.data.foreach_get('uv',u); u=u.reshape(-1,2); return int((raster(u,np.arange(len(u)).reshape(-1,3),np.zeros(len(u)),1024)[1]>1).sum())
tried={}
for angle in (66,56,46,38,30):
    tried[angle]=unwrap(angle)
    if tried[angle]<25: break
else: unwrap(min(tried,key=tried.get))
print('UV',w,tried,flush=True)
if len(sys.argv)>4: sys.exit()
mat=baby.data.materials[0]; tex=mat.node_tree.nodes.new('ShaderNodeTexImage'); mat.node_tree.nodes.active=tex; sc.render.bake.margin=6
def bake(name,kind,spp,**k):
    im=bpy.data.images.new(name,T,T,float_buffer=True); im.colorspace_settings.name='Non-Color'; tex.image=im; cy.samples=spp; bpy.ops.object.bake(type=kind,margin=6,**k); a=np.empty(T*T*4,'f4'); im.pixels.foreach_get(a); return a.reshape(T,T,4)
col=bake('kleur','DIFFUSE',4,pass_filter={'COLOR'}); nor=bake('norm','NORMAL',4,normal_space='OBJECT')
for n in mat.node_tree.nodes:
    if n.type=='BSDF_PRINCIPLED': n.inputs['Specular IOR Level'].default_value=0; n.inputs['Coat Weight'].default_value=0
lit=bake('licht','COMBINED',SPP,pass_filter={'DIRECT','INDIRECT','DIFFUSE','EMIT','TRANSMISSION'})
m=baby.data; n=len(m.loops); uv=np.empty(n*2,'f4'); m.uv_layers.active.data.foreach_get('uv',uv); vi=np.empty(n,'i4'); m.loops.foreach_get('vertex_index',vi); co=np.empty(len(m.vertices)*3,'f4'); m.vertices.foreach_get('co',co)
np.savez_compressed(f'out/b{w}.npz',col=col[...,:3].astype('f2'),lit=lit[...,:3].astype('f2'),nor=nor[...,:3].astype('f2'),mask=col[...,3],uv=uv.reshape(-1,2),vi=vi,co=co.reshape(-1,3),N=np.c_[d['N'][:,0],-d['N'][:,2],d['N'][:,1]]); print('GEBAKKEN',w,round(time.time()-t0))
