sys_argv=None
import sys; sys.argv=['x','24']; exec(open('scene.py').read()); import os
baby.hide_render=True
cam=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',cam); sc.collection.objects.link(o); o.location=(0,0,0); o.rotation_euler=(math.pi/2,0,0); cam.type='PANO'; cam.panorama_type='EQUIRECTANGULAR'; sc.camera=o
wo.location=(0,0,0); wo.scale=(1,1,1)
sc.render.engine='CYCLES'; sc.cycles.samples=40; sc.cycles.use_denoising=True; sc.render.resolution_x=1024; sc.render.resolution_y=512; sc.view_settings.view_transform='Raw'; sc.render.image_settings.file_format='OPEN_EXR'
sc.render.filepath=os.path.abspath('out/pano.exr'); bpy.ops.render.render(write_still=True)
im=bpy.data.images.load(sc.render.filepath); a=np.empty(1024*512*4,'f4'); im.pixels.foreach_get(a); np.save('out/pano.npy',a.reshape(512,1024,4)[...,:3]); print('PANO')
